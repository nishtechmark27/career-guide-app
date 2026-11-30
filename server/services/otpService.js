import crypto from 'crypto';
import OtpVerification from '../models/OtpVerification.js';
import { sendOtpEmail } from './emailService.js';

const OTP_EXPIRATION_MS = 5 * 60 * 1000; // 5 minutes
const RESEND_COOLDOWN_MS = 30 * 1000;     // 30 seconds
const MAX_ATTEMPTS = 5;

// Secure Hash helper
export const hashOtp = (otp, email) => {
  const salt = process.env.JWT_SECRET || 'career_guide_otp_salt_secure_2026';
  return crypto.createHash('sha256').update(`${otp}_${email.toLowerCase()}_${salt}`).digest('hex');
};

// Generate 6-digit cryptographically secure numeric OTP
export const generateSixDigitOtp = () => {
  return crypto.randomInt(100000, 999999).toString();
};

/**
 * Request a new OTP for Registration or Login
 */
export const requestOtp = async ({ email, purpose, userId = null, registrationData = null, userName = 'Student' }) => {
  const normalizedEmail = email.toLowerCase().trim();

  // 1. Check Resend Cooldown (30s)
  const recentOtp = await OtpVerification.findOne({
    email: normalizedEmail,
    purpose,
    isVerified: false
  }).sort({ createdAt: -1 });

  if (recentOtp) {
    const timeSinceLast = Date.now() - new Date(recentOtp.createdAt).getTime();
    if (timeSinceLast < RESEND_COOLDOWN_MS) {
      const waitSeconds = Math.ceil((RESEND_COOLDOWN_MS - timeSinceLast) / 1000);
      throw new Error(`Please wait ${waitSeconds}s before requesting a new OTP.`);
    }
  }

  // 2. Invalidate all previous unverified OTPs for this email and purpose
  await OtpVerification.deleteMany({
    email: normalizedEmail,
    purpose,
    isVerified: false
  });

  // 3. Generate new 6-digit OTP and secure hash
  const rawOtp = generateSixDigitOtp();
  const hashedOtp = hashOtp(rawOtp, normalizedEmail);
  const expiresAt = new Date(Date.now() + OTP_EXPIRATION_MS);

  // 4. Save to MongoDB
  const verificationRecord = await OtpVerification.create({
    userId,
    email: normalizedEmail,
    hashedOtp,
    purpose,
    registrationData,
    expiresAt,
    isVerified: false,
    attempts: 0
  });

  // 5. Send Professional Email
  await sendOtpEmail({ to: normalizedEmail, otp: rawOtp, purpose });

  // Return safe response (in non-production, include debugOtp so local testing is immediate)
  const isDev = process.env.NODE_ENV !== 'production';

  return {
    success: true,
    message: `A 6-digit verification code has been sent to ${normalizedEmail}`,
    email: normalizedEmail,
    cooldownSeconds: 30,
    expiresInSeconds: 300,
    ...(isDev ? { debugOtp: rawOtp } : {})
  };
};

/**
 * Verify OTP
 */
export const verifyOtp = async ({ email, otp, purpose }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const cleanOtp = String(otp || '').trim();

  if (!cleanOtp || cleanOtp.length !== 6) {
    throw new Error('Please enter a valid 6-digit OTP code.');
  }

  // 1. Find active OTP record
  const record = await OtpVerification.findOne({
    email: normalizedEmail,
    purpose,
    isVerified: false
  }).sort({ createdAt: -1 });

  if (!record) {
    throw new Error('No active OTP found. Please request a new code.');
  }

  // 2. Check Expiration
  if (new Date() > new Date(record.expiresAt)) {
    await OtpVerification.deleteOne({ _id: record._id });
    throw new Error('OTP has expired. Please request a new one.');
  }

  // 3. Check Attempts Limit (Max 5)
  if (record.attempts >= MAX_ATTEMPTS) {
    await OtpVerification.deleteOne({ _id: record._id });
    throw new Error('Maximum incorrect attempts exceeded. Please request a new OTP.');
  }

  // 4. Validate Hash
  const computedHash = hashOtp(cleanOtp, normalizedEmail);
  if (computedHash !== record.hashedOtp) {
    record.attempts += 1;
    await record.save();
    const remaining = MAX_ATTEMPTS - record.attempts;
    if (remaining <= 0) {
      await OtpVerification.deleteOne({ _id: record._id });
      throw new Error('Maximum attempts exceeded. Please request a new OTP.');
    }
    throw new Error(`Invalid verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`);
  }

  // 5. Mark as verified & return verification record
  record.isVerified = true;
  await record.save();

  return record;
};
