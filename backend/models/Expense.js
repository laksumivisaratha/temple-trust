const mongoose = require('mongoose');

const EXPENSE_CATEGORIES = [
  'Temple Maintenance',
  'Electricity and Water',
  'Annadhanam',
  'Employee Salaries',
  'Festival Arrangements',
  'Renovation',
  'Pooja Materials',
  'Charity Activities',
];

const EXPENSE_STATUSES = ['Pending Verification', 'Approved', 'Rejected'];

const expenseSchema = new mongoose.Schema(
  {
    expenseId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    templeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Temple',
      required: [true, 'Temple ID is required'],
    },
    festivalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Festival',
      default: null,
    },
    category: {
      type: String,
      required: [true, 'Expense category is required'],
      enum: EXPENSE_CATEGORIES,
    },
    title: {
      type: String,
      required: [true, 'Expense title is required'],
      trim: true,
      maxlength: [200, 'Expense title cannot exceed 200 characters'],
    },
    amount: {
      type: Number,
      required: [true, 'Expense amount is required'],
      min: [1, 'Expense amount must be greater than 0'],
    },
    expenseDate: {
      type: Date,
      required: [true, 'Expense date is required'],
      default: Date.now,
    },
    description: {
      type: String,
      required: [true, 'Expense description is required'],
      trim: true,
      maxlength: [1500, 'Description cannot exceed 1500 characters'],
    },
    billDocument: {
      filename: { type: String, default: '' },
      originalName: { type: String, default: '' },
      mimeType: { type: String, default: '' },
      url: { type: String, default: '' },
    },
    status: {
      type: String,
      enum: EXPENSE_STATUSES,
      default: 'Pending Verification',
    },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Submitter is required'],
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    verificationDate: {
      type: Date,
      default: null,
    },
    verificationRemarks: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

expenseSchema.index({ templeId: 1, status: 1, expenseDate: -1 });
expenseSchema.index({ category: 1, status: 1 });
expenseSchema.index({ festivalId: 1, status: 1 });
expenseSchema.index({ submittedBy: 1 });

module.exports = mongoose.model('Expense', expenseSchema);
module.exports.EXPENSE_CATEGORIES = EXPENSE_CATEGORIES;
module.exports.EXPENSE_STATUSES = EXPENSE_STATUSES;
