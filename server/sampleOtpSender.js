import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { generatePhoneSampleOtp, sendOTPEmail } from "./services/emailService.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, ".env") });

const [, , recipientEmail, mobileNumber, purposeArg = "registration"] = process.argv;

if (!recipientEmail || !mobileNumber) {
  console.error("Usage: node server/sampleOtpSender.js <email> <mobileNumber> [registration|login]");
  process.exit(1);
}

const otp = generatePhoneSampleOtp(mobileNumber);
const purpose = purposeArg === "login" ? "login" : "registration";

console.log(`Generated sample 6-digit OTP from last 6 digits of phone (${otp}) for ${recipientEmail}`);
const result = await sendOTPEmail(recipientEmail.trim(), otp, purpose);

if (!result.sent) {
  console.error("Sample OTP email failed to send. Check BREVO_API_KEY and BREVO_SENDER_EMAIL in server/.env.");
  process.exit(1);
}

console.log("Sample OTP email sent successfully via Brevo:", result.id || "ok");
