import { Resend } from "resend";

const getResendClient = () => {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  return new Resend(apiKey);
};

export const sendOTPEmail = async (email, otp, purpose) => {
  const subject =
    purpose === "registration"
      ? "Verify Your Account – Career Guidance Portal"
      : "Your Login Verification Code – Career Guidance Portal";

  const heading =
    purpose === "registration"
      ? "Welcome to Your Career Journey!"
      : "Login Verification Required";

  const message =
    purpose === "registration"
      ? "Thank you for joining Career Guidance and Information Portal. Verify your email address to activate your account."
      : "A login attempt was made on your account. Enter the verification code below to securely access your account.";

  // Always log OTP in terminal for immediate testing & debugging
  console.log("\n======================================================");
  console.log(`📧 [OTP DISPATCH] ${purpose ? purpose.toUpperCase() : 'AUTH'}`);
  console.log(`To: ${email}`);
  console.log(`6-Digit OTP Code: ${otp}`);
  console.log("Expires in 5 minutes | App: Career Guidance and Information Portal");
  console.log("======================================================\n");

  try {
    const resend = getResendClient();
    if (!resend) {
      console.warn("ℹ Resend API key not configured in environment. Logged OTP in console.");
      return { sent: false, note: "Resend API key missing" };
    }
    const payload = {
      from: "Career Guidance <onboarding@resend.dev>",
      to: [email],
      subject,
      html: `
        <div style="background:#f4f6fb;padding:35px 15px;
                    font-family:Arial,sans-serif;">
          <div style="max-width:500px;margin:auto;background:#ffffff;
                      padding:35px;border-radius:14px;">

            <h2 style="color:#2563eb;text-align:center;">
              Career Guidance
            </h2>

            <h2 style="color:#172554;text-align:center;">
              ${heading}
            </h2>

            <p style="color:#555;font-size:15px;line-height:1.6;">
              ${message}
            </p>

            <div style="background:#eff6ff;padding:22px;
                        text-align:center;border-radius:10px;
                        margin:25px 0;">
              <p style="color:#64748b;font-size:13px;">
                YOUR VERIFICATION CODE
              </p>

              <h1 style="color:#2563eb;letter-spacing:10px;
                         font-size:34px;margin:10px 0;">
                ${otp}
              </h1>
            </div>

            <p style="color:#555;font-size:14px;">
              This OTP expires in <strong>5 minutes</strong>.
              Do not share this code with anyone.
            </p>

            <hr style="border:none;border-top:1px solid #eee;">

            <p style="font-size:12px;color:#999;text-align:center;">
              Career Guidance and Information Portal<br>
              Guiding Students Towards Better Futures.
            </p>
          </div>
        </div>
      `
    };

    let { data, error } = await resend.emails.send(payload);
    if (error && /unable to fetch|network|timeout/i.test(error.message || "")) {
      await new Promise((r) => setTimeout(r, 500));
      const retry = await resend.emails.send(payload);
      data = retry.data;
      error = retry.error;
    }

    if (error) {
      console.warn("Resend API warning (recipient restriction on testing domain):", error.message);
      // Keep email delivery errors separate from authentication success
      return { sent: false, error: error.message };
    }

    console.log(`✔ Email delivered successfully via Resend API (ID: ${data?.id})`);
    return data;
  } catch (error) {
    console.error("OTP Email Error:", error.message);
    // Keep email delivery errors separate from authentication success
    return { sent: false, error: error.message };
  }
};

// Aliases for compatibility
export const sendOtpEmail = ({ to, otp, purpose }) => sendOTPEmail(to, otp, purpose);

import crypto from "crypto";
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
