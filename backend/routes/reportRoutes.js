const express = require('express');
const {
  getMonthlyReport,
  saveMonthlyReport,
  listSavedReports,
  getFinancialSummary,
  downloadReport,
  getAuditLogs,
  getAuditCheck,
  downloadAuditReport,
} = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/monthly', getMonthlyReport);
router.post('/monthly', protect, authorize('admin'), saveMonthlyReport);
router.get('/list', listSavedReports);
router.get('/summary', getFinancialSummary);
router.get('/download', downloadReport);

router.get('/audit-logs', protect, authorize('admin', 'auditor'), getAuditLogs);
router.get('/audit-check', protect, authorize('admin', 'auditor'), getAuditCheck);
router.get('/audit-download', protect, authorize('admin', 'auditor'), downloadAuditReport);

module.exports = router;
