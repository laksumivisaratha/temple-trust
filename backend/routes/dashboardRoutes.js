const express = require('express');
const {
  getOverview,
  getDonationAnalytics,
  getExpenseAnalytics,
} = require('../controllers/dashboardController');

const router = express.Router();

router.get('/overview', getOverview);
router.get('/donations', getDonationAnalytics);
router.get('/expenses', getExpenseAnalytics);

module.exports = router;
