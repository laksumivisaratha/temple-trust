const Festival = require('../models/Festival');
const Temple = require('../models/Temple');
const Donation = require('../models/Donation');
const Expense = require('../models/Expense');
const FestivalContribution = require('../models/FestivalContribution');
const { AppError } = require('../middleware/errorMiddleware');
const { logAudit } = require('../utils/auditLogger');

const createFestival = async (req, res, next) => {
  try {
    const { name, templeId, description, targetAmount, startDate, endDate, banner, status } = req.body;

    if (!name || !templeId || !description || !targetAmount || !startDate || !endDate) {
      return next(
        new AppError(
          'Name, temple, description, target amount, start date, and end date are required.',
          400
        )
      );
    }

    const temple = await Temple.findById(templeId);
    if (!temple) {
      return next(new AppError('Temple not found.', 404));
    }

    if (new Date(endDate) < new Date(startDate)) {
      return next(new AppError('End date cannot be earlier than start date.', 400));
    }

    const festival = await Festival.create({
      name: String(name).trim(),
      templeId: temple._id,
      description: String(description).trim(),
      targetAmount: Number(targetAmount),
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      banner: banner || '',
      status: status || 'active',
      createdBy: req.user._id,
    });

    await logAudit({
      action: 'FESTIVAL_CREATED',
      entityType: 'Festival',
      entityId: festival._id,
      user: req.user,
      details: { name: festival.name, templeId: temple._id, targetAmount: festival.targetAmount },
      req,
    });

    const populated = await Festival.findById(festival._id).populate('templeId', 'name location');

    res.status(201).json({
      success: true,
      message: 'Festival campaign created successfully.',
      festival: populated,
    });
  } catch (error) {
    next(error);
  }
};

const getFestivals = async (req, res, next) => {
  try {
    const { templeId, status, search } = req.query;
    const query = {};
    if (templeId && templeId !== 'all') query.templeId = templeId;
    if (status && status !== 'all') query.status = status;
    if (search) {
      const regex = new RegExp(String(search).trim(), 'i');
      query.$or = [{ name: regex }, { description: regex }];
    }

    const festivals = await Festival.find(query)
      .populate('templeId', 'name location')
      .sort({ startDate: -1 })
      .lean();

    const festivalIds = festivals.map((f) => f._id);

    const [donationsAgg, expensesAgg] = await Promise.all([
      Donation.aggregate([
        { $match: { festivalId: { $in: festivalIds }, paymentStatus: 'verified' } },
        {
          $group: {
            _id: '$festivalId',
            collected: { $sum: '$amount' },
            donorCount: { $sum: 1 },
          },
        },
      ]),
      Expense.aggregate([
        { $match: { festivalId: { $in: festivalIds }, status: 'Approved' } },
        {
          $group: {
            _id: '$festivalId',
            spent: { $sum: '$amount' },
            expenseCount: { $sum: 1 },
          },
        },
      ]),
    ]);

    const dMap = new Map(donationsAgg.map((d) => [String(d._id), d]));
    const eMap = new Map(expensesAgg.map((e) => [String(e._id), e]));

    const enriched = festivals.map((f) => {
      const d = dMap.get(String(f._id)) || { collected: 0, donorCount: 0 };
      const e = eMap.get(String(f._id)) || { spent: 0, expenseCount: 0 };
      const progressPercent = f.targetAmount > 0 ? Math.min(Math.round((d.collected / f.targetAmount) * 100), 100) : 0;

      return {
        ...f,
        amountCollected: d.collected,
        donorCount: d.donorCount,
        amountSpent: e.spent,
        expenseCount: e.expenseCount,
        remainingBalance: d.collected - e.spent,
        progressPercent,
      };
    });

    res.json({
      success: true,
      festivals: enriched,
    });
  } catch (error) {
    next(error);
  }
};

const getFestivalById = async (req, res, next) => {
  try {
    const festival = await Festival.findById(req.params.id)
      .populate('templeId', 'name location address')
      .lean();

    if (!festival) {
      return next(new AppError('Festival campaign not found.', 404));
    }

    const [donations, approvedExpenses] = await Promise.all([
      Donation.find({ festivalId: festival._id, paymentStatus: 'verified' })
        .populate('userId', 'name')
        .sort({ paymentDate: -1 })
        .lean(),
      Expense.find({ festivalId: festival._id, status: 'Approved' })
        .sort({ expenseDate: -1 })
        .lean(),
    ]);

    const amountCollected = donations.reduce((sum, d) => sum + d.amount, 0);
    const amountSpent = approvedExpenses.reduce((sum, e) => sum + e.amount, 0);
    const progressPercent =
      festival.targetAmount > 0
        ? Math.min(Math.round((amountCollected / festival.targetAmount) * 100), 100)
        : 0;

    const contributions = donations.map((d) => ({
      _id: d._id,
      donationId: d.donationId,
      donorName: d.anonymous ? 'Anonymous Devotee' : d.donorNameSnapshot || d.userId?.name || 'Devotee',
      amount: d.amount,
      anonymous: d.anonymous,
      paymentDate: d.paymentDate,
    }));

    res.json({
      success: true,
      festival: {
        ...festival,
        amountCollected,
        amountSpent,
        remainingBalance: amountCollected - amountSpent,
        donorCount: donations.length,
        progressPercent,
      },
      contributions,
      expenses: approvedExpenses,
    });
  } catch (error) {
    next(error);
  }
};

const updateFestival = async (req, res, next) => {
  try {
    const festival = await Festival.findById(req.params.id);
    if (!festival) {
      return next(new AppError('Festival campaign not found.', 404));
    }

    const allowed = ['name', 'description', 'targetAmount', 'startDate', 'endDate', 'banner', 'status'];
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) {
        festival[field] = req.body[field];
      }
    });

    await festival.save();

    await logAudit({
      action: 'FESTIVAL_UPDATED',
      entityType: 'Festival',
      entityId: festival._id,
      user: req.user,
      details: { name: festival.name, status: festival.status },
      req,
    });

    const populated = await Festival.findById(festival._id).populate('templeId', 'name location');

    res.json({
      success: true,
      message: 'Festival campaign updated successfully.',
      festival: populated,
    });
  } catch (error) {
    next(error);
  }
};

const getMyFestivalContributions = async (req, res, next) => {
  try {
    const records = await FestivalContribution.find({ donorId: req.user._id })
      .populate('festivalId', 'name status startDate endDate')
      .populate('templeId', 'name location')
      .populate('donationId', 'donationId paymentDate paymentStatus')
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      success: true,
      contributions: records,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createFestival,
  getFestivals,
  getFestivalById,
  updateFestival,
  getMyFestivalContributions,
};
