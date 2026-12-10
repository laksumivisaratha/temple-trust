const FinancialReport = require('../models/FinancialReport');
const Temple = require('../models/Temple');
const Donation = require('../models/Donation');
const Expense = require('../models/Expense');
const Festival = require('../models/Festival');
const AuditLog = require('../models/AuditLog');
const { AppError } = require('../middleware/errorMiddleware');
const {
  calculateFinancialOverview,
  computeMonthlyReportData,
  toObjectId,
} = require('../services/financialService');
const {
  generateMonthlyReportPdf,
  generateAuditReportPdf,
} = require('../services/pdfService');
const { logAudit } = require('../utils/auditLogger');

const escapeCsv = (val) => {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const getMonthlyReport = async (req, res, next) => {
  try {
    const now = new Date();
    const month = Number(req.query.month || now.getMonth() + 1);
    const year = Number(req.query.year || now.getFullYear());
    const templeId = req.query.templeId || 'all';

    if (month < 1 || month > 12 || year < 2020 || year > 2100) {
      return next(new AppError('Invalid month or year specified.', 400));
    }

    const reportData = await computeMonthlyReportData({ templeId, month, year });
    const tid = toObjectId(templeId);
    const temple = tid ? await Temple.findById(tid).select('name location').lean() : null;

    const savedReport = await FinancialReport.findOne({
      templeId: tid,
      month,
      year,
    })
      .populate('verificationInfo.generatedBy', 'name role')
      .lean();

    res.json({
      success: true,
      report: {
        ...reportData,
        templeName: temple ? temple.name : 'All Registered Temples (Consolidated)',
        templeLocation: temple ? temple.location : 'All India',
        isSaved: Boolean(savedReport),
        savedReportId: savedReport?._id || null,
        generatedAt: savedReport?.generatedAt || new Date(),
        verificationInfo: savedReport?.verificationInfo || {
          verifiedTransactionsOnly: true,
          generatedByName: 'Live Platform Ledger Calculation',
          disclaimer:
            'Published figures reflect recorded and verified platform transactions and are not automatically an independently certified audit.',
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

const saveMonthlyReport = async (req, res, next) => {
  try {
    const now = new Date();
    const month = Number(req.body.month || now.getMonth() + 1);
    const year = Number(req.body.year || now.getFullYear());
    const templeId = req.body.templeId || 'all';

    if (month < 1 || month > 12 || year < 2020 || year > 2100) {
      return next(new AppError('Invalid month or year specified.', 400));
    }

    const reportData = await computeMonthlyReportData({ templeId, month, year });
    const tid = toObjectId(templeId);

    const saved = await FinancialReport.findOneAndUpdate(
      { templeId: tid, month, year },
      {
        ...reportData,
        verificationInfo: {
          verifiedTransactionsOnly: true,
          generatedBy: req.user._id,
          generatedByName: req.user.name,
          disclaimer:
            'Published figures reflect recorded and verified platform transactions and are not automatically an independently certified audit.',
        },
        status: req.body.status || 'published',
        generatedAt: new Date(),
      },
      { upsert: true, new: true }
    ).populate('templeId', 'name location');

    await logAudit({
      action: 'MONTHLY_REPORT_GENERATED',
      entityType: 'FinancialReport',
      entityId: saved._id,
      user: req.user,
      details: { month, year, templeId: tid || 'all', closingBalance: saved.closingBalance },
      req,
    });

    res.status(201).json({
      success: true,
      message: 'Monthly financial report generated and published.',
      report: saved,
    });
  } catch (error) {
    next(error);
  }
};

const listSavedReports = async (req, res, next) => {
  try {
    const reports = await FinancialReport.find()
      .populate('templeId', 'name location')
      .populate('verificationInfo.generatedBy', 'name role')
      .sort({ year: -1, month: -1 })
      .limit(36)
      .lean();

    res.json({
      success: true,
      reports,
    });
  } catch (error) {
    next(error);
  }
};

const getFinancialSummary = async (req, res, next) => {
  try {
    const { templeId = 'all', startDate, endDate } = req.query;
    const tid = toObjectId(templeId);
    const overview = await calculateFinancialOverview({ templeId, startDate, endDate });

    const templeFilter = tid ? { templeId: tid } : {};
    const dateDonationFilter = {};
    const dateExpenseFilter = {};

    if (startDate || endDate) {
      dateDonationFilter.paymentDate = {};
      dateExpenseFilter.expenseDate = {};
      if (startDate) {
        dateDonationFilter.paymentDate.$gte = new Date(startDate);
        dateExpenseFilter.expenseDate.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        dateDonationFilter.paymentDate.$lte = end;
        dateExpenseFilter.expenseDate.$lte = end;
      }
    }

    const [
      categoryExpenses,
      purposeDonations,
      festivalCollections,
      monthlyDonations,
      monthlyExpenses,
      recentActivitiesDonations,
      recentActivitiesExpenses,
    ] = await Promise.all([
      Expense.aggregate([
        { $match: { ...templeFilter, ...dateExpenseFilter, status: 'Approved' } },
        { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { total: -1 } },
      ]),
      Donation.aggregate([
        { $match: { ...templeFilter, ...dateDonationFilter, paymentStatus: 'verified' } },
        { $group: { _id: '$purpose', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { total: -1 } },
      ]),
      Donation.aggregate([
        {
          $match: {
            ...templeFilter,
            ...dateDonationFilter,
            paymentStatus: 'verified',
            festivalId: { $ne: null },
          },
        },
        { $group: { _id: '$festivalId', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { total: -1 } },
      ]),
      Donation.aggregate([
        { $match: { ...templeFilter, paymentStatus: 'verified' } },
        {
          $group: {
            _id: { year: { $year: '$paymentDate' }, month: { $month: '$paymentDate' } },
            donations: { $sum: '$amount' },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
      Expense.aggregate([
        { $match: { ...templeFilter, status: 'Approved' } },
        {
          $group: {
            _id: { year: { $year: '$expenseDate' }, month: { $month: '$expenseDate' } },
            expenses: { $sum: '$amount' },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
      Donation.find({ ...templeFilter })
        .populate('templeId', 'name')
        .sort({ createdAt: -1 })
        .limit(8)
        .select('donationId templeId amount purpose paymentStatus paymentDate anonymous donorNameSnapshot')
        .lean(),
      Expense.find({ ...templeFilter })
        .populate('templeId', 'name')
        .sort({ createdAt: -1 })
        .limit(8)
        .select('expenseId templeId title category amount status expenseDate')
        .lean(),
    ]);

    const festivalIds = festivalCollections.map((f) => f._id);
    const festivals = await Festival.find({ _id: { $in: festivalIds } }).select('name').lean();
    const fMap = new Map(festivals.map((f) => [String(f._id), f.name]));

    const trendMap = new Map();
    monthlyDonations.forEach((m) => {
      const key = `${m._id.year}-${String(m._id.month).padStart(2, '0')}`;
      trendMap.set(key, {
        period: new Date(m._id.year, m._id.month - 1, 1).toLocaleString('en-IN', {
          month: 'short',
          year: '2-digit',
        }),
        sortKey: key,
        donations: m.donations,
        expenses: 0,
      });
    });
    monthlyExpenses.forEach((m) => {
      const key = `${m._id.year}-${String(m._id.month).padStart(2, '0')}`;
      const existing = trendMap.get(key) || {
        period: new Date(m._id.year, m._id.month - 1, 1).toLocaleString('en-IN', {
          month: 'short',
          year: '2-digit',
        }),
        sortKey: key,
        donations: 0,
        expenses: 0,
      };
      existing.expenses = m.expenses;
      trendMap.set(key, existing);
    });

    const monthlyTrends = Array.from(trendMap.values()).sort((a, b) =>
      a.sortKey.localeCompare(b.sortKey)
    );

    const recentActivities = [
      ...recentActivitiesDonations.map((d) => ({
        type: 'donation',
        referenceId: d.donationId,
        title: `Donation: ${d.purpose}`,
        subtitle: d.anonymous ? 'Anonymous Devotee' : d.donorNameSnapshot || 'Devotee',
        templeName: d.templeId?.name || '',
        amount: d.amount,
        status: d.paymentStatus === 'verified' ? 'Verified' : d.paymentStatus === 'pending' ? 'Pending' : 'Failed',
        date: d.paymentDate,
      })),
      ...recentActivitiesExpenses.map((e) => ({
        type: 'expense',
        referenceId: e.expenseId,
        title: e.title,
        subtitle: e.category,
        templeName: e.templeId?.name || '',
        amount: e.amount,
        status: e.status,
        date: e.expenseDate,
      })),
    ]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 12);

    res.json({
      success: true,
      overview,
      categoryExpenses: categoryExpenses.map((c) => ({
        category: c._id,
        amount: c.total,
        count: c.count,
      })),
      purposeDonations: purposeDonations.map((p) => ({
        purpose: p._id,
        amount: p.total,
        count: p.count,
      })),
      festivalCollections: festivalCollections.map((f) => ({
        festivalId: f._id,
        festivalName: fMap.get(String(f._id)) || 'Festival',
        amount: f.total,
        count: f.count,
      })),
      monthlyTrends,
      recentActivities,
      disclaimer:
        'Published figures reflect recorded and verified platform transactions and are not automatically an independently certified audit.',
    });
  } catch (error) {
    next(error);
  }
};

const downloadReport = async (req, res, next) => {
  try {
    const now = new Date();
    const format = String(req.query.format || 'pdf').toLowerCase();
    const month = Number(req.query.month || now.getMonth() + 1);
    const year = Number(req.query.year || now.getFullYear());
    const templeId = req.query.templeId || 'all';

    const reportData = await computeMonthlyReportData({ templeId, month, year });
    const tid = toObjectId(templeId);
    const temple = tid ? await Temple.findById(tid).select('name').lean() : null;
    const templeName = temple ? temple.name : 'All Registered Temples (Consolidated)';

    if (format === 'csv') {
      const lines = [
        ['TempleTrust Monthly Financial Transparency Statement'],
        ['Temple', templeName],
        ['Period', `${year}-${String(month).padStart(2, '0')}`],
        ['Generated At', new Date().toISOString()],
        [],
        ['Metric', 'Amount (INR)'],
        ['Opening Recorded Balance', reportData.openingBalance],
        ['Total Verified Donations', reportData.totalDonations],
        ['Total Approved Expenses', reportData.totalApprovedExpenses],
        ['Pending Expenses (Excluded from Balance)', reportData.pendingExpensesAmount],
        ['Closing Recorded Balance', reportData.closingBalance],
        [],
        ['Expense Category', 'Transactions', 'Approved Amount (INR)'],
        ...reportData.categoryBreakdown.map((c) => [c.category, c.count, c.amount]),
        [],
        ['Festival Campaign', 'Donations', 'Amount Collected (INR)'],
        ...reportData.festivalCollections.map((f) => [f.festivalName, f.count, f.amount]),
        [],
        [
          'Disclaimer',
          'Published figures reflect recorded and verified platform transactions and are not automatically an independently certified audit.',
        ],
      ];

      const csvContent = lines.map((row) => row.map(escapeCsv).join(',')).join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="TempleTrust-Monthly-Report-${year}-${String(month).padStart(2, '0')}.csv"`
      );
      return res.send(csvContent);
    }

    return generateMonthlyReportPdf(reportData, templeName, res);
  } catch (error) {
    next(error);
  }
};

const getAuditLogs = async (req, res, next) => {
  try {
    const { entityType, limit = 50 } = req.query;
    const query = {};
    if (entityType && entityType !== 'all') {
      query.entityType = entityType;
    }

    const logs = await AuditLog.find(query)
      .sort({ createdAt: -1 })
      .limit(Math.min(Number(limit), 200))
      .lean();

    res.json({
      success: true,
      logs,
    });
  } catch (error) {
    next(error);
  }
};

const buildAuditCheckData = async () => {
  const [overview, expenses, festivals, donations] = await Promise.all([
    calculateFinancialOverview(),
    Expense.find().populate('templeId', 'name').populate('submittedBy', 'name').lean(),
    Festival.find().populate('templeId', 'name').lean(),
    Donation.find().populate('templeId', 'name').lean(),
  ]);

  const discrepancies = [];

  // 1. Expenses missing supporting bill document
  const missingBills = expenses.filter((e) => !e.billDocument || !e.billDocument.filename);
  missingBills.forEach((e) => {
    discrepancies.push({
      id: `MISS-BILL-${e.expenseId}`,
      severity: e.status === 'Approved' ? 'high' : 'medium',
      type: 'Missing Supporting Bill',
      title: `Expense ${e.expenseId} (${e.title}) has no uploaded bill document`,
      description: `Status: ${e.status} | Amount: ₹${e.amount.toLocaleString('en-IN')} | Temple: ${e.templeId?.name || 'N/A'}`,
      entityId: e.expenseId,
    });
  });

  // 2. High-value pending expenses awaiting verification (> ₹25,000)
  const highPending = expenses.filter(
    (e) => e.status === 'Pending Verification' && e.amount >= 25000
  );
  highPending.forEach((e) => {
    discrepancies.push({
      id: `HIGH-PEND-${e.expenseId}`,
      severity: 'medium',
      type: 'High-Value Pending Expense',
      title: `Pending expense ${e.expenseId} exceeds ₹25,000 review threshold`,
      description: `${e.title} for ₹${e.amount.toLocaleString('en-IN')} submitted by ${e.submittedBy?.name || 'Admin'} awaits secondary approval.`,
      entityId: e.expenseId,
    });
  });

  // 3. Negative balance check
  if (overview.recordedBalance < 0) {
    discrepancies.push({
      id: 'NEG-BAL',
      severity: 'high',
      type: 'Negative Recorded Balance',
      title: 'Approved expenses exceed verified donations',
      description: `Recorded balance is ₹${overview.recordedBalance.toLocaleString('en-IN')}. Review ledger entries immediately.`,
      entityId: 'LEDGER',
    });
  }

  // 4. Festival overspending check
  const fDonationSums = new Map();
  donations
    .filter((d) => d.paymentStatus === 'verified' && d.festivalId)
    .forEach((d) => {
      const k = String(d.festivalId);
      fDonationSums.set(k, (fDonationSums.get(k) || 0) + d.amount);
    });

  const fExpenseSums = new Map();
  expenses
    .filter((e) => e.status === 'Approved' && e.festivalId)
    .forEach((e) => {
      const k = String(e.festivalId);
      fExpenseSums.set(k, (fExpenseSums.get(k) || 0) + e.amount);
    });

  festivals.forEach((f) => {
    const collected = fDonationSums.get(String(f._id)) || 0;
    const spent = fExpenseSums.get(String(f._id)) || 0;
    if (spent > collected) {
      discrepancies.push({
        id: `FEST-OVER-${f._id}`,
        severity: 'high',
        type: 'Festival Fund Deficit',
        title: `Festival '${f.name}' approved expenses exceed festival collections`,
        description: `Collected: ₹${collected.toLocaleString('en-IN')} vs Approved Spent: ₹${spent.toLocaleString('en-IN')}.`,
        entityId: String(f._id),
      });
    }
  });

  // 5. Failed or stale pending donations awareness
  const failedOrPendingDonations = donations.filter((d) => d.paymentStatus !== 'verified');
  if (failedOrPendingDonations.length > 0) {
    discrepancies.push({
      id: 'NON-VERIFIED-DONATIONS',
      severity: 'low',
      type: 'Unverified Payment Attempts',
      title: `${failedOrPendingDonations.length} non-verified donation attempts detected`,
      description:
        'These pending/failed gateway transactions are properly isolated and excluded from verified totals.',
      entityId: 'DONATIONS',
    });
  }

  return {
    overview: {
      totalVerifiedDonations: overview.totalDonations,
      totalApprovedExpenses: overview.totalApprovedExpenses,
      totalPendingExpenses: overview.pendingExpenses,
      totalRejectedExpenses: overview.rejectedExpenses,
      recordedBalance: overview.recordedBalance,
    },
    discrepancies,
    checkedAt: new Date(),
  };
};

const getAuditCheck = async (req, res, next) => {
  try {
    const data = await buildAuditCheckData();
    await logAudit({
      action: 'AUDITOR_DISCREPANCY_CHECK_RUN',
      entityType: 'Audit',
      entityId: 'SYSTEM_LEDGER',
      user: req.user,
      details: { discrepancyCount: data.discrepancies.length },
      req,
    });
    res.json({
      success: true,
      ...data,
    });
  } catch (error) {
    next(error);
  }
};

const downloadAuditReport = async (req, res, next) => {
  try {
    const data = await buildAuditCheckData();
    await logAudit({
      action: 'AUDIT_REPORT_EXPORTED',
      entityType: 'Audit',
      entityId: 'AUDIT_PDF',
      user: req.user,
      details: { format: req.query.format || 'pdf' },
      req,
    });

    if (String(req.query.format || 'pdf').toLowerCase() === 'csv') {
      const lines = [
        ['TempleTrust Auditor Verification & Discrepancy Report'],
        ['Generated At', new Date().toISOString()],
        [],
        ['Total Verified Donations', data.overview.totalVerifiedDonations],
        ['Total Approved Expenses', data.overview.totalApprovedExpenses],
        ['Pending Expenses', data.overview.totalPendingExpenses],
        ['Rejected Expenses', data.overview.totalRejectedExpenses],
        ['Recorded Available Balance', data.overview.recordedBalance],
        [],
        ['Severity', 'Type', 'Title', 'Description'],
        ...data.discrepancies.map((d) => [d.severity, d.type, d.title, d.description]),
      ];
      const csv = lines.map((r) => r.map(escapeCsv).join(',')).join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="TempleTrust-Audit-Report-${Date.now()}.csv"`);
      return res.send(csv);
    }

    return generateAuditReportPdf(data, res);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMonthlyReport,
  saveMonthlyReport,
  listSavedReports,
  getFinancialSummary,
  downloadReport,
  getAuditLogs,
  getAuditCheck,
  downloadAuditReport,
};
