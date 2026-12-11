import crypto from "crypto";
import nodemailer from "nodemailer";
import { Resend } from "resend";

const getResendClient = () => {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  return new Resend(apiKey);
};

const isPlaceholder = (val) => /yourgmail|your16char|placeholder|example\.com/i.test(String(val || ''));

const getSmtpTransporter = () => {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass || isPlaceholder(user) || isPlaceholder(pass)) return null;

  const port = Number(process.env.SMTP_PORT || 587);
  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    family: 4,
    auth: { user, pass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000
  });
};

const buildOtpHtml = (heading, message, otp) => `
  <div style="background:#f4f6fb;padding:35px 15px;font-family:Arial,sans-serif;">
    <div style="max-width:500px;margin:auto;background:#ffffff;padding:35px;border-radius:14px;border:1px solid #e2e8f0;">
      <h2 style="color:#2563eb;text-align:center;margin-bottom:6px;">
        Career Guidance and Information Portal
      </h2>
      <h3 style="color:#172554;text-align:center;margin-top:0;">
        ${heading}
      </h3>
      <p style="color:#475569;font-size:15px;line-height:1.6;">
        ${message}
      </p>
      <div style="background:#eff6ff;padding:22px;text-align:center;border-radius:10px;margin:25px 0;border:1px solid #bfdbfe;">
        <p style="color:#64748b;font-size:12px;letter-spacing:1.2px;margin:0;">
          YOUR 6-DIGIT VERIFICATION CODE
        </p>
        <h1 style="color:#2563eb;letter-spacing:10px;font-size:34px;margin:10px 0 0;">
          ${otp}
        </h1>
      </div>
      <p style="color:#475569;font-size:14px;">
        This OTP expires in <strong>5 minutes</strong> and can only be used once. Do not share this code with anyone.
      </p>
      <hr style="border:none;border-top:1px solid #e2e8f0;margin:22px 0;">
      <p style="font-size:12px;color:#94a3b8;text-align:center;margin:0;">
        Career Guidance and Information Portal<br>
        Guiding Students Towards Better Futures.
      </p>
    </div>
  </div>
`;

export const sendOTPEmail = async (email, otp, purpose) => {
  const subject =
    purpose === "registration"
      ? "Verify Your Account – Career Guidance and Information Portal"
      : "Your Login Verification Code – Career Guidance and Information Portal";

  const heading =
    purpose === "registration"
      ? "Welcome to Your Career Journey!"
      : "Login Verification Required";

  const message =
    purpose === "registration"
      ? "Thank you for joining Career Guidance and Information Portal. Enter this 6-digit verification code to activate your account."
      : "A login attempt was made on your account. Enter the verification code below to securely access your account.";

  // Never print plaintext OTP codes to stdout in production
  if (process.env.NODE_ENV !== "production") {
    console.log("\n======================================================");
    console.log(`📧 [OTP DISPATCH] ${purpose ? purpose.toUpperCase() : "AUTH"}`);
    console.log(`To: ${email}`);
    console.log(`6-Digit OTP Code: ${otp}`);
    console.log("Expires in 5 minutes | App: Career Guidance and Information Portal");
    console.log("======================================================\n");
  }

  const html = buildOtpHtml(heading, message, otp);

  let lastSmtpError = "";

  // 1. Prefer Nodemailer SMTP when SMTP credentials are configured
  const transporter = getSmtpTransporter();
  if (transporter) {
    try {
      const emailFromIsSandbox = /onboarding@resend\.dev/i.test(process.env.EMAIL_FROM || "");
      const fromAddress =
        process.env.SMTP_FROM ||
        (!emailFromIsSandbox && process.env.EMAIL_FROM) ||
        `"Career Guidance and Information Portal" <${process.env.SMTP_USER}>`;
      const info = await transporter.sendMail({
        from: fromAddress,
        to: email,
        subject,
        html
      });
      console.log(`✔ Email delivered via Nodemailer SMTP (ID: ${info.messageId})`);
      return { sent: true, provider: "smtp", id: info.messageId };
    } catch (smtpErr) {
      lastSmtpError = smtpErr.message || "SMTP delivery failed";
      console.warn("Nodemailer SMTP warning:", lastSmtpError);
    }
  }

  // 2. Fallback / Primary Resend API delivery
  try {
    const resend = getResendClient();
    if (!resend) {
      const configMsg = lastSmtpError
        ? `SMTP failed (${lastSmtpError}) and RESEND_API_KEY is not set.`
        : "Neither SMTP nor RESEND_API_KEY is configured in backend environment variables.";
      console.warn("ℹ " + configMsg);
      return { sent: false, provider: "console", error: configMsg };
    }

    const fromHeader =
      process.env.EMAIL_FROM ||
      "Career Guidance and Information Portal <onboarding@resend.dev>";

    const payload = { from: fromHeader, to: [email], subject, html };

    let { data, error } = await resend.emails.send(payload);
    if (error && /unable to fetch|network|timeout/i.test(error.message || "")) {
      await new Promise((r) => setTimeout(r, 500));
      const retry = await resend.emails.send(payload);
      data = retry.data;
      error = retry.error;
    }

    if (error) {
      const combinedError = lastSmtpError
        ? `${error.message} (SMTP error: ${lastSmtpError})`
        : error.message;
      console.warn("Resend API warning:", combinedError);
      return { sent: false, provider: "console", error: combinedError };
    }

    console.log(`✔ Email delivered successfully via Resend API (ID: ${data?.id})`);
    return { sent: true, provider: "resend", id: data?.id };
  } catch (error) {
    console.error("OTP Email Error:", error.message);
    return { sent: false, provider: "console", error: error.message };
  }
};

// Aliases for compatibility
export const sendOtpEmail = ({ to, otp, purpose }) => sendOTPEmail(to, otp, purpose);

export const hashOtp = (otp, email) => {
  const secret = process.env.JWT_SECRET || "career_guide_super_secret_jwt_key_2026";
  return crypto
    .createHash("sha256")
    .update(`${otp.trim()}:${email.toLowerCase().trim()}:${secret}`)
    .digest("hex");
};

export const generate6DigitOtp = () => {
  return crypto.randomInt(100000, 1000000).toString();
};
