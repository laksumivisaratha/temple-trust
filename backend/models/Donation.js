const mongoose = require('mongoose');

const DONATION_PURPOSES = [
  'General Temple Maintenance',
  'Annadhanam',
  'Temple Renovation',
  'Daily Pooja',
  'Education and Charity',
  'Festival Contributions',
];

const donationSchema = new mongoose.Schema(
  {
    donationId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Donor user ID is required'],
    },
    templeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Temple',
      required: [true, 'Temple ID is required'],
    },
    festivalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Festival',
      default: null,
    },
    amount: {
      type: Number,
      required: [true, 'Donation amount is required'],
      min: [1, 'Minimum donation amount is ₹1'],
    },
    purpose: {
      type: String,
      required: [true, 'Donation purpose is required'],
      enum: DONATION_PURPOSES,
    },
    orderId: {
      type: String,
      trim: true,
      sparse: true,
    },
    paymentId: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    paymentSignature: {
      type: String,
      trim: true,
      select: false,
    },
    paymentGateway: {
      type: String,
      default: 'razorpay',
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'verified', 'failed'],
      default: 'pending',
    },
    paymentDate: {
      type: Date,
      default: Date.now,
    },
    anonymous: {
      type: Boolean,
      default: false,
    },
    donorNameSnapshot: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [300, 'Notes cannot exceed 300 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

donationSchema.index({ templeId: 1, paymentStatus: 1, paymentDate: -1 });
donationSchema.index({ userId: 1, paymentDate: -1 });
donationSchema.index({ purpose: 1, paymentStatus: 1 });
donationSchema.index({ festivalId: 1, paymentStatus: 1 });

// Financial integrity guard: prevent modifying verified donations via findOneAndUpdate
donationSchema.pre('findOneAndUpdate', async function () {
  const docToUpdate = await this.model.findOne(this.getQuery());
  if (docToUpdate && docToUpdate.paymentStatus === 'verified') {
    throw new Error('Verified donation records are immutable and cannot be modified');
  }
});

module.exports = mongoose.model('Donation', donationSchema);
module.exports.DONATION_PURPOSES = DONATION_PURPOSES;
