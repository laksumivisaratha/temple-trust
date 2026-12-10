const Temple = require('../models/Temple');
const User = require('../models/User');
const Donation = require('../models/Donation');
const Expense = require('../models/Expense');
const Festival = require('../models/Festival');
const { calculateFinancialOverview } = require('../services/financialService');

const getOverview = async (req, res, next) => {
  try {
    const { templeId = 'all' } = req.query;
    const [
      financials,
      registeredTemplesCount,
      registeredDevoteesCount,
      featuredTemples,
      recentApprovedExpenses,
      activeFestivals,
    ] = await Promise.all([
      calculateFinancialOverview({ templeId }),
      Temple.countDocuments({ status: 'active' }),
      User.countDocuments({ role: 'devotee', status: 'active' }),
      Temple.find({ status: 'active' }).sort({ createdAt: 1 }).limit(4).lean(),
      Expense.find({ status: 'Approved' })
        .populate('templeId', 'name location')
        .sort({ verificationDate: -1, expenseDate: -1 })
        .limit(6)
        .select('expenseId title category amount expenseDate templeId billDocument status')
        .lean(),
      Festival.find({ status: { $in: ['active', 'upcoming'] } })
        .populate('templeId', 'name location')
        .sort({ startDate: 1 })
        .limit(4)
        .lean(),
    ]);

    const fIds = activeFestivals.map((f) => f._id);
    const fAgg = await Donation.aggregate([
      { $match: { festivalId: { $in: fIds }, paymentStatus: 'verified' } },
      { $group: { _id: '$festivalId', collected: { $sum: '$amount' } } },
    ]);
    const fMap = new Map(fAgg.map((x) => [String(x._id), x.collected]));

    const enrichedFestivals = activeFestivals.map((f) => {
      const collected = fMap.get(String(f._id)) || 0;
      return {
        ...f,
        amountCollected: collected,
        progressPercent: f.targetAmount > 0 ? Math.min(Math.round((collected / f.targetAmount) * 100), 100) : 0,
      };
    });

    res.json({
      success: true,
      stats: {
        totalDonations: financials.totalDonations,
        totalApprovedExpenses: financials.totalApprovedExpenses,
        pendingExpenses: financials.pendingExpenses,
        pendingExpenseCount: financials.pendingExpenseCount,
        recordedBalance: financials.recordedBalance,
        registeredTemples: registeredTemplesCount,
        registeredDevotees: registeredDevoteesCount,
        verifiedTransactions:
          financials.verifiedDonationCount + financials.approvedExpenseCount,
        verifiedDonationCount: financials.verifiedDonationCount,
        approvedExpenseCount: financials.approvedExpenseCount,
      },
      featuredTemples,
      recentApprovedExpenses,
      activeFestivals: enrichedFestivals,
    });
  } catch (error) {
    next(error);
  }
};

const getDonationAnalytics = async (req, res, next) => {
  try {
    const { templeId = 'all', purpose = 'all', startDate, endDate } = req.query;
    const match = { paymentStatus: 'verified' };
    if (templeId !== 'all') {
      const mongoose = require('mongoose');
      if (mongoose.Types.ObjectId.isValid(templeId)) {
        match.templeId = new mongoose.Types.ObjectId(templeId);
      }
    }
    if (purpose !== 'all') match.purpose = purpose;
    if (startDate || endDate) {
      match.paymentDate = {};
      if (startDate) match.paymentDate.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        match.paymentDate.$lte = end;
      }
    }

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      totalsAgg,
      thisMonthAgg,
      byPurpose,
      byFestival,
      trends,
      recentDonations,
    ] = await Promise.all([
      Donation.aggregate([
        { $match: match },
        {
          $group: {
            _id: null,
            totalDonations: { $sum: '$amount' },
            count: { $sum: 1 },
            anonymousTotal: { $sum: { $cond: ['$anonymous', '$amount', 0] } },
            anonymousCount: { $sum: { $cond: ['$anonymous', 1, 0] } },
          },
        },
      ]),
      Donation.aggregate([
        {
          $match: {
            ...match,
            paymentDate: { $gte: startOfMonth },
          },
        },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Donation.aggregate([
        { $match: match },
        { $group: { _id: '$purpose', amount: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { amount: -1 } },
      ]),
      Donation.aggregate([
        { $match: { ...match, festivalId: { $ne: null } } },
        { $group: { _id: '$festivalId', amount: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { amount: -1 } },
      ]),
      Donation.aggregate([
        { $match: match },
        {
          $group: {
            _id: { year: { $year: '$paymentDate' }, month: { $month: '$paymentDate' } },
            amount: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
      Donation.find(match)
        .populate('templeId', 'name location')
        .populate('festivalId', 'name')
        .populate('userId', 'name')
        .sort({ paymentDate: -1 })
        .limit(12)
        .lean(),
    ]);

    const fIds = byFestival.map((f) => f._id);
    const festivals = await Festival.find({ _id: { $in: fIds } }).select('name').lean();
    const fMap = new Map(festivals.map((f) => [String(f._id), f.name]));

    const t = totalsAgg[0] || {
      totalDonations: 0,
      count: 0,
      anonymousTotal: 0,
      anonymousCount: 0,
    };

    res.json({
      success: true,
      summary: {
        totalDonations: t.totalDonations,
        verifiedCount: t.count,
        thisMonthDonations: thisMonthAgg[0]?.total || 0,
        thisMonthCount: thisMonthAgg[0]?.count || 0,
        anonymousTotal: t.anonymousTotal,
        anonymousCount: t.anonymousCount,
      },
      byPurpose: byPurpose.map((p) => ({ purpose: p._id, amount: p.amount, count: p.count })),
      byFestival: byFestival.map((f) => ({
        festivalId: f._id,
        festivalName: fMap.get(String(f._id)) || 'Festival',
        amount: f.amount,
        count: f.count,
      })),
      trends: trends.map((m) => ({
        period: new Date(m._id.year, m._id.month - 1, 1).toLocaleString('en-IN', {
          month: 'short',
          year: '2-digit',
        }),
        amount: m.amount,
        count: m.count,
      })),
      recentDonations: recentDonations.map((d) => ({
        _id: d._id,
        donationId: d.donationId,
        templeName: d.templeId?.name || '',
        festivalName: d.festivalId?.name || null,
        amount: d.amount,
        purpose: d.purpose,
        anonymous: d.anonymous,
        donorDisplayName: d.anonymous
          ? 'Anonymous Devotee'
          : d.donorNameSnapshot || d.userId?.name || 'Devotee',
        paymentDate: d.paymentDate,
      })),
    });
  } catch (error) {
    next(error);
  }
};

const getExpenseAnalytics = async (req, res, next) => {
  try {
    const { templeId = 'all' } = req.query;
    const match = {};
    if (templeId !== 'all') {
      const mongoose = require('mongoose');
      if (mongoose.Types.ObjectId.isValid(templeId)) {
        match.templeId = new mongoose.Types.ObjectId(templeId);
      }
    }

    const [byCategory, byStatus, monthlyExpenses] = await Promise.all([
      Expense.aggregate([
        { $match: { ...match, status: 'Approved' } },
        { $group: { _id: '$category', amount: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { amount: -1 } },
      ]),
      Expense.aggregate([
        { $match: match },
        { $group: { _id: '$status', amount: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Expense.aggregate([
        { $match: { ...match, status: 'Approved' } },
        {
          $group: {
            _id: { year: { $year: '$expenseDate' }, month: { $month: '$expenseDate' } },
            amount: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
    ]);

    res.json({
      success: true,
      byCategory: byCategory.map((c) => ({ category: c._id, amount: c.amount, count: c.count })),
      byStatus: byStatus.map((s) => ({ status: s._id, amount: s.amount, count: s.count })),
      monthlyExpenses: monthlyExpenses.map((m) => ({
        period: new Date(m._id.year, m._id.month - 1, 1).toLocaleString('en-IN', {
          month: 'short',
          year: '2-digit',
        }),
        amount: m.amount,
        count: m.count,
      })),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getOverview,
  getDonationAnalytics,
  getExpenseAnalytics,
};
