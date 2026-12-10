const express = require('express');
const {
  createExpense,
  getExpenses,
  approveExpense,
  rejectExpense,
  getExpenseBill,
} = require('../controllers/expenseController');
const { protect, optionalAuth, authorize } = require('../middleware/authMiddleware');
const { uploadBill } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.post('/', protect, authorize('admin'), uploadBill.single('billDocument'), createExpense);
router.get('/', optionalAuth, getExpenses);
router.get('/bill/:filename', optionalAuth, getExpenseBill);
router.put('/:id/approve', protect, authorize('admin'), approveExpense);
router.put('/:id/reject', protect, authorize('admin'), rejectExpense);

module.exports = router;
