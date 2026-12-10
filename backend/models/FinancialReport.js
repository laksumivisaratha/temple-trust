const mongoose = require('mongoose');

const financialReportSchema = new mongoose.Schema(
  {
    templeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Temple',
      default: null, // null indicates consolidated all-temples report
    },
    month: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    year: {
      type: Number,
      required: true,
      min: 2020,
      max: 2100,
    },
    openingBalance: {
      type: Number,
      required: true,
      default: 0,
    },
    totalDonations: {
      type: Number,
      required: true,
      default: 0,
    },
    totalApprovedExpenses: {
      type: Number,
      required: true,
      default: 0,
    },
    pendingExpensesAmount: {
      type: Number,
      default: 0,
    },
    closingBalance: {
      type: Number,
      required: true,
      default: 0,
    },
    categoryBreakdown: [
      {
        category: String,
        amount: Number,
        count: Number,
      },
    ],
    festivalCollections: [
      {
        festivalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Festival' },
        festivalName: String,
        amount: Number,
        count: Number,
      },
    ],
    transactionSummary: {
      verifiedDonationCount: { type: Number, default: 0 },
      approvedExpenseCount: { type: Number, default: 0 },
      pendingExpenseCount: { type: Number, default: 0 },
      rejectedExpenseCount: { type: Number, default: 0 },
    },
    verificationInfo: {
      verifiedTransactionsOnly: { type: Boolean, default: true },
      generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      generatedByName: { type: String, default: '' },
      disclaimer: {
        type: String,
        default:
          'Published figures reflect recorded and verified platform transactions and are not automatically an independently certified audit.',
      },
    },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'published',
    },
    generatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

financialReportSchema.index({ templeId: 1, year: -1, month: -1 }, { unique: true });

module.exports = mongoose.model('FinancialReport', financialReportSchema);
