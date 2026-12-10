const path = require('path');
const fs = require('fs');
const Expense = require('../models/Expense');
const Temple = require('../models/Temple');
const Festival = require('../models/Festival');
const { AppError } = require('../middleware/errorMiddleware');
const { uploadDir } = require('../middleware/uploadMiddleware');
const { generateReferenceId } = require('../utils/idGenerator');
const { logAudit } = require('../utils/auditLogger');

const createExpense = async (req, res, next) => {
  try {
    const { templeId, festivalId, category, title, amount, expenseDate, description } = req.body;

    if (!templeId || !category || !title || !amount || !description) {
      return next(
        new AppError('Temple, category, title, amount, and description are required.', 400)
      );
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return next(new AppError('Expense amount must be greater than 0.', 400));
    }

    if (!Expense.EXPENSE_CATEGORIES.includes(category)) {
      return next(new AppError('Invalid expense category.', 400));
    }

    const temple = await Temple.findById(templeId);
    if (!temple) {
      return next(new AppError('Temple not found.', 404));
    }

    let validFestivalId = null;
    if (festivalId) {
      const festival = await Festival.findById(festivalId);
      if (!festival) {
        return next(new AppError('Selected festival not found.', 404));
      }
      validFestivalId = festival._id;
    }

    const billDocument = req.file
      ? {
          filename: req.file.filename,
          originalName: req.file.originalname,
          mimeType: req.file.mimetype,
          url: `/api/expenses/bill/${req.file.filename}`,
        }
      : { filename: '', originalName: '', mimeType: '', url: '' };

    const expense = await Expense.create({
      expenseId: generateReferenceId('EXP'),
      templeId: temple._id,
      festivalId: validFestivalId,
      category,
      title: String(title).trim(),
      amount: numericAmount,
      expenseDate: expenseDate ? new Date(expenseDate) : new Date(),
      description: String(description).trim(),
      billDocument,
      status: 'Pending Verification',
      submittedBy: req.user._id,
    });

    await logAudit({
      action: 'EXPENSE_SUBMITTED',
      entityType: 'Expense',
      entityId: expense.expenseId,
      user: req.user,
      details: {
        title: expense.title,
        category: expense.category,
        amount: expense.amount,
        hasBill: Boolean(req.file),
      },
      req,
    });

    const populated = await Expense.findById(expense._id)
      .populate('templeId', 'name location')
      .populate('festivalId', 'name')
      .populate('submittedBy', 'name role');

    res.status(201).json({
      success: true,
      message: 'Expense submitted for verification.',
      expense: populated,
    });
  } catch (error) {
    next(error);
  }
};

const getExpenses = async (req, res, next) => {
  try {
    const {
      templeId,
      category,
      festivalId,
      status,
      search,
      startDate,
      endDate,
      page = 1,
      limit = 20,
    } = req.query;

    const isPrivileged = req.user && ['admin', 'auditor'].includes(req.user.role);
    const query = {};

    // Public transparency users can ONLY see Approved expenses
    if (isPrivileged) {
      if (status && status !== 'all' && Expense.EXPENSE_STATUSES.includes(status)) {
        query.status = status;
      }
    } else {
      query.status = 'Approved';
    }

    if (templeId && templeId !== 'all') query.templeId = templeId;
    if (category && category !== 'all') query.category = category;
    if (festivalId && festivalId !== 'all') query.festivalId = festivalId;

    if (search) {
      const regex = new RegExp(String(search).trim(), 'i');
      query.$or = [{ title: regex }, { description: regex }, { expenseId: regex }];
    }

    if (startDate || endDate) {
      query.expenseDate = {};
      if (startDate) query.expenseDate.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.expenseDate.$lte = end;
      }
    }

    const pageNum = Math.max(Number(page), 1);
    const limitNum = Math.min(Math.max(Number(limit), 1), 100);
    const skip = (pageNum - 1) * limitNum;

    const [expenses, total] = await Promise.all([
      Expense.find(query)
        .populate('templeId', 'name location')
        .populate('festivalId', 'name')
        .populate('submittedBy', 'name role')
        .populate('verifiedBy', 'name role')
        .sort({ expenseDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Expense.countDocuments(query),
    ]);

    res.json({
      success: true,
      expenses,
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

const approveExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return next(new AppError('Expense record not found.', 404));
    }

    // Strict financial control: submitter cannot approve their own expense
    if (String(expense.submittedBy) === String(req.user._id)) {
      return next(
        new AppError(
          'Dual-control policy violation: You cannot approve an expense that you submitted yourself.',
          403
        )
      );
    }

    if (expense.status !== 'Pending Verification') {
      return next(
        new AppError(`Expense has already been processed (status: ${expense.status}).`, 400)
      );
    }

    expense.status = 'Approved';
    expense.verifiedBy = req.user._id;
    expense.verificationDate = new Date();
    expense.verificationRemarks = req.body.remarks ? String(req.body.remarks).trim() : 'Approved after document verification.';
    await expense.save();

    await logAudit({
      action: 'EXPENSE_APPROVED',
      entityType: 'Expense',
      entityId: expense.expenseId,
      user: req.user,
      details: {
        amount: expense.amount,
        category: expense.category,
        remarks: expense.verificationRemarks,
      },
      req,
    });

    const populated = await Expense.findById(expense._id)
      .populate('templeId', 'name location')
      .populate('submittedBy', 'name role')
      .populate('verifiedBy', 'name role');

    res.json({
      success: true,
      message: 'Expense approved and published to transparency ledger.',
      expense: populated,
    });
  } catch (error) {
    next(error);
  }
};

const rejectExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return next(new AppError('Expense record not found.', 404));
    }

    if (String(expense.submittedBy) === String(req.user._id)) {
      return next(
        new AppError(
          'Dual-control policy violation: You cannot reject an expense that you submitted yourself.',
          403
        )
      );
    }

    if (expense.status !== 'Pending Verification') {
      return next(
        new AppError(`Expense has already been processed (status: ${expense.status}).`, 400)
      );
    }

    const remarks = req.body.remarks ? String(req.body.remarks).trim() : '';
    if (!remarks) {
      return next(new AppError('Rejection remarks explaining the reason are required.', 400));
    }

    expense.status = 'Rejected';
    expense.verifiedBy = req.user._id;
    expense.verificationDate = new Date();
    expense.verificationRemarks = remarks;
    await expense.save();

    await logAudit({
      action: 'EXPENSE_REJECTED',
      entityType: 'Expense',
      entityId: expense.expenseId,
      user: req.user,
      details: {
        amount: expense.amount,
        category: expense.category,
        remarks,
      },
      req,
    });

    const populated = await Expense.findById(expense._id)
      .populate('templeId', 'name location')
      .populate('submittedBy', 'name role')
      .populate('verifiedBy', 'name role');

    res.json({
      success: true,
      message: 'Expense rejected.',
      expense: populated,
    });
  } catch (error) {
    next(error);
  }
};

const getExpenseBill = async (req, res, next) => {
  try {
    const { filename } = req.params;
    const safeFilename = path.basename(filename);

    const expense = await Expense.findOne({ 'billDocument.filename': safeFilename });
    if (!expense) {
      return next(new AppError('Supporting bill document not found.', 404));
    }

    const isPrivileged = req.user && ['admin', 'auditor'].includes(req.user.role);
    if (!isPrivileged && expense.status !== 'Approved') {
      return next(
        new AppError('You are not authorized to view documents for unapproved expenses.', 403)
      );
    }

    const filePath = path.join(uploadDir, safeFilename);
    if (!fs.existsSync(filePath)) {
      return next(new AppError('File not found on server storage.', 404));
    }

    res.sendFile(filePath);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createExpense,
  getExpenses,
  approveExpense,
  rejectExpense,
  getExpenseBill,
};
