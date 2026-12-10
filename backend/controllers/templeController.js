const Temple = require('../models/Temple');
const Donation = require('../models/Donation');
const Expense = require('../models/Expense');
const Festival = require('../models/Festival');
const { AppError } = require('../middleware/errorMiddleware');
const { calculateFinancialOverview } = require('../services/financialService');
const { logAudit } = require('../utils/auditLogger');

const getTemples = async (req, res, next) => {
  try {
    const { search, location, status, page = 1, limit = 12 } = req.query;
    const query = {};

    if (status && ['active', 'inactive'].includes(status)) {
      query.status = status;
    } else if (!req.user || req.user.role === 'devotee') {
      query.status = 'active';
    }

    if (location && location !== 'all') {
      query.location = new RegExp(String(location).trim(), 'i');
    }

    if (search) {
      const regex = new RegExp(String(search).trim(), 'i');
      query.$or = [{ name: regex }, { location: regex }, { deity: regex }];
    }

    const pageNum = Math.max(Number(page), 1);
    const limitNum = Math.min(Math.max(Number(limit), 1), 50);
    const skip = (pageNum - 1) * limitNum;

    const [temples, total, locationsList] = await Promise.all([
      Temple.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
      Temple.countDocuments(query),
      Temple.distinct('location', { status: 'active' }),
    ]);

    const templeIds = temples.map((t) => t._id);
    const [donationAgg, expenseAgg, festivalAgg] = await Promise.all([
      Donation.aggregate([
        { $match: { templeId: { $in: templeIds }, paymentStatus: 'verified' } },
        { $group: { _id: '$templeId', totalDonations: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Expense.aggregate([
        { $match: { templeId: { $in: templeIds }, status: 'Approved' } },
        { $group: { _id: '$templeId', totalExpenses: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Festival.aggregate([
        { $match: { templeId: { $in: templeIds }, status: 'active' } },
        { $group: { _id: '$templeId', activeFestivals: { $sum: 1 } } },
      ]),
    ]);

    const dMap = new Map(donationAgg.map((d) => [String(d._id), d]));
    const eMap = new Map(expenseAgg.map((e) => [String(e._id), e]));
    const fMap = new Map(festivalAgg.map((f) => [String(f._id), f.activeFestivals]));

    const enrichedTemples = temples.map((t) => {
      const d = dMap.get(String(t._id)) || { totalDonations: 0, count: 0 };
      const e = eMap.get(String(t._id)) || { totalExpenses: 0, count: 0 };
      return {
        ...t,
        financialSummary: {
          totalDonations: d.totalDonations,
          verifiedDonationCount: d.count,
          totalApprovedExpenses: e.totalExpenses,
          approvedExpenseCount: e.count,
          recordedBalance: d.totalDonations - e.totalExpenses,
          activeFestivals: fMap.get(String(t._id)) || 0,
        },
      };
    });

    res.json({
      success: true,
      temples: enrichedTemples,
      locations: locationsList,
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

const getTempleById = async (req, res, next) => {
  try {
    const temple = await Temple.findById(req.params.id).lean();
    if (!temple) {
      return next(new AppError('Temple not found.', 404));
    }

    const [overview, festivals, recentApprovedExpenses] = await Promise.all([
      calculateFinancialOverview({ templeId: temple._id }),
      Festival.find({ templeId: temple._id }).sort({ startDate: -1 }).lean(),
      Expense.find({ templeId: temple._id, status: 'Approved' })
        .sort({ expenseDate: -1 })
        .limit(8)
        .select('expenseId title category amount expenseDate status billDocument')
        .lean(),
    ]);

    res.json({
      success: true,
      temple: {
        ...temple,
        financialSummary: overview,
      },
      festivals,
      recentApprovedExpenses,
    });
  } catch (error) {
    next(error);
  }
};

const createTemple = async (req, res, next) => {
  try {
    const { name, location, address, deity, establishedYear, description, image, contactDetails, status } = req.body;

    if (!name || !location || !description) {
      return next(new AppError('Temple name, location, and description are required.', 400));
    }

    const temple = await Temple.create({
      name: String(name).trim(),
      location: String(location).trim(),
      address: address ? String(address).trim() : '',
      deity: deity ? String(deity).trim() : '',
      establishedYear: establishedYear ? String(establishedYear).trim() : '',
      description: String(description).trim(),
      image: image || '',
      contactDetails: contactDetails || {},
      status: status || 'active',
      createdBy: req.user._id,
    });

    await logAudit({
      action: 'TEMPLE_CREATED',
      entityType: 'Temple',
      entityId: temple._id,
      user: req.user,
      details: { name: temple.name, location: temple.location },
      req,
    });

    res.status(201).json({
      success: true,
      message: 'Temple created successfully.',
      temple,
    });
  } catch (error) {
    next(error);
  }
};

const updateTemple = async (req, res, next) => {
  try {
    const temple = await Temple.findById(req.params.id);
    if (!temple) {
      return next(new AppError('Temple not found.', 404));
    }

    const allowedFields = [
      'name',
      'location',
      'address',
      'deity',
      'establishedYear',
      'description',
      'image',
      'contactDetails',
      'status',
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        temple[field] = req.body[field];
      }
    });

    await temple.save();

    await logAudit({
      action: 'TEMPLE_UPDATED',
      entityType: 'Temple',
      entityId: temple._id,
      user: req.user,
      details: { name: temple.name, status: temple.status },
      req,
    });

    res.json({
      success: true,
      message: 'Temple updated successfully.',
      temple,
    });
  } catch (error) {
    next(error);
  }
};

const deleteTemple = async (req, res, next) => {
  try {
    const temple = await Temple.findById(req.params.id);
    if (!temple) {
      return next(new AppError('Temple not found.', 404));
    }

    const [hasDonations, hasExpenses] = await Promise.all([
      Donation.exists({ templeId: temple._id }),
      Expense.exists({ templeId: temple._id }),
    ]);

    if (hasDonations || hasExpenses) {
      // Preserve financial audit trail: deactivate instead of hard delete
      temple.status = 'inactive';
      await temple.save();
      await logAudit({
        action: 'TEMPLE_DEACTIVATED',
        entityType: 'Temple',
        entityId: temple._id,
        user: req.user,
        details: { reason: 'Financial records exist; deactivated instead of hard deletion.' },
        req,
      });

      return res.json({
        success: true,
        message: 'Temple has financial history, so it has been deactivated to preserve audit traceability.',
        temple,
      });
    }

    await temple.deleteOne();

    await logAudit({
      action: 'TEMPLE_DELETED',
      entityType: 'Temple',
      entityId: temple._id,
      user: req.user,
      details: { name: temple.name },
      req,
    });

    res.json({
      success: true,
      message: 'Temple deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTemples,
  getTempleById,
  createTemple,
  updateTemple,
  deleteTemple,
};
