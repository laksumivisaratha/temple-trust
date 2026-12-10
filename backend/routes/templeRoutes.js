const express = require('express');
const {
  getTemples,
  getTempleById,
  createTemple,
  updateTemple,
  deleteTemple,
} = require('../controllers/templeController');
const { protect, optionalAuth, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', optionalAuth, getTemples);
router.get('/:id', getTempleById);
router.post('/', protect, authorize('admin'), createTemple);
router.put('/:id', protect, authorize('admin'), updateTemple);
router.delete('/:id', protect, authorize('admin'), deleteTemple);

module.exports = router;
