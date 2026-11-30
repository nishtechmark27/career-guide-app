import mongoose from 'mongoose';

const otpVerificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
      index: true
    },
    hashedOtp: {
      type: String,
      required: [true, 'Hashed OTP is required']
    },
    purpose: {
      type: String,
      enum: ['registration', 'login'],
      required: true,
      index: true
    },
    registrationData: {
      name: { type: String, trim: true },
      email: { type: String, trim: true, lowercase: true },
      phone: { type: String, trim: true },
      password: { type: String },
      educationLevel: { type: String, default: 'Undergraduate' },
      college: { type: String, default: '' },
      stream: { type: String, default: 'Computer Science' }
    },
    attempts: {
      type: Number,
      default: 0,
      max: [5, 'Maximum attempts exceeded']
    },
    isVerified: {
      type: Boolean,
      default: false
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 } // TTL index: documents automatically expire after expiresAt
    }
  },
  {
    timestamps: true,
    collection: 'otp_verifications'
  }
);

// Compound index for querying active OTPs quickly
otpVerificationSchema.index({ email: 1, purpose: 1, isVerified: 1 });

export const OtpVerification = mongoose.models.OtpVerification || mongoose.model('OtpVerification', otpVerificationSchema);
export default OtpVerification;
