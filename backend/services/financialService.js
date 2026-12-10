const mongoose = require('mongoose');
const Donation = require('../models/Donation');
const Expense = require('../models/Expense');
const Festival = require('../models/Festival');

const toObjectId = (id) => {
  if (!id || id === 'all') return null;
  return mongoose.Types.ObjectId.isValid(id) ? new mongoose.Types.ObjectId(id) : null;
};

const calculateFinancialOverview = async ({ templeId = null, startDate = null, endDate = null } = {}) => {
  const tid = toObjectId(templeId);

  const donationMatch = { paymentStatus: 'verified' };
  const expenseBaseMatch = {};

  if (tid) {
    donationMatch.templeId = tid;
    expenseBaseMatch.templeId = tid;
  }

  if (startDate || endDate) {
    donationMatch.paymentDate = {};
    expenseBaseMatch.expenseDate = {};
    if (startDate) {
      donationMatch.paymentDate.$gte = new Date(startDate);
      expenseBaseMatch.expenseDate.$gte = new Date(startDate);
    }
    if (endDate) {
      donationMatch.paymentDate.$lte = new Date(endDate);
      expenseBaseMatch.expenseDate.$lte = new Date(endDate);
    }
  }

  const [donationAgg, expenseStatusAgg, pendingDonationAgg, failedDonationAgg] = await Promise.all([
    Donation.aggregate([
      { $match: donationMatch },
      {
        $group: {
          _id: null,
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 },
          anonymousTotal: {
            $sum: { $cond: ['$anonymous', '$amount', 0] },
          },
          anonymousCount: {
            $sum: { $cond: ['$anonymous', 1, 0] },
          },
        },
      },
    ]),
    Expense.aggregate([
      { $match: expenseBaseMatch },
      {
        $group: {
          _id: '$status',
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]),
    Donation.countDocuments({
      ...(tid ? { templeId: tid } : {}),
      paymentStatus: 'pending',
    }),
    Donation.countDocuments({
      ...(tid ? { templeId: tid } : {}),
      paymentStatus: 'failed',
    }),
  ]);

  const dStats = donationAgg[0] || {
    totalAmount: 0,
    count: 0,
    anonymousTotal: 0,
    anonymousCount: 0,
  };

  const expenseMap = {
    Approved: { totalAmount: 0, count: 0 },
    'Pending Verification': { totalAmount: 0, count: 0 },
    Rejected: { totalAmount: 0, count: 0 },
  };

  expenseStatusAgg.forEach((item) => {
    expenseMap[item._id] = { totalAmount: item.totalAmount, count: item.count };
  });

  const totalDonations = dStats.totalAmount;
  const totalApprovedExpenses = expenseMap.Approved.totalAmount;
  const pendingExpenses = expenseMap['Pending Verification'].totalAmount;
  const rejectedExpenses = expenseMap.Rejected.totalAmount;

  // Core Financial Transparency Equation
  const recordedBalance = totalDonations - totalApprovedExpenses;

  return {
    totalDonations,
    verifiedDonationCount: dStats.count,
    anonymousDonationTotal: dStats.anonymousTotal,
    anonymousDonationCount: dStats.anonymousCount,
    pendingDonationCount: pendingDonationAgg,
    failedDonationCount: failedDonationAgg,
    totalApprovedExpenses,
    approvedExpenseCount: expenseMap.Approved.count,
    pendingExpenses,
    pendingExpenseCount: expenseMap['Pending Verification'].count,
    rejectedExpenses,
    rejectedExpenseCount: expenseMap.Rejected.count,
    recordedBalance,
  };
};

const computeMonthlyReportData = async ({ templeId = null, month, year }) => {
  const tid = toObjectId(templeId);
  const startOfMonth = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
  const endOfMonth = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

  const templeFilter = tid ? { templeId: tid } : {};

  // Opening balance = verified donations before startOfMonth - approved expenses before startOfMonth
  const [priorDonationsAgg, priorExpensesAgg] = await Promise.all([
    Donation.aggregate([
      {
        $match: {
          ...templeFilter,
          paymentStatus: 'verified',
          paymentDate: { $lt: startOfMonth },
        },
      },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    Expense.aggregate([
      {
        $match: {
          ...templeFilter,
          status: 'Approved',
          expenseDate: { $lt: startOfMonth },
        },
      },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
  ]);

  const openingBalance =
    (priorDonationsAgg[0]?.total || 0) - (priorExpensesAgg[0]?.total || 0);

  // Month's verified donations & approved/pending/rejected expenses
  const [
    monthDonationsAgg,
    monthExpenseStatusAgg,
    categoryBreakdownAgg,
    festivalCollectionsAgg,
  ] = await Promise.all([
    Donation.aggregate([
      {
        $match: {
          ...templeFilter,
          paymentStatus: 'verified',
          paymentDate: { $gte: startOfMonth, $lte: endOfMonth },
        },
      },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    Expense.aggregate([
      {
        $match: {
          ...templeFilter,
          expenseDate: { $gte: startOfMonth, $lte: endOfMonth },
        },
      },
      { $group: { _id: '$status', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    Expense.aggregate([
      {
        $match: {
          ...templeFilter,
          status: 'Approved',
          expenseDate: { $gte: startOfMonth, $lte: endOfMonth },
        },
      },
      {
        $group: {
          _id: '$category',
          amount: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { amount: -1 } },
    ]),
    Donation.aggregate([
      {
        $match: {
          ...templeFilter,
          paymentStatus: 'verified',
          festivalId: { $ne: null },
          paymentDate: { $gte: startOfMonth, $lte: endOfMonth },
        },
      },
      {
        $group: {
          _id: '$festivalId',
          amount: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { amount: -1 } },
    ]),
  ]);

  const festivalIds = festivalCollectionsAgg.map((f) => f._id);
  const festivals = await Festival.find({ _id: { $in: festivalIds } }).select('name');
  const festivalNameMap = new Map(festivals.map((f) => [String(f._id), f.name]));

  const statusMap = {};
  monthExpenseStatusAgg.forEach((s) => {
    statusMap[s._id] = { total: s.total, count: s.count };
  });

  const totalDonations = monthDonationsAgg[0]?.total || 0;
  const verifiedDonationCount = monthDonationsAgg[0]?.count || 0;
  const totalApprovedExpenses = statusMap.Approved?.total || 0;
  const approvedExpenseCount = statusMap.Approved?.count || 0;
  const pendingExpensesAmount = statusMap['Pending Verification']?.total || 0;
  const pendingExpenseCount = statusMap['Pending Verification']?.count || 0;
  const rejectedExpenseCount = statusMap.Rejected?.count || 0;

  const closingBalance = openingBalance + totalDonations - totalApprovedExpenses;

  return {
    templeId: tid,
    month: Number(month),
    year: Number(year),
    openingBalance,
    totalDonations,
    totalApprovedExpenses,
    pendingExpensesAmount,
    closingBalance,
    categoryBreakdown: categoryBreakdownAgg.map((c) => ({
      category: c._id,
      amount: c.amount,
      count: c.count,
    })),
    festivalCollections: festivalCollectionsAgg.map((f) => ({
      festivalId: f._id,
      festivalName: festivalNameMap.get(String(f._id)) || 'Festival Campaign',
      amount: f.amount,
      count: f.count,
    })),
    transactionSummary: {
      verifiedDonationCount,
      approvedExpenseCount,
      pendingExpenseCount,
      rejectedExpenseCount,
    },
  };
};

module.exports = {
  calculateFinancialOverview,
  computeMonthlyReportData,
  toObjectId,
};
