const express = require('express');
const {
  createFestival,
  getFestivals,
  getFestivalById,
  updateFestival,
  getMyFestivalContributions,
} = require('../controllers/festivalController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', protect, authorize('admin'), createFestival);
router.get('/', getFestivals);
router.get('/my-contributions', protect, getMyFestivalContributions);
router.get('/:id', getFestivalById);
router.put('/:id', protect, authorize('admin'), updateFestival);

module.exports = router;
