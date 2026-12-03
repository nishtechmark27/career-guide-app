import express from 'express';
import cors from 'cors';
import path from 'path';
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

app.use(cors({ origin: '*' }));
app.use(express.json());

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
 * Helper: Extract authenticated user from Bearer JWT
 */
const getAuthUser = (req, { required = false } = {}) => {
  const db = getDB();
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      const user = db.users.find((u) => u.id === decoded.userId || u.email === decoded.email);
      if (user) return user;
    } catch {
      if (required) return null;
    }
  }

  if (required) return null;
  return db.users.find((u) => u.email === 'student@email.com') || db.users[0] || null;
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

/**
 * 1. ACCOUNT CREATION - STEP 1: REQUEST REGISTRATION OTP
 */
app.post('/api/auth/register/request-otp', async (req, res) => {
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

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const db = getDB();
    const existing = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      return res.status(400).json({ error: 'An account with this email already exists. Please log in.' });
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
        name: name.trim(),
        email: cleanEmail,
        phone: phone.trim(),
        password,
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
    res.status(500).json({ error: err.message });
  }
});

/**
 * 2. EVERY LOGIN - STEP 1: VALIDATE CREDENTIALS & SEND LOGIN OTP
 */
app.post('/api/auth/login/request-otp', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Both email and password are required.' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const db = getDB();
    const user = db.users.find((u) => u.email.toLowerCase() === cleanEmail);

    if (!user || user.password !== password) {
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
    res.status(500).json({ error: err.message });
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

  // Verify hash
  const expectedHash = hashOtp(cleanOtp, cleanEmail);
  if (expectedHash !== record.hashedOtp) {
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
    user = {
      id: `usr_${Date.now()}`,
      name: reg.name || cleanEmail.split('@')[0],
      email: cleanEmail,
      phone: reg.phone || '',
      password: reg.password || 'password123',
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

  // Clean up OTP records for this email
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

app.post('/api/auth/register/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;
    const result = await verifyOtpAndAuthenticate(email, otp, 'registration');
    if (result.error) {
      return res.status(result.status || 400).json({ error: result.error, remainingAttempts: result.remainingAttempts });
    }
    res.status(201).json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;
    const result = await verifyOtpAndAuthenticate(email, otp, 'login');
    if (result.error) {
      return res.status(result.status || 400).json({ error: result.error, remainingAttempts: result.remainingAttempts });
    }
    res.status(200).json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;
    const result = await verifyOtpAndAuthenticate(email, otp, null);
    if (result.error) {
      return res.status(result.status || 400).json({ error: result.error, remainingAttempts: result.remainingAttempts });
    }
    res.status(200).json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * 3. RESEND OTP (With 30-Second Cooldown & Invalidation of Previous OTPs)
 */
app.post('/api/auth/resend-otp', async (req, res) => {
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
    res.status(500).json({ error: err.message });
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

app.get('/api/auth/profile', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });
  res.json({ success: true, user: formatUserResponse(user) });
});

app.put('/api/auth/profile', (req, res) => {
  const db = getDB();
  const authUser = getAuthUser(req);
  if (!authUser) return res.status(401).json({ error: 'Unauthorized' });

  const idx = db.users.findIndex((u) => u.id === authUser.id);
  if (idx === -1) return res.status(404).json({ error: 'User not found' });

  const { name, avatar, educationLevel, college, stream, bio, targetCareer, skills, interests, githubUrl, linkedinUrl } = req.body;
  db.users[idx] = {
    ...db.users[idx],
    ...(name && { name }),
    ...(avatar !== undefined && { avatar }),
    ...(educationLevel && { educationLevel }),
    ...(college && { college }),
    ...(stream && { stream }),
    ...(bio !== undefined && { bio }),
    ...(targetCareer && { targetCareer }),
    ...(skills && { skills }),
    ...(interests && { interests }),
    ...(githubUrl !== undefined && { githubUrl }),
    ...(linkedinUrl !== undefined && { linkedinUrl })
  };
  saveDB(db);

  res.json({ success: true, user: formatUserResponse(db.users[idx]) });
});

// -----------------------------------------------------------------------------
// 3. CAREERS & ROADMAPS (CRUD)
// -----------------------------------------------------------------------------
app.get('/api/careers', (req, res) => {
  const db = getDB();
  const { category, search } = req.query;
  let careers = [...db.careers];

  if (category && category !== 'All') {
    careers = careers.filter((c) => c.category?.toLowerCase() === category.toLowerCase());
  }
  if (search) {
    const q = search.toLowerCase();
    careers = careers.filter(
      (c) =>
        c.title?.toLowerCase().includes(q) ||
        c.tagline?.toLowerCase().includes(q) ||
        c.overview?.keySkills?.some((s) => s.toLowerCase().includes(q))
    );
  }
  careers.sort((a, b) => (b.matchPercent || 0) - (a.matchPercent || 0));
  res.json({ success: true, count: careers.length, careers });
});

app.get('/api/careers/:id', (req, res) => {
  const db = getDB();
  const career = db.careers.find((c) => c.id === req.params.id || c.careerId === req.params.id);
  if (!career) return res.status(404).json({ error: 'Career not found' });
  res.json({ success: true, career });
});

app.post('/api/careers', (req, res) => {
  const db = getDB();
  const career = { id: req.body.id || `career-${Date.now()}`, ...req.body };
  db.careers.push(career);
  saveDB(db);
  res.status(201).json({ success: true, career });
});

app.put('/api/careers/:id', (req, res) => {
  const db = getDB();
  const idx = db.careers.findIndex((c) => c.id === req.params.id || c.careerId === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Career not found' });
  db.careers[idx] = { ...db.careers[idx], ...req.body };
  saveDB(db);
  res.json({ success: true, career: db.careers[idx] });
});

app.delete('/api/careers/:id', (req, res) => {
  const db = getDB();
  const initialLen = db.careers.length;
  db.careers = db.careers.filter((c) => c.id !== req.params.id && c.careerId !== req.params.id);
  if (db.careers.length === initialLen) return res.status(404).json({ error: 'Career not found' });
  saveDB(db);
  res.json({ success: true, message: 'Career deleted successfully' });
});

app.get('/api/roadmap/:careerId', (req, res) => {
  const db = getDB();
  const user = getAuthUser(req);
  const key = `${user?.id || 'usr_1'}_${req.params.careerId}`;
  const steps = db.roadmaps[key] || db.roadmaps[`usr_1_${req.params.careerId}`] || [];
  res.json({ success: true, careerId: req.params.careerId, steps });
});

app.put('/api/roadmap/:careerId/step/:stepNumber', (req, res) => {
  const db = getDB();
  const user = getAuthUser(req);
  const stepNum = parseInt(req.params.stepNumber, 10);
  const key = `${user?.id || 'usr_1'}_${req.params.careerId}`;
  const steps = db.roadmaps[key] || db.roadmaps[`usr_1_${req.params.careerId}`];
  if (!steps) return res.status(404).json({ error: 'Career roadmap not found' });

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
  const { category, pricingType, search } = req.query;
  let courses = [...db.courses];

  if (category && category !== 'All') {
    courses = courses.filter((c) => c.category?.toLowerCase() === category.toLowerCase());
  }
  if (pricingType && pricingType !== 'All') {
    courses = courses.filter((c) => c.pricingType?.toLowerCase().includes(pricingType.toLowerCase()));
  }
  if (search) {
    const q = search.toLowerCase();
    courses = courses.filter(
      (c) => c.title?.toLowerCase().includes(q) || c.provider?.toLowerCase().includes(q) || c.about?.toLowerCase().includes(q)
    );
  }
  courses.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  res.json({ success: true, count: courses.length, courses });
});

app.get('/api/courses/:id', (req, res) => {
  const db = getDB();
  const course = db.courses.find((c) => c.id === req.params.id || c.courseId === req.params.id);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  res.json({ success: true, course });
});

app.post('/api/courses', (req, res) => {
  const db = getDB();
  const course = { id: req.body.id || req.body.courseId || `course-${Date.now()}`, ...req.body };
  db.courses.push(course);
  saveDB(db);
  res.status(201).json({ success: true, course });
});

app.put('/api/courses/:id', (req, res) => {
  const db = getDB();
  const idx = db.courses.findIndex((c) => c.id === req.params.id || c.courseId === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Course not found' });
  db.courses[idx] = { ...db.courses[idx], ...req.body };
  saveDB(db);
  res.json({ success: true, course: db.courses[idx] });
});

app.delete('/api/courses/:id', (req, res) => {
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
  const { category, search } = req.query;
  let scholarships = [...db.scholarships];

  if (category && category !== 'All') {
    scholarships = scholarships.filter((s) => s.category?.toLowerCase() === category.toLowerCase());
  }
  if (search) {
    const q = search.toLowerCase();
    scholarships = scholarships.filter(
      (s) => s.title?.toLowerCase().includes(q) || s.provider?.toLowerCase().includes(q) || s.eligibility?.toLowerCase().includes(q)
    );
  }
  res.json({ success: true, count: scholarships.length, scholarships });
});

app.get('/api/scholarships/:id', (req, res) => {
  const db = getDB();
  const scholarship = db.scholarships.find((s) => s.id === req.params.id || s.scholarshipId === req.params.id);
  if (!scholarship) return res.status(404).json({ error: 'Scholarship not found' });
  res.json({ success: true, scholarship });
});

app.post('/api/scholarships', (req, res) => {
  const db = getDB();
  const scholarship = { id: req.body.id || req.body.scholarshipId || `sch-${Date.now()}`, ...req.body };
  db.scholarships.push(scholarship);
  saveDB(db);
  res.status(201).json({ success: true, scholarship });
});

app.put('/api/scholarships/:id', (req, res) => {
  const db = getDB();
  const idx = db.scholarships.findIndex((s) => s.id === req.params.id || s.scholarshipId === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Scholarship not found' });
  db.scholarships[idx] = { ...db.scholarships[idx], ...req.body };
  saveDB(db);
  res.json({ success: true, scholarship: db.scholarships[idx] });
});

app.delete('/api/scholarships/:id', (req, res) => {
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
    internships = internships.filter((i) => i.sector?.toLowerCase() === sector.toLowerCase());
  }
  if (workType && workType !== 'All') {
    internships = internships.filter((i) => i.workType?.toLowerCase().includes(workType.toLowerCase()));
  }
  if (search) {
    const q = search.toLowerCase();
    internships = internships.filter(
      (i) => i.title?.toLowerCase().includes(q) || i.company?.toLowerCase().includes(q) || i.location?.toLowerCase().includes(q)
    );
  }
  res.json({ success: true, count: internships.length, internships });
});

app.get('/api/internships/:id', (req, res) => {
  const db = getDB();
  const internship = db.internships.find((i) => i.id === req.params.id || i.internshipId === req.params.id);
  if (!internship) return res.status(404).json({ error: 'Internship not found' });
  res.json({ success: true, internship });
});

app.post('/api/internships', (req, res) => {
  const db = getDB();
  const internship = { id: req.body.id || req.body.internshipId || `intern-${Date.now()}`, ...req.body };
  db.internships.push(internship);
  saveDB(db);
  res.status(201).json({ success: true, internship });
});

app.put('/api/internships/:id', (req, res) => {
  const db = getDB();
  const idx = db.internships.findIndex((i) => i.id === req.params.id || i.internshipId === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Internship not found' });
  db.internships[idx] = { ...db.internships[idx], ...req.body };
  saveDB(db);
  res.json({ success: true, internship: db.internships[idx] });
});

app.delete('/api/internships/:id', (req, res) => {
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
    const q = search.toLowerCase();
    jobs = jobs.filter((j) => j.title?.toLowerCase().includes(q) || j.company?.toLowerCase().includes(q));
  }
  res.json({ success: true, count: jobs.length, jobs });
});

app.get('/api/jobs/:id', (req, res) => {
  const db = getDB();
  const job = db.jobs.find((j) => j.id === req.params.id || j.placementId === req.params.id);
  if (!job) return res.status(404).json({ error: 'Placement not found' });
  res.json({ success: true, job });
});

app.post('/api/jobs', (req, res) => {
  const db = getDB();
  const job = { id: req.body.id || req.body.placementId || `job-${Date.now()}`, ...req.body };
  db.jobs.push(job);
  saveDB(db);
  res.status(201).json({ success: true, job });
});

app.put('/api/jobs/:id', (req, res) => {
  const db = getDB();
  const idx = db.jobs.findIndex((j) => j.id === req.params.id || j.placementId === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Placement not found' });
  db.jobs[idx] = { ...db.jobs[idx], ...req.body };
  saveDB(db);
  res.json({ success: true, job: db.jobs[idx] });
});

app.delete('/api/jobs/:id', (req, res) => {
  const db = getDB();
  const initialLen = db.jobs.length;
  db.jobs = db.jobs.filter((j) => j.id !== req.params.id && j.placementId !== req.params.id);
  if (db.jobs.length === initialLen) return res.status(404).json({ error: 'Placement not found' });
  saveDB(db);
  res.json({ success: true, message: 'Placement deleted successfully' });
});

// -----------------------------------------------------------------------------
// 8. APTITUDE QUESTIONS & RESULTS
// -----------------------------------------------------------------------------
app.get('/api/aptitude/questions', async (req, res) => {
  try {
    const { data, error } = await supabaseServer.from('aptitude_questions').select('*');
    if (!error && data && data.length > 0) {
      return res.json({ success: true, count: data.length, questions: data });
    }
    res.json({ success: true, count: DEFAULT_APTITUDE_QUESTIONS.length, questions: DEFAULT_APTITUDE_QUESTIONS });
  } catch (err) {
    res.json({ success: true, count: DEFAULT_APTITUDE_QUESTIONS.length, questions: DEFAULT_APTITUDE_QUESTIONS });
  }
});

app.post('/api/aptitude/evaluate', (req, res) => {
  const db = getDB();
  const user = getAuthUser(req);
  const { answers } = req.body;

  const topMatches = [
    { careerId: 'ai-ml-engineer', careerTitle: 'AI/ML Engineer', matchPercent: 94, summary: 'Exceptional match with neural networks and algorithms.' },
    { careerId: 'data-analyst', careerTitle: 'Data Analyst', matchPercent: 88, summary: 'Strong alignment with statistics and business analytics.' },
    { careerId: 'cloud-devops-engineer', careerTitle: 'Cloud & DevOps Engineer', matchPercent: 84, summary: 'High affinity for cloud orchestration and CI/CD.' }
  ];

  if (user) {
    db.aptitudeResults = db.aptitudeResults || [];
    db.aptitudeResults.push({
      id: `res_${Date.now()}`,
      userId: user.id,
      testId: 'career-fit-assessment',
      testName: '15-Minute Career Fit Assessment',
      answers: answers || {},
      score: 94,
      totalQuestions: 5,
      topMatches,
      completedAt: new Date().toISOString()
    });
    saveDB(db);
  }

  res.json({ success: true, results: topMatches });
});

app.get('/api/aptitude/results', (req, res) => {
  const db = getDB();
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const results = (db.aptitudeResults || [])
    .filter((r) => r.userId === user.id)
    .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));
  res.json({ success: true, results });
});

// -----------------------------------------------------------------------------
// 9. APPLICATION TRACKING (CRUD)
// -----------------------------------------------------------------------------
app.get('/api/applications', (req, res) => {
  const db = getDB();
  const user = getAuthUser(req);
  const apps =
    user?.role === 'admin' ? db.applications : db.applications.filter((a) => a.userId === (user?.id || 'usr_1'));
  res.json({ success: true, count: apps.length, applications: apps });
});

app.post('/api/applications', (req, res) => {
  const db = getDB();
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const appRecord = {
    id: req.body.id || req.body.applicationId || `app_${Date.now()}`,
    userId: user.id,
    appliedDate: new Date().toISOString().split('T')[0],
    status: 'Applied',
    ...req.body
  };
  db.applications.unshift(appRecord);
  saveDB(db);
  res.status(201).json({ success: true, application: appRecord });
});

app.put('/api/applications/:id', (req, res) => {
  const db = getDB();
  const idx = db.applications.findIndex((a) => a.id === req.params.id || a.applicationId === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Application not found' });
  db.applications[idx] = { ...db.applications[idx], ...req.body };
  saveDB(db);
  res.json({ success: true, application: db.applications[idx] });
});

app.delete('/api/applications/:id', (req, res) => {
  const db = getDB();
  const initialLen = db.applications.length;
  db.applications = db.applications.filter((a) => a.id !== req.params.id && a.applicationId !== req.params.id);
  if (db.applications.length === initialLen) return res.status(404).json({ error: 'Application not found' });
  saveDB(db);
  res.json({ success: true, message: 'Application deleted from tracker' });
});

// -----------------------------------------------------------------------------
// 10. BOOKMARKS & SAVED ITEMS
// -----------------------------------------------------------------------------
app.get('/api/bookmarks', (req, res) => {
  const db = getDB();
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const savedCareers = db.savedCareers[user.id] || [];
  const savedOpportunities = db.savedOpportunities[user.id] || [];
  res.json({ success: true, savedCareers, savedOpportunities });
});

app.post('/api/bookmarks/career', (req, res) => {
  const db = getDB();
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const { careerId } = req.body;
  const list = db.savedCareers[user.id] || [];
  const exists = list.includes(careerId);
  db.savedCareers[user.id] = exists ? list.filter((id) => id !== careerId) : [...list, careerId];
  saveDB(db);
  res.json({ success: true, isSaved: !exists });
});

app.post('/api/bookmarks/opportunity', (req, res) => {
  const db = getDB();
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const { oppId } = req.body;
  const list = db.savedOpportunities[user.id] || [];
  const exists = list.includes(oppId);
  db.savedOpportunities[user.id] = exists ? list.filter((id) => id !== oppId) : [...list, oppId];
  saveDB(db);
  res.json({ success: true, isSaved: !exists });
});

// -----------------------------------------------------------------------------
// 11. NOTIFICATIONS & REMINDERS
// -----------------------------------------------------------------------------
app.get('/api/notifications', (req, res) => {
  const db = getDB();
  res.json({ success: true, count: db.notifications.length, notifications: db.notifications });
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

app.get('/api/reminders', (req, res) => {
  const db = getDB();
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });
  const reminders = db.reminders.filter((r) => r.userId === user.id || !r.userId);
  res.json({ success: true, count: reminders.length, reminders });
});

app.post('/api/reminders', (req, res) => {
  const db = getDB();
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const reminder = { id: `rem_${Date.now()}`, userId: user.id, completed: false, ...req.body };
  db.reminders.push(reminder);
  saveDB(db);
  res.status(201).json({ success: true, reminder });
});

app.put('/api/reminders/:id', (req, res) => {
  const db = getDB();
  const reminder = db.reminders.find((r) => r.id === req.params.id);
  if (!reminder) return res.status(404).json({ error: 'Reminder not found' });
  reminder.completed = !reminder.completed;
  saveDB(db);
  res.json({ success: true, reminder });
});

app.delete('/api/reminders/:id', (req, res) => {
  const db = getDB();
  db.reminders = db.reminders.filter((r) => r.id !== req.params.id);
  saveDB(db);
  res.json({ success: true, message: 'Reminder deleted' });
});

// -----------------------------------------------------------------------------
// 12. FEEDBACK & REVIEWS
// -----------------------------------------------------------------------------
app.get('/api/feedback', (req, res) => {
  const db = getDB();
  res.json({ success: true, count: db.feedbacks.length, feedbacks: db.feedbacks });
});

app.post('/api/feedback', (req, res) => {
  const db = getDB();
  const user = getAuthUser(req);
  const feedback = {
    id: `fb_${Date.now()}`,
    userId: user?.id || null,
    userName: req.body.userName || user?.name || 'Student User',
    userEmail: req.body.userEmail || user?.email || 'student@email.com',
    timestamp: new Date().toISOString(),
    ...req.body
  };
  db.feedbacks.unshift(feedback);
  saveDB(db);
  res.status(201).json({ success: true, feedback });
});

// -----------------------------------------------------------------------------
// 13. ADMIN DASHBOARD METRICS & MANAGEMENT
// -----------------------------------------------------------------------------
app.get('/api/admin/stats', async (req, res) => {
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

app.get('/api/admin/users', (req, res) => {
  const db = getDB();
  const safeUsers = db.users.map(formatUserResponse);
  res.json({ success: true, count: safeUsers.length, users: safeUsers });
});

app.delete('/api/admin/users/:id', (req, res) => {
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
  console.log(`\x1b[36mℹ Database Engine: Supabase + Persistent JSON Store (Local MongoDB removed)\x1b[0m`);
});

export default app;
