import nodemailer from 'nodemailer';
import crypto from 'crypto';
import { Resend } from 'resend';

/**
 * Hash 6-digit OTP with salt & JWT secret for secure storage
 */
export const hashOtp = (otp, email) => {
  const secret = process.env.JWT_SECRET || 'career_guide_super_secret_jwt_key_2026';
  return crypto
    .createHash('sha256')
    .update(`${otp.trim()}:${email.toLowerCase().trim()}:${secret}`)
    .digest('hex');
};

/**
 * Generate cryptographically secure 6-digit OTP
 */
export const generate6DigitOtp = () => {
  return crypto.randomInt(100000, 1000000).toString();
};

/**
 * Resend Client Instance
 */
const getResendClient = () => {
  const apiKey = process.env.RESEND_API_KEY;
  if (apiKey && apiKey.startsWith('re_')) {
    return new Resend(apiKey);
  }
  return null;
};

/**
 * Configure Nodemailer SMTP Transporter
 */
const createTransporter = () => {
  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (host && user && pass) {
    return nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass }
    });
  }

  return null;
};

/**
 * Send Professional HTML OTP Email via Resend API or SMTP
 */
export const sendOtpEmail = async ({ to, otp, purpose }) => {
  const appName = 'Career Guidance and Information Portal';
  const actionText = purpose === 'registration' 
    ? 'activate your new student account' 
    : 'securely sign in to your account';

  const subject = `Your ${appName} Verification Code: ${otp}`;

  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${appName} Verification</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f4f6f9; margin: 0; padding: 20px; color: #1e293b; }
    .container { max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
    .header { background: linear-gradient(135deg, #2563eb, #1d4ed8); padding: 32px 24px; text-align: center; color: #ffffff; }
    .header h1 { margin: 0; font-size: 20px; font-weight: 700; letter-spacing: -0.5px; }
    .header p { margin: 6px 0 0 0; font-size: 13px; opacity: 0.9; }
    .body { padding: 32px 28px; }
    .intro { font-size: 15px; line-height: 1.6; color: #334155; margin-bottom: 24px; }
    .otp-card { background: #f8fafc; border: 2px dashed #cbd5e1; border-radius: 12px; padding: 20px; text-align: center; margin: 24px 0; }
    .otp-code { font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #1d4ed8; font-family: monospace; }
    .expiry { font-size: 13px; color: #64748b; margin-top: 8px; }
    .security-notice { background: #eff6ff; border-left: 4px solid #3b82f6; padding: 12px 16px; border-radius: 6px; font-size: 13px; color: #1e40af; margin-top: 24px; line-height: 1.5; }
    .footer { padding: 20px 24px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #f1f5f9; background: #fafafa; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🎓 ${appName}</h1>
      <p>Secure One-Time Password (OTP) Verification</p>
    </div>
    <div class="body">
      <p class="intro">
        Hello,<br><br>
        You requested a one-time verification code to <strong>${actionText}</strong>. Please use the 6-digit code below to complete your verification:
      </p>

      <div class="otp-card">
        <div class="otp-code">${otp}</div>
        <div class="expiry">⏱️ Valid for 5 minutes (One-time use only)</div>
      </div>

      <div class="security-notice">
        <strong>🔒 Security Notice:</strong> Never share this code with anyone. Our support team will never ask for your OTP. If you did not request this verification, please ignore this email.
      </div>
    </div>
    <div class="footer">
      &copy; 2026 ${appName}. All rights reserved.<br>
      Empowering students with verified careers, roadmaps, and opportunities.
    </div>
  </div>
</body>
</html>
  `;

  // Always log in terminal for auditing & instant local testing
  console.log('\n======================================================');
  console.log(`\x1b[33m📧 [OTP DISPATCH] ${purpose.toUpperCase()}\x1b[0m`);
  console.log(`\x1b[36mTo:\x1b[0m ${to}`);
  console.log(`\x1b[32m6-Digit OTP Code:\x1b[0m \x1b[1m${otp}\x1b[0m`);
  console.log(`\x1b[90mExpires in 5 minutes | App: ${appName}\x1b[0m`);
  console.log('======================================================\n');

  // 1. Try Resend API first if configured
  const resend = getResendClient();
  if (resend) {
    try {
      const from = process.env.EMAIL_FROM || 'Career Guidance and Information Portal <onboarding@resend.dev>';
      const { data, error } = await resend.emails.send({
        from,
        to: [to],
        subject,
        html: htmlContent
      });

      if (error) {
        console.error(`✖ Resend API warning: ${error.message}`);
        // Continue to SMTP fallback if Resend error occurs
      } else {
        console.log(`\x1b[32m✔ Email dispatched successfully via Resend API (ID: ${data.id})\x1b[0m`);
        return { sent: true, provider: 'resend', id: data.id };
      }
    } catch (err) {
      console.error(`✖ Resend API exception: ${err.message}`);
    }
  }

  // 2. Try SMTP Transporter fallback
  const transporter = createTransporter();
  if (transporter) {
    try {
      const from = process.env.SMTP_FROM || `"${appName}" <noreply@careerguide.com>`;
      const info = await transporter.sendMail({
        from,
        to,
        subject,
        html: htmlContent
      });
      console.log(`✔ SMTP Email sent successfully: ${info.messageId}`);
      return { sent: true, provider: 'smtp', messageId: info.messageId };
    } catch (err) {
      console.error(`✖ SMTP Send Failed: ${err.message}`);
      return { sent: false, error: err.message };
    }
  }

  return { sent: true, provider: 'terminal-dispatch' };
};
