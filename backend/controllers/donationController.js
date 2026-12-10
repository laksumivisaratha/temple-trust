const crypto = require('crypto');
const Donation = require('../models/Donation');
const Temple = require('../models/Temple');
const Festival = require('../models/Festival');
const FestivalContribution = require('../models/FestivalContribution');
const { AppError } = require('../middleware/errorMiddleware');
const {
  isDemoMode,
  createPaymentOrder,
  signTestPayload,
  verifyPaymentSignature,
} = require('../services/paymentService');
const { generateDonationReceiptPdf } = require('../services/pdfService');
const { generateReferenceId } = require('../utils/idGenerator');
const { logAudit } = require('../utils/auditLogger');

const sanitizePublicDonation = (d) => {
  const donorName = d.anonymous
    ? 'Anonymous Devotee'
    : d.donorNameSnapshot || d.userId?.name || 'Devotee';

  return {
    _id: d._id,
    donationId: d.donationId,
    templeId: d.templeId,
    festivalId: d.festivalId,
    amount: d.amount,
    purpose: d.purpose,
    paymentStatus: d.paymentStatus,
    paymentDate: d.paymentDate,
    anonymous: d.anonymous,
    donorDisplayName: donorName,
    createdAt: d.createdAt,
  };
};

const finalizeVerifiedDonation = async ({
  donation,
  paymentId,
  signature,
  req,
}) => {
  // Duplicate payment prevention
  const duplicatePayment = await Donation.findOne({
    paymentId,
    _id: { $ne: donation._id },
  });
  if (duplicatePayment) {
    throw new AppError('Duplicate transaction detected. Payment ID already recorded.', 409);
  }

  if (donation.paymentStatus === 'verified') {
    return donation;
  }

  donation.paymentId = paymentId;
  donation.paymentSignature = signature;
  donation.paymentStatus = 'verified';
  donation.paymentDate = new Date();
  await donation.save();

  if (donation.festivalId) {
    await FestivalContribution.findOneAndUpdate(
      { donationId: donation._id },
      {
        festivalId: donation.festivalId,
        donationId: donation._id,
        donorId: donation.userId,
        templeId: donation.templeId,
        amount: donation.amount,
        anonymous: donation.anonymous,
      },
      { upsert: true, new: true }
    );
  }

  await logAudit({
    action: 'DONATION_VERIFIED',
    entityType: 'Donation',
    entityId: donation.donationId,
    user: req.user,
    details: {
      amount: donation.amount,
      templeId: donation.templeId,
      purpose: donation.purpose,
      paymentId,
      anonymous: donation.anonymous,
    },
    req,
  });

  return donation;
};

const createDonationOrder = async (req, res, next) => {
  try {
    const { templeId, festivalId, amount, purpose, anonymous = false, donorName, notes } = req.body;

    if (!templeId || !amount || !purpose) {
      return next(new AppError('Temple, amount, and donation purpose are required.', 400));
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount < 1 || numericAmount > 10000000) {
      return next(new AppError('Amount must be between ₹1 and ₹1,00,00,000.', 400));
    }

    if (!Donation.DONATION_PURPOSES.includes(purpose)) {
      return next(new AppError('Invalid donation purpose selected.', 400));
    }

    const temple = await Temple.findById(templeId);
    if (!temple || temple.status !== 'active') {
      return next(new AppError('Selected temple is not found or inactive.', 404));
    }

    let validFestivalId = null;
    if (festivalId) {
      const festival = await Festival.findById(festivalId);
      if (!festival) {
        return next(new AppError('Selected festival campaign not found.', 404));
      }
      if (String(festival.templeId) !== String(temple._id)) {
        return next(new AppError('Selected festival does not belong to the selected temple.', 400));
      }
      validFestivalId = festival._id;
    }

    const donationId = generateReferenceId('DON');
    const order = await createPaymentOrder({
      amountInRupees: numericAmount,
      receipt: donationId,
      notes: {
        templeId: String(temple._id),
        purpose,
        userId: String(req.user._id),
      },
    });

    const donation = await Donation.create({
      donationId,
      userId: req.user._id,
      templeId: temple._id,
      festivalId: validFestivalId,
      amount: numericAmount,
      purpose,
      orderId: order.orderId,
      paymentStatus: 'pending',
      anonymous: Boolean(anonymous),
      donorNameSnapshot: donorName ? String(donorName).trim() : req.user.name,
      notes: notes ? String(notes).trim() : '',
    });

    res.status(201).json({
      success: true,
      message: 'Donation order initiated. Complete payment verification to confirm.',
      order,
      donation: {
        _id: donation._id,
        donationId: donation.donationId,
        orderId: donation.orderId,
        amount: donation.amount,
        purpose: donation.purpose,
        paymentStatus: donation.paymentStatus,
      },
    });
  } catch (error) {
    next(error);
  }
};

const verifyDonationPayment = async (req, res, next) => {
  try {
    const {
      donationId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return next(
        new AppError(
          'Missing Razorpay payment verification fields (razorpay_order_id, razorpay_payment_id, razorpay_signature).',
          400
        )
      );
    }

    const donation = await Donation.findOne(
      donationId
        ? { _id: donationId, orderId: razorpay_order_id }
        : { orderId: razorpay_order_id }
    );

    if (!donation) {
      return next(new AppError('Donation order not found.', 404));
    }

    if (
      String(donation.userId) !== String(req.user._id) &&
      req.user.role !== 'admin'
    ) {
      return next(new AppError('Not authorized to verify this donation.', 403));
    }

    if (donation.paymentStatus === 'verified') {
      return next(new AppError('This donation has already been verified.', 409));
    }

    const isValid = verifyPaymentSignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });

    if (!isValid) {
      donation.paymentStatus = 'failed';
      await donation.save();

      await logAudit({
        action: 'DONATION_SIGNATURE_FAILED',
        entityType: 'Donation',
        entityId: donation.donationId,
        user: req.user,
        details: { orderId: razorpay_order_id, paymentId: razorpay_payment_id },
        req,
      });

      return next(
        new AppError(
          'Payment signature verification failed. Transaction marked as failed and not recorded as verified.',
          400
        )
      );
    }

    const verified = await finalizeVerifiedDonation({
      donation,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
      req,
    });

    const populated = await Donation.findById(verified._id)
      .populate('templeId', 'name location address')
      .populate('festivalId', 'name');

    res.json({
      success: true,
      message: 'Payment verified and donation recorded successfully.',
      donation: populated,
    });
  } catch (error) {
    next(error);
  }
};

const sandboxCompletePayment = async (req, res, next) => {
  try {
    if (!isDemoMode()) {
      return next(
        new AppError('Sandbox test completion is disabled when live Razorpay keys are configured.', 403)
      );
    }

    const { donationId, orderId } = req.body;
    const donation = await Donation.findOne(
      donationId ? { _id: donationId } : { orderId }
    );

    if (!donation) {
      return next(new AppError('Pending donation order not found.', 404));
    }

    if (
      String(donation.userId) !== String(req.user._id) &&
      req.user.role !== 'admin'
    ) {
      return next(new AppError('Not authorized to complete this donation.', 403));
    }

    if (donation.paymentStatus === 'verified') {
      return next(new AppError('This donation is already verified.', 409));
    }

    const paymentId = `pay_tt_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const signature = signTestPayload(donation.orderId, paymentId);

    const verified = await finalizeVerifiedDonation({
      donation,
      paymentId,
      signature,
      req,
    });

    const populated = await Donation.findById(verified._id)
      .populate('templeId', 'name location address')
      .populate('festivalId', 'name');

    res.json({
      success: true,
      message: 'Razorpay Test Mode payment verified and recorded successfully.',
      donation: populated,
    });
  } catch (error) {
    next(error);
  }
};

const markDonationFailed = async (req, res, next) => {
  try {
    const { donationId, orderId, reason } = req.body;
    const donation = await Donation.findOne(
      donationId ? { _id: donationId } : { orderId }
    );

    if (!donation) {
      return next(new AppError('Donation order not found.', 404));
    }

    if (
      String(donation.userId) !== String(req.user._id) &&
      req.user.role !== 'admin'
    ) {
      return next(new AppError('Not authorized to update this donation.', 403));
    }

    if (donation.paymentStatus === 'verified') {
      return next(new AppError('Verified donations cannot be marked as failed.', 400));
    }

    donation.paymentStatus = 'failed';
    await donation.save();

    await logAudit({
      action: 'DONATION_FAILED',
      entityType: 'Donation',
      entityId: donation.donationId,
      user: req.user,
      details: { reason: reason || 'Payment cancelled or failed at gateway' },
      req,
    });

    res.json({
      success: true,
      message: 'Transaction recorded as failed and excluded from verified totals.',
      donation: {
        _id: donation._id,
        donationId: donation.donationId,
        paymentStatus: donation.paymentStatus,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getDonations = async (req, res, next) => {
  try {
    const {
      templeId,
      purpose,
      festivalId,
      startDate,
      endDate,
      status,
      page = 1,
      limit = 15,
    } = req.query;

    const query = {};
    const isPrivileged = req.user && ['admin', 'auditor'].includes(req.user.role);

    // Public transparency endpoint only returns verified donations
    if (isPrivileged && status && ['verified', 'pending', 'failed'].includes(status)) {
      query.paymentStatus = status;
    } else if (!isPrivileged || !status) {
      query.paymentStatus = 'verified';
    }

    if (templeId && templeId !== 'all') query.templeId = templeId;
    if (purpose && purpose !== 'all') query.purpose = purpose;
    if (festivalId && festivalId !== 'all') query.festivalId = festivalId;

    if (startDate || endDate) {
      query.paymentDate = {};
      if (startDate) query.paymentDate.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.paymentDate.$lte = end;
      }
    }

    const pageNum = Math.max(Number(page), 1);
    const limitNum = Math.min(Math.max(Number(limit), 1), 100);
    const skip = (pageNum - 1) * limitNum;

    const [donations, total] = await Promise.all([
      Donation.find(query)
        .populate('templeId', 'name location')
        .populate('festivalId', 'name')
        .populate('userId', 'name')
        .sort({ paymentDate: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Donation.countDocuments(query),
    ]);

    const safeDonations = donations.map((d) => {
      const base = sanitizePublicDonation(d);
      if (isPrivileged) {
        base.paymentId = d.paymentId;
        base.orderId = d.orderId;
      }
      return base;
    });

    res.json({
      success: true,
      donations: safeDonations,
      pagination: {
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
};

const getMyDonations = async (req, res, next) => {
  try {
    const donations = await Donation.find({ userId: req.user._id })
      .populate('templeId', 'name location')
      .populate('festivalId', 'name')
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      success: true,
      donations,
    });
  } catch (error) {
    next(error);
  }
};

const getDonationById = async (req, res, next) => {
  try {
    const donation = await Donation.findById(req.params.id)
      .populate('templeId', 'name location address')
      .populate('festivalId', 'name')
      .populate('userId', 'name email')
      .lean();

    if (!donation) {
      return next(new AppError('Donation not found.', 404));
    }

    const isOwner = req.user && String(donation.userId?._id) === String(req.user._id);
    const isPrivileged = req.user && ['admin', 'auditor'].includes(req.user.role);

    if (isOwner || isPrivileged) {
      return res.json({
        success: true,
        donation: {
          ...donation,
          userId: isOwner || req.user.role === 'admin'
            ? { _id: donation.userId?._id, name: donation.userId?.name }
            : { _id: donation.userId?._id, name: donation.anonymous ? 'Anonymous Devotee' : donation.userId?.name },
        },
      });
    }

    if (donation.paymentStatus !== 'verified') {
      return next(new AppError('Donation record not found.', 404));
    }

    return res.json({
      success: true,
      donation: sanitizePublicDonation(donation),
    });
  } catch (error) {
    next(error);
  }
};

const downloadReceipt = async (req, res, next) => {
  try {
    const donation = await Donation.findById(req.params.id)
      .populate('templeId', 'name location address')
      .populate('festivalId', 'name')
      .populate('userId', 'name');

    if (!donation) {
      return next(new AppError('Donation not found.', 404));
    }

    const isOwner = String(donation.userId?._id) === String(req.user._id);
    const isPrivileged = ['admin', 'auditor'].includes(req.user.role);

    if (!isOwner && !isPrivileged) {
      return next(new AppError('You are not authorized to download this receipt.', 403));
    }

    if (donation.paymentStatus !== 'verified') {
      return next(
        new AppError(
          `Receipt cannot be generated because payment status is '${donation.paymentStatus}'.`,
          400
        )
      );
    }

    generateDonationReceiptPdf(donation, res);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createDonationOrder,
  verifyDonationPayment,
  sandboxCompletePayment,
  markDonationFailed,
  getDonations,
  getMyDonations,
  getDonationById,
  downloadReceipt,
};
