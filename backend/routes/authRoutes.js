const express = require('express');
const {
  register,
  login,
  getProfile,
  updateProfile,
  changePassword,
  getAllUsers,
  updateUserRoleOrStatus,
} = require('../controllers/authController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/profile', protect, getProfile);
router.put('/profile', protect, updateProfile);
router.put('/change-password', protect, changePassword);

router.get('/users', protect, authorize('admin', 'auditor'), getAllUsers);
router.put('/users/:id', protect, authorize('admin'), updateUserRoleOrStatus);

module.exports = router;
