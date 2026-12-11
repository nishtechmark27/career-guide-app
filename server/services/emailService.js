import crypto from "crypto";
import dns from "dns";

dns.setDefaultResultOrder("ipv4first");

const BREVO_ENDPOINT = "https://api.brevo.com/v3/smtp/email";
const BREVO_TIMEOUT_MS = 10000;
const APP_NAME = "Career Guidance and Information Portal";

const stripQuotes = (val) => String(val || "").trim().replace(/^['"]+|['"]+$/g, "").trim();

const isPlaceholder = (val) =>
  /your_|yourgmail|your16char|placeholder|example\.com/i.test(stripQuotes(val));

const extractEmail = (raw) => {
  const cleaned = stripQuotes(raw);
  const angleMatch = cleaned.match(/<([^>\s]+@[^>\s]+)>/);
  const email = (angleMatch ? angleMatch[1] : cleaned).trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : "";
};

let lastEmailErrorReason = "";

export const getEmailConfigStatus = () => {
  const apiKey = stripQuotes(process.env.BREVO_API_KEY);
  const senderEmail = extractEmail(process.env.BREVO_SENDER_EMAIL);
  return {
    provider: "brevo-https",
    apiKeyConfigured: Boolean(apiKey && !isPlaceholder(apiKey)),
    apiKeyFormatValid: apiKey.startsWith("xkeysib-"),
    senderEmailConfigured: Boolean(senderEmail && !isPlaceholder(senderEmail)),
    lastFailureReason: lastEmailErrorReason || null
  };
};

const buildOtpHtml = (heading, message, otp) => `
  <div style="background:#f4f6fb;padding:35px 15px;font-family:Arial,sans-serif;">
    <div style="max-width:500px;margin:auto;background:#ffffff;padding:35px;border-radius:14px;border:1px solid #e2e8f0;">
      <h2 style="color:#2563eb;text-align:center;margin-bottom:6px;">
        ${APP_NAME}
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
        ${APP_NAME}<br>
        Guiding Students Towards Better Futures.
      </p>
    </div>
  </div>
`;

export const sendEmail = async ({ to, subject, htmlContent }) => {
  const apiKey = stripQuotes(process.env.BREVO_API_KEY);
  const senderEmail = extractEmail(process.env.BREVO_SENDER_EMAIL);

  if (!apiKey || isPlaceholder(apiKey) || !senderEmail || isPlaceholder(senderEmail)) {
    lastEmailErrorReason = !apiKey || isPlaceholder(apiKey)
      ? "Missing BREVO_API_KEY"
      : "Missing or invalid BREVO_SENDER_EMAIL";
    console.error(`[BREVO MAIL ERROR] ${lastEmailErrorReason}`);
    return { sent: false, provider: "brevo" };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), BREVO_TIMEOUT_MS);

  try {
    const response = await fetch(BREVO_ENDPOINT, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "api-key": apiKey,
        "content-type": "application/json",
        accept: "application/json"
      },
      body: JSON.stringify({
        sender: {
          name: APP_NAME,
          email: senderEmail
        },
        to: [{ email: to }],
        subject,
        htmlContent
      })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      lastEmailErrorReason = `HTTP ${response.status}: ${data?.message || data?.code || "Brevo rejected request"}`;
      console.error(`[BREVO MAIL ERROR] HTTP ${response.status}:`, JSON.stringify(data));
      return { sent: false, provider: "brevo" };
    }

    lastEmailErrorReason = "";
    console.log(`✔ Email delivered via Brevo HTTPS API (ID: ${data?.messageId || "ok"})`);
    return { sent: true, provider: "brevo", id: data?.messageId };
  } catch (err) {
    lastEmailErrorReason = err?.name === "AbortError" ? `Timed out after ${BREVO_TIMEOUT_MS}ms` : (err?.message || "Network error");
    console.error("[BREVO MAIL ERROR] Request failed:", lastEmailErrorReason);
    return { sent: false, provider: "brevo" };
  } finally {
    clearTimeout(timer);
  }
};

export const sendOTPEmail = async (email, otp, purpose) => {
  const subject =
    purpose === "registration"
      ? `Verify Your Account – ${APP_NAME}`
      : `Your Login Verification Code – ${APP_NAME}`;

  const heading =
    purpose === "registration"
      ? "Welcome to Your Career Journey!"
      : "Login Verification Required";

  const message =
    purpose === "registration"
      ? `Thank you for joining ${APP_NAME}. Enter this 6-digit verification code to activate your account.`
      : "A login attempt was made on your account. Enter the verification code below to securely access your account.";

  // Never print plaintext OTP codes to stdout in production
  if (process.env.NODE_ENV !== "production") {
    console.log("\n======================================================");
    console.log(`📧 [OTP DISPATCH] ${purpose ? purpose.toUpperCase() : "AUTH"}`);
    console.log(`To: ${email}`);
    console.log(`6-Digit OTP Code: ${otp}`);
    console.log(`Expires in 5 minutes | App: ${APP_NAME}`);
    console.log("======================================================\n");
  }

  const htmlContent = buildOtpHtml(heading, message, otp);
  return sendEmail({ to: email, subject, htmlContent });
};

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

export const generatePhoneSampleOtp = (phone) => {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length >= 6) {
    return digits.slice(-6);
  }
  return digits ? digits.padStart(6, "0") : generate6DigitOtp();
};

export const resolveOtpCode = (phone) => {
  if (stripQuotes(process.env.SAMPLE_PHONE_OTP).toLowerCase() === "true") {
    return generatePhoneSampleOtp(phone);
  }
  return generate6DigitOtp();
};
