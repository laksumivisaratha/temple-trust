const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { AppError } = require('../middleware/errorMiddleware');
const { logAudit } = require('../utils/auditLogger');

const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone,
  status: user.status,
  createdAt: user.createdAt,
});

const register = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password) {
      return next(new AppError('Name, email, and password are required.', 400));
    }

    if (String(password).length < 6) {
      return next(new AppError('Password must be at least 6 characters long.', 400));
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return next(new AppError('An account with this email already exists.', 409));
    }

    const passwordHash = await User.hashPassword(password);

    // Public registration always creates a devotee account to prevent privilege escalation
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'devotee',
      phone: phone ? String(phone).trim() : '',
    });

    await logAudit({
      action: 'USER_REGISTERED',
      entityType: 'User',
      entityId: user._id,
      user,
      details: { email: user.email, role: user.role },
      req,
    });

    const token = generateToken(user);

    res.status(201).json({
      success: true,
      message: 'Registration successful.',
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return next(new AppError('Email and password are required.', 400));
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

    if (!user) {
      return next(new AppError('Invalid email or password.', 401));
    }

    if (user.status !== 'active') {
      return next(new AppError('Account is suspended. Contact administrator.', 403));
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return next(new AppError('Invalid email or password.', 401));
    }

    const token = generateToken(user);

    await logAudit({
      action: 'USER_LOGIN',
      entityType: 'User',
      entityId: user._id,
      user,
      details: { role: user.role },
      req,
    });

    res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-passwordHash');
    if (!user) {
      return next(new AppError('User not found.', 404));
    }
    res.json({
      success: true,
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const { name, phone } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) {
      return next(new AppError('User not found.', 404));
    }

    if (name && String(name).trim().length >= 2) {
      user.name = String(name).trim();
    }
    if (phone !== undefined) {
      user.phone = String(phone).trim();
    }

    await user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return next(new AppError('Current password and new password are required.', 400));
    }
    if (String(newPassword).length < 6) {
      return next(new AppError('New password must be at least 6 characters long.', 400));
    }

    const user = await User.findById(req.user._id).select('+passwordHash');
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return next(new AppError('Current password is incorrect.', 401));
    }

    user.passwordHash = await User.hashPassword(newPassword);
    await user.save();

    await logAudit({
      action: 'PASSWORD_CHANGED',
      entityType: 'User',
      entityId: user._id,
      user,
      req,
    });

    res.json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (error) {
    next(error);
  }
};

const getAllUsers = async (req, res, next) => {
  try {
    const { role, search, page = 1, limit = 20 } = req.query;
    const query = {};
    if (role && ['devotee', 'admin', 'auditor'].includes(role)) {
      query.role = role;
    }
    if (search) {
      const regex = new RegExp(String(search).trim(), 'i');
      query.$or = [{ name: regex }, { email: regex }];
    }

    const skip = (Math.max(Number(page), 1) - 1) * Math.min(Number(limit), 100);
    const maxLimit = Math.min(Number(limit), 100);

    const [users, total] = await Promise.all([
      User.find(query).select('-passwordHash').sort({ createdAt: -1 }).skip(skip).limit(maxLimit),
      User.countDocuments(query),
    ]);

    res.json({
      success: true,
      users,
      pagination: {
        total,
        page: Number(page),
        pages: Math.ceil(total / maxLimit),
      },
    });
  } catch (error) {
    next(error);
  }
};

const updateUserRoleOrStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { role, status } = req.body;

    if (String(id) === String(req.user._id)) {
      return next(new AppError('You cannot modify your own role or account status.', 400));
    }

    const user = await User.findById(id);
    if (!user) {
      return next(new AppError('User not found.', 404));
    }

    if (role && ['devotee', 'admin', 'auditor'].includes(role)) {
      user.role = role;
    }
    if (status && ['active', 'suspended'].includes(status)) {
      user.status = status;
    }

    await user.save();

    await logAudit({
      action: 'USER_UPDATED_BY_ADMIN',
      entityType: 'User',
      entityId: user._id,
      user: req.user,
      details: { targetEmail: user.email, role: user.role, status: user.status },
      req,
    });

    res.json({
      success: true,
      message: 'User updated successfully.',
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getProfile,
  updateProfile,
  changePassword,
  getAllUsers,
  updateUserRoleOrStatus,
};
