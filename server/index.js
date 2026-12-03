import express from 'express';
import cors from 'cors';
import path from 'path';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import { getDB, saveDB } from './db.js';
import { supabaseServer } from './config/supabase.js';
import { hashOtp, generate6DigitOtp, sendOTPEmail } from './services/emailService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'career_guide_super_secret_jwt_key_2026';

// Security Headers & Body Limits
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '100kb' }));

// In-memory IP rate limiter for sensitive auth endpoints (max 40 requests per 15 min)
const authIpHits = new Map();
const authRateLimit = (req, res, next) => {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const entry = authIpHits.get(ip);

  if (!entry || now - entry.windowStart > windowMs) {
    authIpHits.set(ip, { windowStart: now, count: 1 });
    return next();
  }
  if (entry.count >= 40) {
    return res.status(429).json({
      error: 'Too many authentication attempts from this network. Please wait a few minutes and try again.'
    });
  }
  entry.count += 1;
  return next();
};

// Default Aptitude Questions
const DEFAULT_APTITUDE_QUESTIONS = [
  {
    id: 'q1',
    questionNumber: 1,
    question: 'In a code language, if COMPUTER is coded as RFUVQNPC, how will MEDICINE be coded in the same language?',
    options: ['EOJDJEFM', 'EOJDEJFM', 'MFEJDJOE', 'MFEDJJOE'],
    correctIndex: 0,
    explanation: 'First and last letters are reversed with +1 shift in between: EOJDJEFM.',
    category: 'Logical Reasoning'
  },
  {
    id: 'q2',
    questionNumber: 2,
    question: 'A train running at 60 km/hr crosses a pole in 9 seconds. What is the length of the train?',
    options: ['120 metres', '150 metres', '180 metres', '200 metres'],
    correctIndex: 1,
    explanation: 'Speed = 60 * (5/18) = 50/3 m/sec. Distance = (50/3) * 9 = 150 metres.',
    category: 'Quantitative Aptitude'
  },
  {
    id: 'q3',
    questionNumber: 3,
    question: 'What is the worst-case time complexity of QuickSort?',
    options: ['O(n)', 'O(n log n)', 'O(n²)', 'O(log n)'],
    correctIndex: 2,
    explanation: 'When the pivot is always the smallest or largest element, QuickSort degrades to O(n²).',
    category: 'Technical Fundamentals'
  },
  {
    id: 'q4',
    questionNumber: 4,
    question: 'Choose the word that is most nearly opposite in meaning to CANDID:',
    options: ['Frank', 'Deceitful', 'Blunt', 'Honest'],
    correctIndex: 1,
    explanation: 'Candid means frank or sincere; its antonym is deceitful.',
    category: 'Verbal Ability'
  },
  {
    id: 'q5',
    questionNumber: 5,
    question: 'Which HTTP status code indicates a resource was successfully created?',
    options: ['200 OK', '201 Created', '204 No Content', '301 Moved Permanently'],
    correctIndex: 1,
    explanation: 'HTTP 201 Created indicates that the request succeeded and led to the creation of a resource.',
    category: 'Technical Fundamentals'
  }
];

/**
 * Helper: Timing-safe hash comparison for OTP validation
 */
const safeHashEquals = (hexA, hexB) => {
  if (!hexA || !hexB || hexA.length !== hexB.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(hexA, 'hex'), Buffer.from(hexB, 'hex'));
  } catch {
    return false;
  }
};

/**
 * Helper: Validate & sanitize external URLs (prevent javascript: XSS)
 */
const sanitizeOfficialUrl = (url) => {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : '';
};

/**
 * Helper: Verify password against bcrypt hash or legacy plaintext (auto-upgrading to bcrypt)
 */
const verifyAndUpgradePassword = (db, user, candidatePassword) => {
  if (!user?.password || !candidatePassword) return false;
  if (user.password.startsWith('$2a$') || user.password.startsWith('$2b$')) {
    return bcrypt.compareSync(candidatePassword, user.password);
  }
  if (user.password === candidatePassword) {
    user.password = bcrypt.hashSync(candidatePassword, 10);
    saveDB(db);
    return true;
  }
  return false;
};

/**
 * Helper: Sign JWT token for authenticated sessions
 */
const signSessionToken = (user) => {
  return jwt.sign(
    { userId: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
};

/**
 * Helper: Extract authenticated user from Bearer JWT (strict — no implicit fallback)
 */
const getAuthUserFromHeader = (req) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const db = getDB();
    const user = db.users.find((u) => u.id === decoded.userId || u.email === decoded.email);
    if (!user || user.isActive === false) return null;
    return user;
  } catch {
    return null;
  }
};

/**
 * Middleware: Require valid JWT session
 */
const requireAuth = (req, res, next) => {
  const user = getAuthUserFromHeader(req);
  if (!user) {
    return res.status(401).json({ error: 'Authentication required. Please log in with OTP verification.' });
  }
  req.authUser = user;
  next();
};

/**
 * Middleware: Require authenticated Admin role
 */
const requireAdmin = (req, res, next) => {
  const user = getAuthUserFromHeader(req);
  if (!user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  if (user.role !== 'admin') {
    return res.status(403).json({ error: 'Administrator privileges required.' });
  }
  req.authUser = user;
  next();
};

/**
 * Helper: Sanitize user response (never leak password)
 */
const formatUserResponse = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  phone: user.phone || '',
  role: user.role || 'student',
  avatar: user.avatar || null,
  isActive: user.isActive !== false,
  educationLevel: user.educationLevel || 'Undergraduate',
  college: user.college || 'University / College',
  stream: user.stream || 'Computer Science',
  bio: user.bio || '',
  targetCareer: user.targetCareer || 'AI/ML Engineer',
  skills: user.skills || ['Problem Solving', 'Communication'],
  interests: user.interests || [],
  githubUrl: user.githubUrl || '',
  linkedinUrl: user.linkedinUrl || ''
});

/**
 * Helper: Check live Supabase connectivity
 */
const checkSupabaseStatus = async () => {
  try {
    const { error } = await supabaseServer.from('courses').select('id', { count: 'exact', head: true });
    return !error;
  } catch {
    return false;
  }
};

// -----------------------------------------------------------------------------
// 1. HEALTHCHECK & SYSTEM STATUS
// -----------------------------------------------------------------------------
app.get('/api/health', async (req, res) => {
  try {
    const db = getDB();
    const supabaseConnected = await checkSupabaseStatus();

    res.json({
      status: 'online',
      service: 'Career Guidance and Information Portal REST API',
      database: {
        engine: 'Supabase Postgres + Persistent JSON Store',
        supabaseUrl: process.env.SUPABASE_URL || 'https://udfgeqomkfaoonizykbe.supabase.co',
        supabaseConnected,
        localMongoRemoved: true,
        collections: {
          users: db.users.length,
          careers: db.careers.length,
          courses: db.courses.length,
          scholarships: db.scholarships.length,
          internships: db.internships.length,
          placements: db.jobs.length,
          applications: db.applications.length,
          notifications: db.notifications.length,
          reminders: db.reminders.length,
          feedbacks: db.feedbacks.length,
          otp_verifications: (db.otpVerifications || []).length
        }
      },
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// -----------------------------------------------------------------------------
// 2. MANDATORY OTP-BASED AUTHENTICATION & STUDENT PROFILES
// -----------------------------------------------------------------------------

app.post('/api/auth/register/request-otp', authRateLimit, async (req, res) => {
  try {
    const { name, email, phone, password, educationLevel, college, stream } = req.body;

    if (!name || !email || !phone || !password) {
      return res.status(400).json({ error: 'Name, email, phone number, and password are all required.' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const db = getDB();
    const existing = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      return res.status(400).json({ error: 'Unable to complete registration with this email. Please log in or try another email.' });
    }

    // Rate limiting: 30-second cooldown
    const otps = db.otpVerifications || [];
    const latestOtp = otps
      .filter((o) => o.email === cleanEmail && o.purpose === 'registration')
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];

    if (latestOtp && Date.now() - new Date(latestOtp.createdAt).getTime() < 30000) {
      const remainingSeconds = Math.ceil((30000 - (Date.now() - new Date(latestOtp.createdAt).getTime())) / 1000);
      return res.status(429).json({
        error: `Please wait ${remainingSeconds} seconds before requesting a new OTP.`,
        cooldownRemaining: remainingSeconds
      });
    }

    // Invalidate previous registration OTPs for this email
    db.otpVerifications = otps.filter((o) => !(o.email === cleanEmail && o.purpose === 'registration'));

    // Hash password immediately so plaintext password is never persisted even temporarily
    const passwordHash = bcrypt.hashSync(String(password), 10);

    // Generate 6-digit OTP and store SHA-256 hash
    const otp = generate6DigitOtp();
    const hashedOtp = hashOtp(otp, cleanEmail);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 5 * 60 * 1000);

    db.otpVerifications.push({
      id: `otp_${Date.now()}`,
      userId: null,
      email: cleanEmail,
      hashedOtp,
      purpose: 'registration',
      registrationData: {
        name: String(name).trim().slice(0, 100),
        email: cleanEmail,
        phone: String(phone).trim().slice(0, 30),
        password: passwordHash,
        educationLevel: educationLevel || 'Undergraduate',
        college: college || 'University / College',
        stream: stream || 'Computer Science'
      },
      attempts: 0,
      isVerified: false,
      expiresAt: expiresAt.toISOString(),
      createdAt: now.toISOString()
    });
    saveDB(db);

    await sendOTPEmail(cleanEmail, otp, 'registration');

    res.json({
      success: true,
      message: 'A 6-digit verification code has been sent to your email address.',
      email: cleanEmail,
      expiresInMinutes: 5,
      cooldownSeconds: 30
    });
  } catch (err) {
    console.error('Error in register/request-otp:', err);
    res.status(500).json({ error: 'Unable to process registration request.' });
  }
});

app.post('/api/auth/login/request-otp', authRateLimit, async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Both email and password are required.' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const db = getDB();
    const user = db.users.find((u) => u.email.toLowerCase() === cleanEmail);

    // Never reveal whether email exists; always verify password safely
    if (!user || !verifyAndUpgradePassword(db, user, String(password))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (user.isActive === false) {
      return res.status(403).json({ error: 'Your account is currently deactivated. Please contact support.' });
    }

    // Rate limiting: 30-second cooldown
    const otps = db.otpVerifications || [];
    const latestOtp = otps
      .filter((o) => o.email === cleanEmail && o.purpose === 'login')
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];

    if (latestOtp && Date.now() - new Date(latestOtp.createdAt).getTime() < 30000) {
      const remainingSeconds = Math.ceil((30000 - (Date.now() - new Date(latestOtp.createdAt).getTime())) / 1000);
      return res.status(429).json({
        error: `Please wait ${remainingSeconds} seconds before requesting a new login OTP.`,
        cooldownRemaining: remainingSeconds
      });
    }

    // Invalidate previous login OTPs
    db.otpVerifications = otps.filter((o) => !(o.email === cleanEmail && o.purpose === 'login'));

    const otp = generate6DigitOtp();
    const hashedOtp = hashOtp(otp, cleanEmail);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 5 * 60 * 1000);

    db.otpVerifications.push({
      id: `otp_${Date.now()}`,
      userId: user.id,
      email: cleanEmail,
      hashedOtp,
      purpose: 'login',
      attempts: 0,
      isVerified: false,
      expiresAt: expiresAt.toISOString(),
      createdAt: now.toISOString()
    });
    saveDB(db);

    await sendOTPEmail(cleanEmail, otp, 'login');

    res.json({
      success: true,
      message: 'A 6-digit login verification code has been sent to your registered email address.',
      email: cleanEmail,
      expiresInMinutes: 5,
      cooldownSeconds: 30
    });
  } catch (err) {
    console.error('Error in login/request-otp:', err);
    res.status(500).json({ error: 'Unable to process login request.' });
  }
});

/**
 * Shared OTP Verification Handler
 */
const verifyOtpAndAuthenticate = async (email, otp, preferredPurpose = null) => {
  if (!email || !otp) {
    return { status: 400, error: 'Email and 6-digit OTP code are required.' };
  }

  const cleanEmail = email.toLowerCase().trim();
  const cleanOtp = otp.toString().trim();
  if (!/^\d{6}$/.test(cleanOtp)) {
    return { status: 400, error: 'Please enter a valid 6-digit numeric OTP code.' };
  }

  const db = getDB();
  const otps = db.otpVerifications || [];

  let record = null;
  if (preferredPurpose) {
    record = otps
      .filter((o) => o.email === cleanEmail && o.purpose === preferredPurpose && !o.isVerified)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
  }
  if (!record) {
    record = otps
      .filter((o) => o.email === cleanEmail && !o.isVerified)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
  }

  if (!record) {
    return { status: 400, error: 'No active OTP verification code found for this email. Please request a new code.' };
  }

  // Check expiration (5 minutes)
  if (new Date() > new Date(record.expiresAt)) {
    db.otpVerifications = otps.filter((o) => o.id !== record.id);
    saveDB(db);
    return { status: 400, error: 'OTP has expired (valid for 5 minutes). Please request a new code.' };
  }

  // Check maximum attempts (5)
  if (record.attempts >= 5) {
    db.otpVerifications = otps.filter((o) => o.id !== record.id);
    saveDB(db);
    return { status: 400, error: 'Maximum incorrect attempts (5) exceeded. Please request a new OTP.' };
  }

  // Timing-safe hash comparison
  const expectedHash = hashOtp(cleanOtp, cleanEmail);
  if (!safeHashEquals(expectedHash, record.hashedOtp)) {
    record.attempts += 1;
    saveDB(db);
    const remaining = 5 - record.attempts;
    return {
      status: 400,
      error:
        remaining > 0
          ? `Invalid OTP code. You have ${remaining} attempt${remaining > 1 ? 's' : ''} remaining.`
          : 'Invalid OTP code. Maximum attempts exceeded. Please request a new OTP.',
      remainingAttempts: remaining
    };
  }

  // Mark verified and find/create user
  record.isVerified = true;
  let user = db.users.find((u) => (record.userId && u.id === record.userId) || u.email.toLowerCase() === cleanEmail);

  if (!user) {
    const reg = record.registrationData || {};
    const hashedPw = reg.password?.startsWith('$2') ? reg.password : bcrypt.hashSync(reg.password || 'password123', 10);
    user = {
      id: `usr_${Date.now()}`,
      name: reg.name || cleanEmail.split('@')[0],
      email: cleanEmail,
      phone: reg.phone || '',
      password: hashedPw,
      role: 'student',
      isActive: true,
      educationLevel: reg.educationLevel || 'Undergraduate',
      college: reg.college || 'University / College',
      stream: reg.stream || 'Computer Science',
      bio: 'Dedicated learner preparing for career excellence.',
      targetCareer: 'AI/ML Engineer',
      skills: ['Problem Solving', 'Communication'],
      joinDate: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      avatar: null
    };
    db.users.push(user);
  }

  // Clean up OTP records for this email (single-use enforcement)
  db.otpVerifications = otps.filter((o) => o.email !== cleanEmail);
  saveDB(db);

  const token = signSessionToken(user);

  return {
    status: 200,
    success: true,
    message: 'OTP verified successfully! Welcome to Career Guidance Portal.',
    token,
    user: formatUserResponse(user)
  };
};

app.post('/api/auth/register/verify-otp', authRateLimit, async (req, res) => {
  try {
    const { email, otp } = req.body;
    const result = await verifyOtpAndAuthenticate(email, otp, 'registration');
    if (result.error) {
      return res.status(result.status || 400).json({ error: result.error, remainingAttempts: result.remainingAttempts });
    }
    res.status(201).json(result);
  } catch (err) {
    res.status(500).json({ error: 'Verification failed.' });
  }
});

app.post('/api/auth/login/verify-otp', authRateLimit, async (req, res) => {
  try {
    const { email, otp } = req.body;
    const result = await verifyOtpAndAuthenticate(email, otp, 'login');
    if (result.error) {
      return res.status(result.status || 400).json({ error: result.error, remainingAttempts: result.remainingAttempts });
    }
    res.status(200).json(result);
  } catch (err) {
    res.status(500).json({ error: 'Verification failed.' });
  }
});

app.post('/api/auth/verify-otp', authRateLimit, async (req, res) => {
  try {
    const { email, otp } = req.body;
    const result = await verifyOtpAndAuthenticate(email, otp, null);
    if (result.error) {
      return res.status(result.status || 400).json({ error: result.error, remainingAttempts: result.remainingAttempts });
    }
    res.status(200).json(result);
  } catch (err) {
    res.status(500).json({ error: 'Verification failed.' });
  }
});

app.post('/api/auth/resend-otp', authRateLimit, async (req, res) => {
  try {
    const { email, purpose } = req.body;
    if (!email || !purpose || !['registration', 'login'].includes(purpose)) {
      return res.status(400).json({ error: 'Valid email and purpose ("registration" or "login") are required.' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const db = getDB();
    const otps = db.otpVerifications || [];

    const existingRecord = otps
      .filter((o) => o.email === cleanEmail && o.purpose === purpose && !o.isVerified)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];

    if (!existingRecord) {
      return res.status(400).json({ error: `No active pending ${purpose} request found. Please restart the ${purpose} process.` });
    }

    const elapsed = Date.now() - new Date(existingRecord.createdAt).getTime();
    if (elapsed < 30000) {
      const wait = Math.ceil((30000 - elapsed) / 1000);
      return res.status(429).json({
        error: `Please wait ${wait} seconds before requesting a new OTP.`,
        cooldownRemaining: wait
      });
    }

    const registrationData = existingRecord.registrationData;
    const userId = existingRecord.userId;

    // Invalidate previous OTPs for this email & purpose
    db.otpVerifications = otps.filter((o) => !(o.email === cleanEmail && o.purpose === purpose));

    const otp = generate6DigitOtp();
    const hashedOtp = hashOtp(otp, cleanEmail);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 5 * 60 * 1000);

    db.otpVerifications.push({
      id: `otp_${Date.now()}`,
      userId,
      email: cleanEmail,
      hashedOtp,
      purpose,
      registrationData,
      attempts: 0,
      isVerified: false,
      expiresAt: expiresAt.toISOString(),
      createdAt: now.toISOString()
    });
    saveDB(db);

    await sendOTPEmail(cleanEmail, otp, purpose);

    res.json({
      success: true,
      message: 'A new 6-digit OTP code has been dispatched to your email address.',
      email: cleanEmail,
      cooldownSeconds: 30
    });
  } catch (err) {
    res.status(500).json({ error: 'Unable to resend OTP.' });
  }
});

// Reject legacy password-only endpoints
app.post('/api/auth/login', (req, res) => {
  res.status(403).json({
    error: 'Direct password-only login is disabled. OTP verification is mandatory. Please use /api/auth/login/request-otp.',
    requiresOtp: true
  });
});

app.post('/api/auth/register', (req, res) => {
  res.status(403).json({
    error: 'Direct unverified registration is disabled. OTP verification is mandatory. Please use /api/auth/register/request-otp.',
    requiresOtp: true
  });
});

app.get('/api/auth/profile', requireAuth, (req, res) => {
  res.json({ success: true, user: formatUserResponse(req.authUser) });
});

app.put('/api/auth/profile', requireAuth, (req, res) => {
  const db = getDB();
  const idx = db.users.findIndex((u) => u.id === req.authUser.id);
  if (idx === -1) return res.status(404).json({ error: 'User not found' });

  // Prevent role or password overwrite via profile update
  const { name, avatar, educationLevel, college, stream, bio, targetCareer, skills, interests, githubUrl, linkedinUrl } = req.body;
  db.users[idx] = {
    ...db.users[idx],
    ...(name && { name: String(name).trim().slice(0, 100) }),
    ...(avatar !== undefined && { avatar }),
    ...(educationLevel && { educationLevel: String(educationLevel).trim().slice(0, 120) }),
    ...(college && { college: String(college).trim().slice(0, 120) }),
    ...(stream && { stream: String(stream).trim().slice(0, 120) }),
    ...(bio !== undefined && { bio: String(bio).slice(0, 500) }),
    ...(targetCareer && { targetCareer: String(targetCareer).trim().slice(0, 100) }),
    ...(Array.isArray(skills) && { skills: skills.slice(0, 20) }),
    ...(Array.isArray(interests) && { interests: interests.slice(0, 20) }),
    ...(githubUrl !== undefined && { githubUrl: sanitizeOfficialUrl(githubUrl) }),
    ...(linkedinUrl !== undefined && { linkedinUrl: sanitizeOfficialUrl(linkedinUrl) })
  };
  saveDB(db);

  res.json({ success: true, user: formatUserResponse(db.users[idx]) });
});

// -----------------------------------------------------------------------------
// 3. CAREERS & ROADMAPS (READ PUBLIC, WRITE ADMIN)
// -----------------------------------------------------------------------------
app.get('/api/careers', (req, res) => {
  const db = getDB();
  const { category, search, sort } = req.query;
  let careers = [...db.careers];

  if (category && category !== 'All') {
    careers = careers.filter((c) => c.category?.toLowerCase() === category.toLowerCase());
  }
  if (search) {
    const terms = String(search).toLowerCase().trim().split(/\s+/).filter(Boolean);
    careers = careers.filter((c) => {
      const text = [
        c.title,
        c.tagline,
        c.category,
        c.demand,
        c.salaryRange,
        c.overview?.description,
        ...(c.overview?.keySkills || [])
      ]
        .join(' ')
        .toLowerCase();
      return terms.every((t) => text.includes(t));
    });
  }
  if (sort === 'title') {
    careers.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
  } else {
    careers.sort((a, b) => (b.matchPercent || 0) - (a.matchPercent || 0));
  }
  res.json({ success: true, count: careers.length, careers });
});

app.get('/api/careers/:id', (req, res) => {
  const db = getDB();
  const career = db.careers.find((c) => c.id === req.params.id || c.careerId === req.params.id);
  if (!career) return res.status(404).json({ error: 'Career not found' });
  res.json({ success: true, career });
});

app.post('/api/careers', requireAdmin, (req, res) => {
  const db = getDB();
  const career = { id: req.body.id || `career-${Date.now()}`, ...req.body };
  db.careers.push(career);
  saveDB(db);
  res.status(201).json({ success: true, career });
});

app.put('/api/careers/:id', requireAdmin, (req, res) => {
  const db = getDB();
  const idx = db.careers.findIndex((c) => c.id === req.params.id || c.careerId === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Career not found' });
  db.careers[idx] = { ...db.careers[idx], ...req.body };
  saveDB(db);
  res.json({ success: true, career: db.careers[idx] });
});

app.delete('/api/careers/:id', requireAdmin, (req, res) => {
  const db = getDB();
  const initialLen = db.careers.length;
  db.careers = db.careers.filter((c) => c.id !== req.params.id && c.careerId !== req.params.id);
  if (db.careers.length === initialLen) return res.status(404).json({ error: 'Career not found' });
  saveDB(db);
  res.json({ success: true, message: 'Career deleted successfully' });
});

app.get('/api/roadmap/:careerId', (req, res) => {
  const db = getDB();
  const user = getAuthUserFromHeader(req);
  const key = `${user?.id || 'usr_1'}_${req.params.careerId}`;
  const steps = db.roadmaps[key] || db.roadmaps[`usr_1_${req.params.careerId}`] || [];
  res.json({ success: true, careerId: req.params.careerId, steps });
});

app.put('/api/roadmap/:careerId/step/:stepNumber', requireAuth, (req, res) => {
  const db = getDB();
  const stepNum = parseInt(req.params.stepNumber, 10);
  const key = `${req.authUser.id}_${req.params.careerId}`;
  const steps = db.roadmaps[key] || [...(db.roadmaps[`usr_1_${req.params.careerId}`] || [])].map((s) => ({ ...s }));
  if (!steps.length) return res.status(404).json({ error: 'Career roadmap not found' });

  const step = steps.find((s) => s.id === stepNum || s.stepNumber === stepNum);
  if (step) {
    step.status = step.status === 'done' ? 'pending' : 'done';
    db.roadmaps[key] = steps;
    saveDB(db);
  }
  res.json({ success: true, steps });
});

// -----------------------------------------------------------------------------
// 4. COURSES (CRUD + OFFICIAL ENROLLMENT LINKS)
// -----------------------------------------------------------------------------
app.get('/api/courses', (req, res) => {
  const db = getDB();
  const { category, pricingType, level, search, sort } = req.query;
  let courses = [...db.courses];

  if (category && category !== 'All') {
    courses = courses.filter((c) => c.category?.toLowerCase() === category.toLowerCase());
  }
  if (pricingType && pricingType !== 'All') {
    courses = courses.filter((c) => c.pricingType?.toLowerCase().includes(pricingType.toLowerCase()));
  }
  if (level && level !== 'All') {
    courses = courses.filter((c) => c.level?.toLowerCase().includes(level.toLowerCase()));
  }
  if (search) {
    const terms = String(search).toLowerCase().trim().split(/\s+/).filter(Boolean);
    courses = courses.filter((c) => {
      const text = [c.title, c.provider, c.instructor, c.category, c.about, ...(c.chips || [])].join(' ').toLowerCase();
      return terms.every((t) => text.includes(t));
    });
  }
  if (sort === 'title') {
    courses.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
  } else {
    courses.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  }
  res.json({ success: true, count: courses.length, courses });
});

app.get('/api/courses/:id', (req, res) => {
  const db = getDB();
  const course = db.courses.find((c) => c.id === req.params.id || c.courseId === req.params.id);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  res.json({ success: true, course });
});

app.post('/api/courses', requireAdmin, (req, res) => {
  const db = getDB();
  const officialUrl = sanitizeOfficialUrl(req.body.officialUrl || req.body.externalUrl);
  if (!officialUrl) return res.status(400).json({ error: 'A valid official https:// URL is required.' });
  const course = { id: req.body.id || req.body.courseId || `course-${Date.now()}`, ...req.body, officialUrl };
  db.courses.push(course);
  saveDB(db);
  res.status(201).json({ success: true, course });
});

app.put('/api/courses/:id', requireAdmin, (req, res) => {
  const db = getDB();
  const idx = db.courses.findIndex((c) => c.id === req.params.id || c.courseId === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Course not found' });
  const updates = { ...req.body };
  if (updates.officialUrl) updates.officialUrl = sanitizeOfficialUrl(updates.officialUrl);
  db.courses[idx] = { ...db.courses[idx], ...updates };
  saveDB(db);
  res.json({ success: true, course: db.courses[idx] });
});

app.delete('/api/courses/:id', requireAdmin, (req, res) => {
  const db = getDB();
  const initialLen = db.courses.length;
  db.courses = db.courses.filter((c) => c.id !== req.params.id && c.courseId !== req.params.id);
  if (db.courses.length === initialLen) return res.status(404).json({ error: 'Course not found' });
  saveDB(db);
  res.json({ success: true, message: 'Course deleted successfully' });
});

// -----------------------------------------------------------------------------
// 5. SCHOLARSHIPS (CRUD + VERIFIED OFFICIAL PORTALS)
// -----------------------------------------------------------------------------
app.get('/api/scholarships', (req, res) => {
  const db = getDB();
  const { category, search, sort } = req.query;
  let scholarships = [...db.scholarships];

  if (category && category !== 'All') {
    scholarships = scholarships.filter((s) => s.category?.toLowerCase().includes(category.toLowerCase()));
  }
  if (search) {
    const terms = String(search).toLowerCase().trim().split(/\s+/).filter(Boolean);
    scholarships = scholarships.filter((s) => {
      const text = [s.title, s.provider, s.category, s.eligibility, s.amount, ...(s.chips || [])].join(' ').toLowerCase();
      return terms.every((t) => text.includes(t));
    });
  }
  if (sort === 'deadline') {
    scholarships.sort((a, b) => (a.daysRemaining ?? 999) - (b.daysRemaining ?? 999));
  }
  res.json({ success: true, count: scholarships.length, scholarships });
});

app.get('/api/scholarships/:id', (req, res) => {
  const db = getDB();
  const scholarship = db.scholarships.find((s) => s.id === req.params.id || s.scholarshipId === req.params.id);
  if (!scholarship) return res.status(404).json({ error: 'Scholarship not found' });
  res.json({ success: true, scholarship });
});

app.post('/api/scholarships', requireAdmin, (req, res) => {
  const db = getDB();
  const officialUrl = sanitizeOfficialUrl(req.body.officialUrl || req.body.externalUrl);
  if (!officialUrl) return res.status(400).json({ error: 'A valid official https:// URL is required.' });
  const scholarship = { id: req.body.id || req.body.scholarshipId || `sch-${Date.now()}`, ...req.body, officialUrl };
  db.scholarships.push(scholarship);
  saveDB(db);
  res.status(201).json({ success: true, scholarship });
});

app.put('/api/scholarships/:id', requireAdmin, (req, res) => {
  const db = getDB();
  const idx = db.scholarships.findIndex((s) => s.id === req.params.id || s.scholarshipId === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Scholarship not found' });
  const updates = { ...req.body };
  if (updates.officialUrl) updates.officialUrl = sanitizeOfficialUrl(updates.officialUrl);
  db.scholarships[idx] = { ...db.scholarships[idx], ...updates };
  saveDB(db);
  res.json({ success: true, scholarship: db.scholarships[idx] });
});

app.delete('/api/scholarships/:id', requireAdmin, (req, res) => {
  const db = getDB();
  const initialLen = db.scholarships.length;
  db.scholarships = db.scholarships.filter((s) => s.id !== req.params.id && s.scholarshipId !== req.params.id);
  if (db.scholarships.length === initialLen) return res.status(404).json({ error: 'Scholarship not found' });
  saveDB(db);
  res.json({ success: true, message: 'Scholarship deleted successfully' });
});

// -----------------------------------------------------------------------------
// 6. INTERNSHIPS (CRUD + VERIFIED APPLICATION PORTALS)
// -----------------------------------------------------------------------------
app.get('/api/internships', (req, res) => {
  const db = getDB();
  const { sector, workType, search } = req.query;
  let internships = [...db.internships];

  if (sector && sector !== 'All') {
    internships = internships.filter((i) => i.sector?.toLowerCase().includes(sector.toLowerCase()));
  }
  if (workType && workType !== 'All') {
    internships = internships.filter((i) => i.workType?.toLowerCase().includes(workType.toLowerCase()));
  }
  if (search) {
    const terms = String(search).toLowerCase().trim().split(/\s+/).filter(Boolean);
    internships = internships.filter((i) => {
      const text = [i.title, i.company, i.location, i.sector, i.workType, i.requirements, ...(i.chips || [])].join(' ').toLowerCase();
      return terms.every((t) => text.includes(t));
    });
  }
  res.json({ success: true, count: internships.length, internships });
});

app.get('/api/internships/:id', (req, res) => {
  const db = getDB();
  const internship = db.internships.find((i) => i.id === req.params.id || i.internshipId === req.params.id);
  if (!internship) return res.status(404).json({ error: 'Internship not found' });
  res.json({ success: true, internship });
});

app.post('/api/internships', requireAdmin, (req, res) => {
  const db = getDB();
  const officialUrl = sanitizeOfficialUrl(req.body.officialUrl || req.body.externalUrl);
  if (!officialUrl) return res.status(400).json({ error: 'A valid official https:// URL is required.' });
  const internship = { id: req.body.id || req.body.internshipId || `intern-${Date.now()}`, ...req.body, officialUrl };
  db.internships.push(internship);
  saveDB(db);
  res.status(201).json({ success: true, internship });
});

app.put('/api/internships/:id', requireAdmin, (req, res) => {
  const db = getDB();
  const idx = db.internships.findIndex((i) => i.id === req.params.id || i.internshipId === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Internship not found' });
  const updates = { ...req.body };
  if (updates.officialUrl) updates.officialUrl = sanitizeOfficialUrl(updates.officialUrl);
  db.internships[idx] = { ...db.internships[idx], ...updates };
  saveDB(db);
  res.json({ success: true, internship: db.internships[idx] });
});

app.delete('/api/internships/:id', requireAdmin, (req, res) => {
  const db = getDB();
  const initialLen = db.internships.length;
  db.internships = db.internships.filter((i) => i.id !== req.params.id && i.internshipId !== req.params.id);
  if (db.internships.length === initialLen) return res.status(404).json({ error: 'Internship not found' });
  saveDB(db);
  res.json({ success: true, message: 'Internship deleted successfully' });
});

// -----------------------------------------------------------------------------
// 7. PLACEMENTS & JOBS (CRUD + OFFICIAL CAREERS PORTAL)
// -----------------------------------------------------------------------------
app.get('/api/jobs', (req, res) => {
  const db = getDB();
  const { location, search } = req.query;
  let jobs = [...db.jobs];

  if (location && location !== 'All') {
    jobs = jobs.filter((j) => j.location?.toLowerCase().includes(location.toLowerCase()));
  }
  if (search) {
    const terms = String(search).toLowerCase().trim().split(/\s+/).filter(Boolean);
    jobs = jobs.filter((j) => {
      const text = [j.title, j.company, j.location, j.requirements, j.salary, ...(j.chips || [])].join(' ').toLowerCase();
      return terms.every((t) => text.includes(t));
    });
  }
  res.json({ success: true, count: jobs.length, jobs });
});

app.get('/api/jobs/:id', (req, res) => {
  const db = getDB();
  const job = db.jobs.find((j) => j.id === req.params.id || j.placementId === req.params.id);
  if (!job) return res.status(404).json({ error: 'Placement not found' });
  res.json({ success: true, job });
});

app.post('/api/jobs', requireAdmin, (req, res) => {
  const db = getDB();
  const officialUrl = sanitizeOfficialUrl(req.body.officialUrl || req.body.externalUrl);
  if (!officialUrl) return res.status(400).json({ error: 'A valid official https:// URL is required.' });
  const job = { id: req.body.id || req.body.placementId || `job-${Date.now()}`, ...req.body, officialUrl };
  db.jobs.push(job);
  saveDB(db);
  res.status(201).json({ success: true, job });
});

app.put('/api/jobs/:id', requireAdmin, (req, res) => {
  const db = getDB();
  const idx = db.jobs.findIndex((j) => j.id === req.params.id || j.placementId === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Placement not found' });
  const updates = { ...req.body };
  if (updates.officialUrl) updates.officialUrl = sanitizeOfficialUrl(updates.officialUrl);
  db.jobs[idx] = { ...db.jobs[idx], ...updates };
  saveDB(db);
  res.json({ success: true, job: db.jobs[idx] });
});

app.delete('/api/jobs/:id', requireAdmin, (req, res) => {
  const db = getDB();
  const initialLen = db.jobs.length;
  db.jobs = db.jobs.filter((j) => j.id !== req.params.id && j.placementId !== req.params.id);
  if (db.jobs.length === initialLen) return res.status(404).json({ error: 'Placement not found' });
  saveDB(db);
  res.json({ success: true, message: 'Placement deleted successfully' });
});

// -----------------------------------------------------------------------------
// 8. APTITUDE QUESTIONS & AI CAREER RECOMMENDATIONS
// -----------------------------------------------------------------------------
app.get('/api/aptitude/questions', async (req, res) => {
  try {
    const { data, error } = await supabaseServer.from('aptitude_questions').select('*');
    if (!error && data && data.length > 0) {
      return res.json({ success: true, count: data.length, questions: data });
    }
    res.json({ success: true, count: DEFAULT_APTITUDE_QUESTIONS.length, questions: DEFAULT_APTITUDE_QUESTIONS });
  } catch {
    res.json({ success: true, count: DEFAULT_APTITUDE_QUESTIONS.length, questions: DEFAULT_APTITUDE_QUESTIONS });
  }
});

app.post('/api/aptitude/evaluate', requireAuth, (req, res) => {
  const db = getDB();
  const user = req.authUser;
  const { answers = {}, traitTotals = {} } = req.body;

  // Score careers dynamically using trait signals + user profile skills/interests
  const userKeywords = [
    ...(user.skills || []),
    ...(user.interests || []),
    user.targetCareer || '',
    user.stream || ''
  ]
    .join(' ')
    .toLowerCase();

  const scoredCareers = db.careers.map((career) => {
    const traitBonus = (traitTotals[career.id] || 0) * 6;
    const careerSkills = career.overview?.keySkills || [];
    const skillMatches = careerSkills.filter((sk) =>
      userKeywords.includes(sk.toLowerCase().split(' ')[0])
    ).length;
    const categoryBonus = userKeywords.includes((career.category || '').toLowerCase()) ? 6 : 0;
    const base = Math.max(55, Math.min(72, Math.round((career.matchPercent || 70) * 0.72)));
    const matchPercent = Math.min(98, Math.max(58, base + traitBonus + skillMatches * 4 + categoryBonus));

    const matchedSkills = careerSkills.slice(0, 3).join(', ');
    return {
      careerId: career.id,
      careerTitle: career.title,
      matchPercent,
      summary: `Strong alignment in ${career.category}${matchedSkills ? ` (${matchedSkills})` : ''} and ${career.demand}.`
    };
  });

  scoredCareers.sort((a, b) => b.matchPercent - a.matchPercent);
  const topMatches = scoredCareers.slice(0, 3);

  db.aptitudeResults = db.aptitudeResults || [];
  db.aptitudeResults.push({
    id: `res_${Date.now()}`,
    userId: user.id,
    testId: 'career-fit-assessment',
    testName: 'Career Fit & Aptitude Assessment',
    answers,
    score: topMatches[0]?.matchPercent || 85,
    totalQuestions: Object.keys(answers).length || 5,
    topMatches,
    completedAt: new Date().toISOString()
  });
  saveDB(db);

  res.json({ success: true, results: topMatches });
});

app.get('/api/aptitude/results', requireAuth, (req, res) => {
  const db = getDB();
  const results = (db.aptitudeResults || [])
    .filter((r) => r.userId === req.authUser.id)
    .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));
  res.json({ success: true, results });
});

// -----------------------------------------------------------------------------
// 9. APPLICATION TRACKING (AUTHENTICATED + OWNERSHIP ENFORCED)
// -----------------------------------------------------------------------------
app.get('/api/applications', requireAuth, (req, res) => {
  const db = getDB();
  const apps =
    req.authUser.role === 'admin'
      ? db.applications
      : db.applications.filter((a) => a.userId === req.authUser.id);
  res.json({ success: true, count: apps.length, applications: apps });
});

app.post('/api/applications', requireAuth, (req, res) => {
  const db = getDB();
  const officialPortalUrl = sanitizeOfficialUrl(req.body.officialPortalUrl || req.body.officialUrl || '');
  const appRecord = {
    id: req.body.id || req.body.applicationId || `app_${Date.now()}`,
    ...req.body,
    userId: req.authUser.id,
    appliedDate: new Date().toISOString().split('T')[0],
    status: req.body.status || 'Applied',
    officialPortalUrl
  };
  db.applications.unshift(appRecord);
  saveDB(db);
  res.status(201).json({ success: true, application: appRecord });
});

app.put('/api/applications/:id', requireAuth, (req, res) => {
  const db = getDB();
  const idx = db.applications.findIndex((a) => a.id === req.params.id || a.applicationId === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Application not found' });
  if (db.applications[idx].userId !== req.authUser.id && req.authUser.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied' });
  }
  const { status, notes } = req.body;
  db.applications[idx] = {
    ...db.applications[idx],
    ...(status && { status }),
    ...(notes !== undefined && { notes })
  };
  saveDB(db);
  res.json({ success: true, application: db.applications[idx] });
});

app.delete('/api/applications/:id', requireAuth, (req, res) => {
  const db = getDB();
  const target = db.applications.find((a) => a.id === req.params.id || a.applicationId === req.params.id);
  if (!target) return res.status(404).json({ error: 'Application not found' });
  if (target.userId !== req.authUser.id && req.authUser.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied' });
  }
  db.applications = db.applications.filter((a) => a.id !== target.id);
  saveDB(db);
  res.json({ success: true, message: 'Application deleted from tracker' });
});

// -----------------------------------------------------------------------------
// 10. BOOKMARKS & SAVED ITEMS
// -----------------------------------------------------------------------------
app.get('/api/bookmarks', requireAuth, (req, res) => {
  const db = getDB();
  const savedCareers = db.savedCareers[req.authUser.id] || [];
  const savedOpportunities = db.savedOpportunities[req.authUser.id] || [];
  res.json({ success: true, savedCareers, savedOpportunities });
});

app.post('/api/bookmarks/career', requireAuth, (req, res) => {
  const db = getDB();
  const { careerId } = req.body;
  if (!careerId) return res.status(400).json({ error: 'careerId is required' });
  const list = db.savedCareers[req.authUser.id] || [];
  const exists = list.includes(careerId);
  db.savedCareers[req.authUser.id] = exists ? list.filter((id) => id !== careerId) : [...list, careerId];
  saveDB(db);
  res.json({ success: true, isSaved: !exists });
});

app.post('/api/bookmarks/opportunity', requireAuth, (req, res) => {
  const db = getDB();
  const { oppId } = req.body;
  if (!oppId) return res.status(400).json({ error: 'oppId is required' });
  const list = db.savedOpportunities[req.authUser.id] || [];
  const exists = list.includes(oppId);
  db.savedOpportunities[req.authUser.id] = exists ? list.filter((id) => id !== oppId) : [...list, oppId];
  saveDB(db);
  res.json({ success: true, isSaved: !exists });
});

// -----------------------------------------------------------------------------
// 11. NOTIFICATIONS & REMINDERS
// -----------------------------------------------------------------------------
app.get('/api/notifications', (req, res) => {
  const db = getDB();
  const unreadCount = db.notifications.filter((n) => !n.read).length;
  res.json({ success: true, count: db.notifications.length, unreadCount, notifications: db.notifications });
});

app.put('/api/notifications/:id/read', (req, res) => {
  const db = getDB();
  const notif = db.notifications.find((n) => n.id === req.params.id);
  if (notif) {
    notif.read = true;
    saveDB(db);
  }
  res.json({ success: true });
});

app.put('/api/notifications/read-all', (req, res) => {
  const db = getDB();
  db.notifications.forEach((n) => {
    n.read = true;
  });
  saveDB(db);
  res.json({ success: true });
});

app.get('/api/reminders', requireAuth, (req, res) => {
  const db = getDB();
  const reminders = db.reminders.filter((r) => r.userId === req.authUser.id);
  res.json({ success: true, count: reminders.length, reminders });
});

app.post('/api/reminders', requireAuth, (req, res) => {
  const db = getDB();
  const reminder = { id: `rem_${Date.now()}`, ...req.body, userId: req.authUser.id, completed: false };
  db.reminders.push(reminder);
  saveDB(db);
  res.status(201).json({ success: true, reminder });
});

app.put('/api/reminders/:id', requireAuth, (req, res) => {
  const db = getDB();
  const reminder = db.reminders.find((r) => r.id === req.params.id);
  if (!reminder) return res.status(404).json({ error: 'Reminder not found' });
  if (reminder.userId !== req.authUser.id && req.authUser.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied' });
  }
  reminder.completed = !reminder.completed;
  saveDB(db);
  res.json({ success: true, reminder });
});

app.delete('/api/reminders/:id', requireAuth, (req, res) => {
  const db = getDB();
  const target = db.reminders.find((r) => r.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'Reminder not found' });
  if (target.userId !== req.authUser.id && req.authUser.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied' });
  }
  db.reminders = db.reminders.filter((r) => r.id !== target.id);
  saveDB(db);
  res.json({ success: true, message: 'Reminder deleted' });
});

// -----------------------------------------------------------------------------
// 12. FEEDBACK & REVIEWS
// -----------------------------------------------------------------------------
app.get('/api/feedback', requireAdmin, (req, res) => {
  const db = getDB();
  res.json({ success: true, count: db.feedbacks.length, feedbacks: db.feedbacks });
});

app.post('/api/feedback', requireAuth, (req, res) => {
  const db = getDB();
  const user = req.authUser;
  const feedback = {
    id: `fb_${Date.now()}`,
    rating: Math.min(5, Math.max(1, Number(req.body.rating) || 5)),
    category: String(req.body.category || 'General').slice(0, 60),
    message: String(req.body.message || '').trim().slice(0, 1000),
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    timestamp: new Date().toISOString()
  };
  db.feedbacks.unshift(feedback);
  saveDB(db);
  res.status(201).json({ success: true, feedback });
});

// -----------------------------------------------------------------------------
// 13. ADMIN DASHBOARD METRICS & MANAGEMENT (STRICT ADMIN AUTH)
// -----------------------------------------------------------------------------
app.get('/api/admin/stats', requireAdmin, async (req, res) => {
  const db = getDB();
  const supabaseConnected = await checkSupabaseStatus();

  res.json({
    success: true,
    stats: {
      totalUsers: db.users.length,
      totalCareers: db.careers.length,
      totalCourses: db.courses.length,
      totalScholarships: db.scholarships.length,
      totalInternships: db.internships.length,
      totalJobs: db.jobs.length,
      totalApplications: db.applications.length,
      totalFeedbacks: db.feedbacks.length,
      databaseStatus: supabaseConnected ? 'Supabase Connected + Local Store' : 'Persistent JSON Store',
      verifiedLinksRatio: '100% Verified Official'
    }
  });
});

app.get('/api/admin/users', requireAdmin, (req, res) => {
  const db = getDB();
  const safeUsers = db.users.map(formatUserResponse);
  res.json({ success: true, count: safeUsers.length, users: safeUsers });
});

app.delete('/api/admin/users/:id', requireAdmin, (req, res) => {
  const db = getDB();
  const user = db.users.find((u) => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (user.role === 'admin') {
    return res.status(400).json({ error: 'Cannot delete primary platform administrator account' });
  }

  db.users = db.users.filter((u) => u.id !== req.params.id);
  db.applications = db.applications.filter((a) => a.userId !== req.params.id);
  delete db.savedCareers[req.params.id];
  delete db.savedOpportunities[req.params.id];
  saveDB(db);

  res.json({ success: true, message: 'User and all associated data deleted successfully' });
});

// Production Static Serving
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.resolve(__dirname, '../dist', 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`\x1b[32m🚀 Career Guide Backend REST API running on port ${PORT}\x1b[0m`);
  console.log(`\x1b[36mℹ Database Engine: Supabase + Persistent JSON Store (Hardened Auth & JWT)\x1b[0m`);
});

export default app;
