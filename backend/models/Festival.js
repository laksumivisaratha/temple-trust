const mongoose = require('mongoose');

const festivalSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Festival name is required'],
      trim: true,
      maxlength: [150, 'Festival name cannot exceed 150 characters'],
    },
    templeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Temple',
      required: [true, 'Temple ID is required'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    targetAmount: {
      type: Number,
      required: [true, 'Target contribution amount is required'],
      min: [1, 'Target amount must be positive'],
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
    },
    banner: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['upcoming', 'active', 'completed'],
      default: 'active',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

festivalSchema.index({ templeId: 1, status: 1 });
festivalSchema.index({ startDate: 1, endDate: 1 });

module.exports = mongoose.model('Festival', festivalSchema);
