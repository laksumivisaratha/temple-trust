const mongoose = require('mongoose');

const templeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Temple name is required'],
      trim: true,
      maxlength: [150, 'Temple name cannot exceed 150 characters'],
    },
    location: {
      type: String,
      required: [true, 'Location (City, State) is required'],
      trim: true,
    },
    address: {
      type: String,
      trim: true,
      default: '',
    },
    deity: {
      type: String,
      trim: true,
      default: '',
    },
    establishedYear: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    image: {
      type: String,
      default: '',
    },
    contactDetails: {
      phone: { type: String, trim: true, default: '' },
      email: { type: String, trim: true, default: '' },
      website: { type: String, trim: true, default: '' },
      trusteeName: { type: String, trim: true, default: '' },
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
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

templeSchema.index({ name: 'text', location: 'text', description: 'text' });
templeSchema.index({ location: 1, status: 1 });

module.exports = mongoose.model('Temple', templeSchema);
