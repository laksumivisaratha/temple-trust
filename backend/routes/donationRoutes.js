const express = require('express');
const {
  createDonationOrder,
  verifyDonationPayment,
  sandboxCompletePayment,
  markDonationFailed,
  getDonations,
  getMyDonations,
  getDonationById,
  downloadReceipt,
} = require('../controllers/donationController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', protect, createDonationOrder);
router.post('/create-order', protect, createDonationOrder);
router.post('/verify', protect, verifyDonationPayment);
router.post('/sandbox-complete', protect, sandboxCompletePayment);
router.post('/mark-failed', protect, markDonationFailed);

router.get('/', optionalAuth, getDonations);
router.get('/my-donations', protect, getMyDonations);
router.get('/:id/receipt', protect, downloadReceipt);
router.get('/:id', optionalAuth, getDonationById);

module.exports = router;
