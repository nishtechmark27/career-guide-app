import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import { getDB, saveDB } from './db.js';
import { supabaseServer, verifyPasswordViaSupabaseAuth } from './config/supabase.js';
import { supabaseStore } from './supabaseStore.js';
import { hashOtp, resolveOtpCode, sendOTPEmail, getEmailConfigStatus } from './services/emailService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'career_guide_super_secret_jwt_key_2026';

app.set('trust proxy', 1);

// Security Headers & Body Limits
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Production-ready CORS supporting Vercel frontend, Capacitor mobile, GitHub Pages & custom origins
const configuredOrigins = String(process.env.CORS_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (configuredOrigins.includes('*') || configuredOrigins.includes(origin)) return callback(null, true);
      if (/^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)) return callback(null, true);
      if (/^https:\/\/[a-z0-9-]+\.netlify\.app$/i.test(origin)) return callback(null, true);
      if (/^https:\/\/nishtechmark27\.github\.io$/i.test(origin)) return callback(null, true);
      if (/^(capacitor|ionic|https?):\/\/localhost(:\d+)?$/i.test(origin)) return callback(null, true);
      if (/^https?:\/\/127\.0\.0\.1(:\d+)?$/i.test(origin)) return callback(null, true);
      if (process.env.NODE_ENV !== 'production' && /^https?:\/\/(10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+)(:\d+)?$/i.test(origin)) {
        return callback(null, true);
      }
      if (configuredOrigins.length === 0 && process.env.NODE_ENV !== 'production') {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS'));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  })
);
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
    if (user) {
      if (user.isActive === false) return null;
      return user;
    }
    // Survive container restarts when stateless JWT was issued before restart
    if (decoded?.email && decoded?.role) {
      return {
        id: decoded.userId,
        email: decoded.email,
        role: decoded.role,
        name: decoded.email.split('@')[0],
        isActive: true
      };
    }
    return null;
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
  designation: user.designation || null,
  organization: user.organization || null,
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
 * Helper: Log Administrator Activity for auditing
 */
const logAdminActivity = (db, adminEmail, action, entityType, entityId = '', details = '') => {
  db.adminActivityLogs = db.adminActivityLogs || [];
  const entry = {
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    admin_email: adminEmail || 'admin@careerguide.com',
    action,
    entity_type: entityType,
    entity_id: String(entityId),
    details,
    created_at: new Date().toISOString()
  };
  db.adminActivityLogs.unshift(entry);
  if (db.adminActivityLogs.length > 200) {
    db.adminActivityLogs = db.adminActivityLogs.slice(0, 200);
  }
  supabaseStore.logActivity(entry);
};

/**
 * Helper: Filter published items unless request is authenticated admin asking for all
 */
const filterVisibility = (req, items) => {
  if (req.query.includeUnpublished === 'true') {
    const authUser = getAuthUserFromHeader(req);
    if (authUser?.role === 'admin') return items;
  }
  return items.filter((item) => item.isPublished !== false && item.is_published !== false);
};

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
      email: getEmailConfigStatus(),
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

// Ephemeral RAM-only store for pending registration passwords during 5-min OTP verification (never persisted to disk)
const pendingAuthPasswords = new Map();
const setPendingAuthPassword = (email, password) => {
  pendingAuthPasswords.set(email, { password, expiresAt: Date.now() + 10 * 60 * 1000 });
};
const takePendingAuthPassword = (email) => {
  const entry = pendingAuthPasswords.get(email);
  pendingAuthPasswords.delete(email);
  if (!entry || Date.now() > entry.expiresAt) return null;
  return entry.password;
};

const syncRegisteredUserToSupabase = async (user, plainPassword) => {
  const cleanEmail = user.email.toLowerCase().trim();
  const assignedRole = user.role === 'admin' ? 'admin' : 'student';
  let sbUserId = null;

  // 1. Sync to Supabase Auth when password is available so logins survive container restarts
  if (plainPassword && supabaseServer?.auth?.admin) {
    try {
      const { data: created, error: createErr } = await supabaseServer.auth.admin.createUser({
        email: cleanEmail,
        password: String(plainPassword),
        email_confirm: true,
        app_metadata: { role: assignedRole },
        user_metadata: {
          name: user.name,
          phone: user.phone || '',
          designation: user.designation || undefined,
          organization: user.organization || undefined,
          educationLevel: user.educationLevel,
          college: user.college,
          stream: user.stream
        }
      });
      if (!createErr && created?.user?.id) {
        sbUserId = created.user.id;
      } else if (createErr && /already.*registered|already exists/i.test(createErr.message || '')) {
        const { data: listData } = await supabaseServer.auth.admin.listUsers({ page: 1, perPage: 1000 });
        const existingAuth = (listData?.users || []).find((u) => u.email?.toLowerCase() === cleanEmail);
        if (existingAuth?.id) {
          sbUserId = existingAuth.id;
          await supabaseServer.auth.admin.updateUserById(existingAuth.id, {
            password: String(plainPassword),
            email_confirm: true,
            app_metadata: { ...(existingAuth.app_metadata || {}), role: assignedRole },
            user_metadata: { ...(existingAuth.user_metadata || {}), name: user.name, phone: user.phone || '' }
          });
        }
      } else if (createErr) {
        console.error('[SUPABASE auth.admin.createUser ERROR]:', createErr.message);
      }
    } catch (authErr) {
      console.error('[SUPABASE Auth sync exception]:', authErr?.message || authErr);
    }
  }

  // 2. Sync to Supabase admin_users or student_profiles without silently swallowing database errors
  if (assignedRole === 'admin') {
    const { error: adminErr } = await supabaseServer
      .from('admin_users')
      .upsert(
        {
          ...(sbUserId ? { user_id: sbUserId } : {}),
          email: cleanEmail,
          full_name: user.name,
          role: 'admin',
          is_active: true,
          updated_at: new Date().toISOString()
        },
        { onConflict: 'email' }
      );
    if (adminErr) {
      console.error('[SUPABASE admin_users upsert ERROR]:', adminErr.message);
      return { ok: false, error: 'Database configuration error while saving administrator account.' };
    }
  } else {
    const { error: stuErr } = await supabaseServer
      .from('student_profiles')
      .upsert(
        {
          ...(sbUserId ? { user_id: sbUserId } : {}),
          email: cleanEmail,
          full_name: user.name,
          phone: user.phone || '',
          education_level: user.educationLevel || 'Undergraduate',
          college: user.college || 'University / College',
          stream: user.stream || 'Computer Science',
          is_active: true,
          updated_at: new Date().toISOString()
        },
        { onConflict: 'email' }
      );
    if (stuErr) {
      console.error('[SUPABASE student_profiles upsert ERROR]:', stuErr.message);
    }
  }

  return { ok: true, supabaseUserId: sbUserId };
};

const dispatchOtpEmailResponse = async (res, db, otpRecordId, cleanEmail, purpose, otp, successMessage) => {
  const emailResult = await sendOTPEmail(cleanEmail, otp, purpose);
  if (process.env.NODE_ENV === 'production' && !emailResult?.sent) {
    db.otpVerifications = (db.otpVerifications || []).filter((o) => o.id !== otpRecordId);
    saveDB(db);
    return res.status(502).json({
      error: 'Could not send OTP, please try again'
    });
  }
  return res.json({
    success: true,
    message: emailResult?.sent
      ? successMessage
      : 'OTP generated (check dev server console when Brevo email variables are not configured).',
    email: cleanEmail,
    expiresInMinutes: 5,
    cooldownSeconds: 30,
    emailSent: Boolean(emailResult?.sent),
    deliveryChannel: emailResult?.provider || 'brevo'
  });
};

const handleOtpRegistrationRequest = async (req, res, { role = 'student', extraData = {} } = {}) => {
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
    const existingLocal = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (existingLocal) {
      return res.status(400).json({ error: 'Email is already registered. Please log in instead.' });
    }

    // Check Supabase admin_users & student_profiles so restarts don't create duplicates
    const [sbAdminRes, sbStudentRes] = await Promise.all([
      supabaseServer.from('admin_users').select('id').eq('email', cleanEmail).maybeSingle(),
      supabaseServer.from('student_profiles').select('id').eq('email', cleanEmail).maybeSingle()
    ]);
    if (sbAdminRes?.error && sbStudentRes?.error) {
      console.error('[SUPABASE duplicate lookup ERROR]:', sbAdminRes.error.message, sbStudentRes.error.message);
    }
    if (sbAdminRes?.data?.id || sbStudentRes?.data?.id) {
      return res.status(400).json({ error: 'Email is already registered. Please log in instead.' });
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
    setPendingAuthPassword(cleanEmail, String(password));

    // Generate 6-digit OTP and store SHA-256 hash
    const otp = resolveOtpCode(phone);
    const hashedOtp = hashOtp(otp, cleanEmail);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 5 * 60 * 1000);

    const otpRecordId = `otp_${Date.now()}`;
    db.otpVerifications.push({
      id: otpRecordId,
      userId: null,
      email: cleanEmail,
      hashedOtp,
      purpose: 'registration',
      registrationData: {
        name: String(name).trim().slice(0, 100),
        email: cleanEmail,
        phone: String(phone).trim().slice(0, 30),
        password: passwordHash,
        role: role === 'admin' ? 'admin' : 'student',
        educationLevel: educationLevel || (role === 'admin' ? 'Professional' : 'Undergraduate'),
        college: college || extraData.organization || 'University / College',
        stream: stream || extraData.designation || 'Computer Science',
        ...extraData
      },
      attempts: 0,
      isVerified: false,
      expiresAt: expiresAt.toISOString(),
      createdAt: now.toISOString()
    });
    saveDB(db);

    return dispatchOtpEmailResponse(
      res,
      db,
      otpRecordId,
      cleanEmail,
      'registration',
      otp,
      'A 6-digit verification code has been sent to your email address.'
    );
  } catch (err) {
    console.error('Error in registration/request-otp:', err);
    res.status(500).json({ error: 'Unable to process registration request.' });
  }
};

app.post('/api/auth/register/request-otp', authRateLimit, async (req, res) => {
  await handleOtpRegistrationRequest(req, res, { role: 'student' });
});

app.post('/api/auth/admin/register/request-otp', authRateLimit, async (req, res) => {
  const { designation, organization } = req.body;

  if (!designation || !organization) {
    return res.status(400).json({
      error: 'Professional designation and organization are required.'
    });
  }

  await handleOtpRegistrationRequest(req, res, {
    role: 'admin',
    extraData: {
      designation: String(designation).trim().slice(0, 100),
      organization: String(organization).trim().slice(0, 120)
    }
  });
});

app.post('/api/auth/login/request-otp', authRateLimit, async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Both email and password are required.' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const db = getDB();
    let user = db.users.find((u) => u.email.toLowerCase() === cleanEmail);

    // If Railway restarted and wiped ephemeral database.json, hydrate user via Supabase Auth + admin_users / student_profiles
    if (!user) {
      const sbAuthUser = await verifyPasswordViaSupabaseAuth(cleanEmail, String(password));
      if (sbAuthUser) {
        const [{ data: adminRow }, { data: studentRow }] = await Promise.all([
          supabaseServer.from('admin_users').select('*').eq('email', cleanEmail).maybeSingle(),
          supabaseServer.from('student_profiles').select('*').eq('email', cleanEmail).maybeSingle()
        ]);
        const isSbAdmin = Boolean(
          adminRow?.is_active !== false &&
          (adminRow || sbAuthUser.app_metadata?.role === 'admin' || sbAuthUser.app_metadata?.role === 'super_admin')
        );
        const isActive = isSbAdmin
          ? adminRow?.is_active !== false
          : studentRow?.is_active !== false;
        user = {
          id: sbAuthUser.id || `usr_${Date.now()}`,
          name: adminRow?.full_name || studentRow?.full_name || sbAuthUser.user_metadata?.name || cleanEmail.split('@')[0],
          email: cleanEmail,
          phone: studentRow?.phone || sbAuthUser.user_metadata?.phone || '',
          password: bcrypt.hashSync(String(password), 10),
          role: isSbAdmin ? 'admin' : 'student',
          isActive,
          designation: sbAuthUser.user_metadata?.designation || null,
          organization: sbAuthUser.user_metadata?.organization || null,
          educationLevel: studentRow?.education_level || sbAuthUser.user_metadata?.educationLevel || (isSbAdmin ? 'Professional' : 'Undergraduate'),
          college: studentRow?.college || sbAuthUser.user_metadata?.college || 'University / College',
          stream: studentRow?.stream || sbAuthUser.user_metadata?.stream || 'Computer Science',
          joinDate: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
          avatar: null
        };
        db.users.push(user);
        saveDB(db);
      }
    } else if (!verifyAndUpgradePassword(db, user, String(password))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (!user) {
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

    const otp = resolveOtpCode(user.phone);
    const hashedOtp = hashOtp(otp, cleanEmail);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 5 * 60 * 1000);

    const otpRecordId = `otp_${Date.now()}`;
    db.otpVerifications.push({
      id: otpRecordId,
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

    return dispatchOtpEmailResponse(
      res,
      db,
      otpRecordId,
      cleanEmail,
      'login',
      otp,
      'A 6-digit login verification code has been sent to your registered email address.'
    );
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

  // Check maximum attempts (5) — keep record intact so user can click Resend OTP cleanly
  if (record.attempts >= 5) {
    return { status: 400, error: 'Maximum incorrect attempts (5) exceeded. Please click Resend OTP for a new code.' };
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
    const assignedRole = reg.role === 'admin' ? 'admin' : 'student';
    user = {
      id: `usr_${Date.now()}`,
      name: reg.name || cleanEmail.split('@')[0],
      email: cleanEmail,
      phone: reg.phone || '',
      password: hashedPw,
      role: assignedRole,
      isActive: true,
      designation: reg.designation || null,
      organization: reg.organization || null,
      educationLevel: reg.educationLevel || (assignedRole === 'admin' ? 'Professional' : 'Undergraduate'),
      college: reg.college || 'University / College',
      stream: reg.stream || 'Computer Science',
      bio: assignedRole === 'admin'
        ? `${reg.designation || 'Career Professional'} at ${reg.organization || 'Career Guidance Portal'}.`
        : 'Dedicated learner preparing for career excellence.',
      targetCareer: 'AI/ML Engineer',
      skills: assignedRole === 'admin' ? ['Career Counseling', 'Opportunity Verification'] : ['Problem Solving', 'Communication'],
      joinDate: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      avatar: null
    };
    const plainPassword = takePendingAuthPassword(cleanEmail);
    const syncRes = await syncRegisteredUserToSupabase(user, plainPassword);
    if (!syncRes.ok) {
      return {
        status: 500,
        error: syncRes.error || 'Database configuration error while creating account.'
      };
    }

    db.users.push(user);
    if (assignedRole === 'admin') {
      logAdminActivity(db, cleanEmail, 'CREATE', 'admin_account', user.id, `Registered professional administrator: ${user.name} (${reg.designation || 'Admin'})`);
    }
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

    const otpUser = userId ? db.users.find((u) => u.id === userId) : null;
    const otp = resolveOtpCode(registrationData?.phone || otpUser?.phone);
    const hashedOtp = hashOtp(otp, cleanEmail);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 5 * 60 * 1000);

    const otpRecordId = `otp_${Date.now()}`;
    db.otpVerifications.push({
      id: otpRecordId,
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

    return dispatchOtpEmailResponse(
      res,
      db,
      otpRecordId,
      cleanEmail,
      purpose,
      otp,
      'A new 6-digit OTP code has been dispatched to your email address.'
    );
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

// Explicit sandbox Demo Login (strictly scoped to seeded demo accounts; leaves real user OTP intact)
app.post('/api/auth/demo-login', authRateLimit, (req, res) => {
  const requestedRole = String(req.body?.role || 'student').toLowerCase().trim();
  if (requestedRole !== 'student' && requestedRole !== 'admin') {
    return res.status(400).json({ error: 'Invalid demo role. Use "student" or "admin".' });
  }
  const db = getDB();
  const demoEmail = requestedRole === 'admin' ? 'admin@careerguide.com' : 'student@email.com';
  const demoUser = db.users.find((u) => u.email.toLowerCase() === demoEmail);
  if (!demoUser) {
    return res.status(404).json({ error: 'Demo account is not available.' });
  }
  if (requestedRole === 'admin') {
    logAdminActivity(db, demoUser.email, 'DEMO_LOGIN', 'admin_session', demoUser.id, 'Signed in via Demo Admin Login');
    saveDB(db);
  }
  const token = signSessionToken(demoUser);
  return res.json({
    success: true,
    demo: true,
    message: `Signed in with demo ${requestedRole} account.`,
    token,
    user: formatUserResponse(demoUser)
  });
});

app.get('/api/auth/profile', requireAuth, (req, res) => {
  res.json({ success: true, user: formatUserResponse(req.authUser) });
});

app.put('/api/auth/profile', requireAuth, async (req, res) => {
  const db = getDB();
  let idx = db.users.findIndex((u) => u.id === req.authUser.id || u.email.toLowerCase() === req.authUser.email.toLowerCase());
  if (idx === -1) {
    db.users.push({ ...req.authUser });
    idx = db.users.length - 1;
  }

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
  await supabaseStore.upsertStudentProfile(db.users[idx]);

  res.json({ success: true, user: formatUserResponse(db.users[idx]) });
});

// -----------------------------------------------------------------------------
// 3. CAREERS & ROADMAPS (READ PUBLIC, WRITE ADMIN)
// -----------------------------------------------------------------------------
app.get('/api/careers', (req, res) => {
  const db = getDB();
  const { category, search, sort } = req.query;
  let careers = filterVisibility(req, [...db.careers]);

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

app.post('/api/careers', requireAdmin, async (req, res) => {
  const db = getDB();
  const career = { id: req.body.id || `career-${Date.now()}`, isPublished: true, ...req.body };
  db.careers.push(career);
  logAdminActivity(db, req.authUser.email, 'CREATE', 'career', career.id, `Added career: ${career.title}`);
  saveDB(db);
  await supabaseStore.upsertCareer(career);
  res.status(201).json({ success: true, career });
});

app.put('/api/careers/:id', requireAdmin, async (req, res) => {
  const db = getDB();
  const idx = db.careers.findIndex((c) => c.id === req.params.id || c.careerId === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Career not found' });
  db.careers[idx] = { ...db.careers[idx], ...req.body };
  logAdminActivity(db, req.authUser.email, 'UPDATE', 'career', req.params.id, `Updated career: ${db.careers[idx].title}`);
  saveDB(db);
  await supabaseStore.upsertCareer(db.careers[idx]);
  res.json({ success: true, career: db.careers[idx] });
});

app.delete('/api/careers/:id', requireAdmin, async (req, res) => {
  const db = getDB();
  const target = db.careers.find((c) => c.id === req.params.id || c.careerId === req.params.id);
  if (!target) return res.status(404).json({ error: 'Career not found' });
  db.careers = db.careers.filter((c) => c.id !== target.id);
  logAdminActivity(db, req.authUser.email, 'DELETE', 'career', req.params.id, `Deleted career: ${target.title}`);
  saveDB(db);
  await supabaseStore.deleteCareer(target.careerId || target.id);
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
  let courses = filterVisibility(req, [...db.courses]);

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

app.post('/api/courses', requireAdmin, async (req, res) => {
  const db = getDB();
  const officialUrl = sanitizeOfficialUrl(req.body.officialUrl || req.body.externalUrl);
  if (!officialUrl) return res.status(400).json({ error: 'A valid official https:// URL is required.' });
  const course = { id: req.body.id || req.body.courseId || `course-${Date.now()}`, isPublished: true, ...req.body, officialUrl };
  db.courses.unshift(course);
  logAdminActivity(db, req.authUser.email, 'CREATE', 'course', course.id, `Added course: ${course.title}`);
  saveDB(db);
  await supabaseStore.upsertCourse(course);
  res.status(201).json({ success: true, course });
});

app.put('/api/courses/:id', requireAdmin, async (req, res) => {
  const db = getDB();
  const idx = db.courses.findIndex((c) => c.id === req.params.id || c.courseId === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Course not found' });
  const updates = { ...req.body };
  if (updates.officialUrl) updates.officialUrl = sanitizeOfficialUrl(updates.officialUrl);
  db.courses[idx] = { ...db.courses[idx], ...updates };
  logAdminActivity(db, req.authUser.email, 'UPDATE', 'course', req.params.id, `Updated course: ${db.courses[idx].title}`);
  saveDB(db);
  await supabaseStore.upsertCourse(db.courses[idx]);
  res.json({ success: true, course: db.courses[idx] });
});

app.delete('/api/courses/:id', requireAdmin, async (req, res) => {
  const db = getDB();
  const target = db.courses.find((c) => c.id === req.params.id || c.courseId === req.params.id);
  if (!target) return res.status(404).json({ error: 'Course not found' });
  db.courses = db.courses.filter((c) => c.id !== target.id);
  logAdminActivity(db, req.authUser.email, 'DELETE', 'course', req.params.id, `Deleted course: ${target.title}`);
  saveDB(db);
  await supabaseStore.deleteCourse(target.courseId || target.id);
  res.json({ success: true, message: 'Course deleted successfully' });
});

// -----------------------------------------------------------------------------
// 5. SCHOLARSHIPS (CRUD + VERIFIED OFFICIAL PORTALS)
// -----------------------------------------------------------------------------
app.get('/api/scholarships', (req, res) => {
  const db = getDB();
  const { category, search, sort } = req.query;
  let scholarships = filterVisibility(req, [...db.scholarships]);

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

app.post('/api/scholarships', requireAdmin, async (req, res) => {
  const db = getDB();
  const officialUrl = sanitizeOfficialUrl(req.body.officialUrl || req.body.externalUrl);
  if (!officialUrl) return res.status(400).json({ error: 'A valid official https:// URL is required.' });
  const scholarship = { id: req.body.id || req.body.scholarshipId || `sch-${Date.now()}`, isPublished: true, ...req.body, officialUrl };
  db.scholarships.unshift(scholarship);
  logAdminActivity(db, req.authUser.email, 'CREATE', 'scholarship', scholarship.id, `Added scholarship: ${scholarship.title}`);
  saveDB(db);
  await supabaseStore.upsertScholarship(scholarship);
  res.status(201).json({ success: true, scholarship });
});

app.put('/api/scholarships/:id', requireAdmin, async (req, res) => {
  const db = getDB();
  const idx = db.scholarships.findIndex((s) => s.id === req.params.id || s.scholarshipId === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Scholarship not found' });
  const updates = { ...req.body };
  if (updates.officialUrl) updates.officialUrl = sanitizeOfficialUrl(updates.officialUrl);
  db.scholarships[idx] = { ...db.scholarships[idx], ...updates };
  logAdminActivity(db, req.authUser.email, 'UPDATE', 'scholarship', req.params.id, `Updated scholarship: ${db.scholarships[idx].title}`);
  saveDB(db);
  await supabaseStore.upsertScholarship(db.scholarships[idx]);
  res.json({ success: true, scholarship: db.scholarships[idx] });
});

app.delete('/api/scholarships/:id', requireAdmin, async (req, res) => {
  const db = getDB();
  const target = db.scholarships.find((s) => s.id === req.params.id || s.scholarshipId === req.params.id);
  if (!target) return res.status(404).json({ error: 'Scholarship not found' });
  db.scholarships = db.scholarships.filter((s) => s.id !== target.id);
  logAdminActivity(db, req.authUser.email, 'DELETE', 'scholarship', req.params.id, `Deleted scholarship: ${target.title}`);
  saveDB(db);
  await supabaseStore.deleteScholarship(target.scholarshipId || target.id);
  res.json({ success: true, message: 'Scholarship deleted successfully' });
});

// -----------------------------------------------------------------------------
// 6. INTERNSHIPS (CRUD + VERIFIED APPLICATION PORTALS)
// -----------------------------------------------------------------------------
app.get('/api/internships', (req, res) => {
  const db = getDB();
  const { sector, workType, search } = req.query;
  let internships = filterVisibility(req, [...db.internships]);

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

app.post('/api/internships', requireAdmin, async (req, res) => {
  const db = getDB();
  const officialUrl = sanitizeOfficialUrl(req.body.officialUrl || req.body.externalUrl);
  if (!officialUrl) return res.status(400).json({ error: 'A valid official https:// URL is required.' });
  const internship = { id: req.body.id || req.body.internshipId || `intern-${Date.now()}`, isPublished: true, ...req.body, officialUrl };
  db.internships.unshift(internship);
  logAdminActivity(db, req.authUser.email, 'CREATE', 'internship', internship.id, `Added internship: ${internship.title}`);
  saveDB(db);
  await supabaseStore.upsertInternship(internship);
  res.status(201).json({ success: true, internship });
});

app.put('/api/internships/:id', requireAdmin, async (req, res) => {
  const db = getDB();
  const idx = db.internships.findIndex((i) => i.id === req.params.id || i.internshipId === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Internship not found' });
  const updates = { ...req.body };
  if (updates.officialUrl) updates.officialUrl = sanitizeOfficialUrl(updates.officialUrl);
  db.internships[idx] = { ...db.internships[idx], ...updates };
  logAdminActivity(db, req.authUser.email, 'UPDATE', 'internship', req.params.id, `Updated internship: ${db.internships[idx].title}`);
  saveDB(db);
  await supabaseStore.upsertInternship(db.internships[idx]);
  res.json({ success: true, internship: db.internships[idx] });
});

app.delete('/api/internships/:id', requireAdmin, async (req, res) => {
  const db = getDB();
  const target = db.internships.find((i) => i.id === req.params.id || i.internshipId === req.params.id);
  if (!target) return res.status(404).json({ error: 'Internship not found' });
  db.internships = db.internships.filter((i) => i.id !== target.id);
  logAdminActivity(db, req.authUser.email, 'DELETE', 'internship', req.params.id, `Deleted internship: ${target.title}`);
  saveDB(db);
  await supabaseStore.deleteInternship(target.internshipId || target.id);
  res.json({ success: true, message: 'Internship deleted successfully' });
});

// -----------------------------------------------------------------------------
// 7. PLACEMENTS & JOBS (CRUD + OFFICIAL CAREERS PORTAL)
// -----------------------------------------------------------------------------
app.get('/api/jobs', (req, res) => {
  const db = getDB();
  const { location, search } = req.query;
  let jobs = filterVisibility(req, [...db.jobs]);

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

app.post('/api/jobs', requireAdmin, async (req, res) => {
  const db = getDB();
  const officialUrl = sanitizeOfficialUrl(req.body.officialUrl || req.body.externalUrl);
  if (!officialUrl) return res.status(400).json({ error: 'A valid official https:// URL is required.' });
  const job = { id: req.body.id || req.body.placementId || `job-${Date.now()}`, isPublished: true, ...req.body, officialUrl };
  db.jobs.unshift(job);
  logAdminActivity(db, req.authUser.email, 'CREATE', 'job', job.id, `Added job: ${job.title}`);
  saveDB(db);
  await supabaseStore.upsertJob(job);
  res.status(201).json({ success: true, job });
});

app.put('/api/jobs/:id', requireAdmin, async (req, res) => {
  const db = getDB();
  const idx = db.jobs.findIndex((j) => j.id === req.params.id || j.placementId === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Placement not found' });
  const updates = { ...req.body };
  if (updates.officialUrl) updates.officialUrl = sanitizeOfficialUrl(updates.officialUrl);
  db.jobs[idx] = { ...db.jobs[idx], ...updates };
  logAdminActivity(db, req.authUser.email, 'UPDATE', 'job', req.params.id, `Updated job: ${db.jobs[idx].title}`);
  saveDB(db);
  await supabaseStore.upsertJob(db.jobs[idx]);
  res.json({ success: true, job: db.jobs[idx] });
});

app.delete('/api/jobs/:id', requireAdmin, async (req, res) => {
  const db = getDB();
  const target = db.jobs.find((j) => j.id === req.params.id || j.placementId === req.params.id);
  if (!target) return res.status(404).json({ error: 'Placement not found' });
  db.jobs = db.jobs.filter((j) => j.id !== target.id);
  logAdminActivity(db, req.authUser.email, 'DELETE', 'job', req.params.id, `Deleted job: ${target.title}`);
  saveDB(db);
  await supabaseStore.deleteJob(target.jobId || target.placementId || target.id);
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
  const visible = filterVisibility(req, db.notifications);
  const unreadCount = visible.filter((n) => !n.read).length;
  res.json({ success: true, count: visible.length, unreadCount, notifications: visible });
});

app.post('/api/notifications', requireAdmin, async (req, res) => {
  const db = getDB();
  const notif = {
    id: crypto.randomUUID(),
    title: String(req.body.title || '').trim(),
    subtitle: String(req.body.subtitle || req.body.message || '').trim(),
    badge: String(req.body.badge || 'Announcement'),
    badgeType: req.body.badgeType || 'default',
    timestamp: 'Just now',
    read: false,
    isPublished: req.body.isPublished !== false,
    actionType: req.body.actionType || 'info',
    targetId: req.body.targetId || '',
    createdAt: new Date().toISOString()
  };
  if (!notif.title) return res.status(400).json({ error: 'Notification title is required.' });
  db.notifications.unshift(notif);
  logAdminActivity(db, req.authUser.email, 'CREATE', 'notification', notif.id, `Published notification: ${notif.title}`);
  saveDB(db);
  await supabaseStore.insertNotification(notif);
  res.status(201).json({ success: true, notification: notif });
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

app.put('/api/notifications/:id', requireAdmin, async (req, res) => {
  const db = getDB();
  const idx = db.notifications.findIndex((n) => n.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Notification not found' });
  db.notifications[idx] = { ...db.notifications[idx], ...req.body };
  logAdminActivity(db, req.authUser.email, 'UPDATE', 'notification', req.params.id, `Updated notification: ${db.notifications[idx].title}`);
  saveDB(db);
  await supabaseStore.updateNotification(req.params.id, db.notifications[idx]);
  res.json({ success: true, notification: db.notifications[idx] });
});

app.delete('/api/notifications/:id', requireAdmin, async (req, res) => {
  const db = getDB();
  const target = db.notifications.find((n) => n.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'Notification not found' });
  db.notifications = db.notifications.filter((n) => n.id !== req.params.id);
  logAdminActivity(db, req.authUser.email, 'DELETE', 'notification', req.params.id, `Deleted notification: ${target.title}`);
  saveDB(db);
  await supabaseStore.deleteNotification(req.params.id);
  res.json({ success: true, message: 'Notification deleted' });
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
  const safeUsers = db.users.map((u) => ({
    ...formatUserResponse(u),
    joinDate: u.joinDate || '2026',
    createdAt: u.createdAt || null
  }));
  res.json({ success: true, count: safeUsers.length, users: safeUsers });
});

app.put('/api/admin/users/:id/status', requireAdmin, async (req, res) => {
  const db = getDB();
  const idx = db.users.findIndex((u) => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'User not found' });
  if (db.users[idx].role === 'admin') {
    return res.status(400).json({ error: 'Cannot deactivate primary platform administrator account' });
  }
  const nextActive = typeof req.body.isActive === 'boolean' ? req.body.isActive : !(db.users[idx].isActive !== false);
  db.users[idx].isActive = nextActive;
  logAdminActivity(db, req.authUser.email, 'UPDATE', 'student', req.params.id, `${nextActive ? 'Activated' : 'Suspended'} student account: ${db.users[idx].email}`);
  saveDB(db);
  await supabaseStore.updateStudentStatus(db.users[idx].email, nextActive);
  res.json({ success: true, user: formatUserResponse(db.users[idx]) });
});

app.delete('/api/admin/users/:id', requireAdmin, async (req, res) => {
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
  logAdminActivity(db, req.authUser.email, 'DELETE', 'student', req.params.id, `Removed student account: ${user.email}`);
  saveDB(db);
  await supabaseStore.deleteStudentProfile(user.email);

  res.json({ success: true, message: 'User and all associated data deleted successfully' });
});

app.get('/api/admin/activity-logs', requireAdmin, (req, res) => {
  const db = getDB();
  res.json({ success: true, logs: db.adminActivityLogs || [] });
});

// -----------------------------------------------------------------------------
// 14. PUBLIC WEBSITE CMS, APP DOWNLOAD VERSIONS & CONTACT MESSAGES
// -----------------------------------------------------------------------------
app.get('/api/website/content', (req, res) => {
  const db = getDB();
  res.json({ success: true, content: db.websiteContent });
});

app.put('/api/website/content', requireAdmin, async (req, res) => {
  const db = getDB();
  db.websiteContent = {
    ...db.websiteContent,
    ...req.body,
    id: 'main',
    updated_at: new Date().toISOString()
  };
  logAdminActivity(db, req.authUser.email, 'UPDATE', 'website_content', 'main', 'Updated public website CMS content');
  saveDB(db);
  await supabaseStore.upsertWebsiteContent(db.websiteContent);
  res.json({ success: true, content: db.websiteContent });
});

app.get('/api/download/ios-profile', (req, res) => {
  const db = getDB();
  const versions = db.appVersions || [];
  const current = versions.find((v) => v.is_current) || versions[0] || {};
  const rawUrl = req.query.url || current.ios_web_url || process.env.MOBILE_APP_URL || 'https://nishtechmark27.github.io/career-guide-app/';
  const targetUrl = sanitizeOfficialUrl(rawUrl) || 'https://nishtechmark27.github.io/career-guide-app/';
  const escapedUrl = targetUrl.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const mobileConfig = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>PayloadContent</key>
  <array>
    <dict>
      <key>FullScreen</key>
      <true/>
      <key>IsRemovable</key>
      <true/>
      <key>Label</key>
      <string>Career Guide</string>
      <key>PayloadDescription</key>
      <string>Installs the Career Guidance &amp; Information Portal web app on your iPhone or iPad Home Screen.</string>
      <key>PayloadDisplayName</key>
      <string>Career Guide Web App</string>
      <key>PayloadIdentifier</key>
      <string>com.careerguide.studentapp.webclip</string>
      <key>PayloadType</key>
      <string>com.apple.webClip.managed</string>
      <key>PayloadUUID</key>
      <string>8f52e2d4-3c8a-4d72-b1c9-2b90c2026001</string>
      <key>PayloadVersion</key>
      <integer>1</integer>
      <key>Precomposed</key>
      <true/>
      <key>URL</key>
      <string>${escapedUrl}</string>
    </dict>
  </array>
  <key>PayloadDescription</key>
  <string>Installs Career Guidance &amp; Information Portal on iOS.</string>
  <key>PayloadDisplayName</key>
  <string>Career Guidance Portal (iOS)</string>
  <key>PayloadIdentifier</key>
  <string>com.careerguide.studentapp.profile</string>
  <key>PayloadOrganization</key>
  <string>Career Guidance and Information Portal</string>
  <key>PayloadRemovalDisallowed</key>
  <false/>
  <key>PayloadType</key>
  <string>Configuration</string>
  <key>PayloadUUID</key>
  <string>8f52e2d4-3c8a-4d72-b1c9-2b90c2026002</string>
  <key>PayloadVersion</key>
  <integer>1</integer>
</dict>
</plist>`;

  res.setHeader('Content-Type', 'application/x-apple-aspen-config');
  res.setHeader('Content-Disposition', 'attachment; filename="CareerGuide-iOS.mobileconfig"');
  res.send(mobileConfig);
});

let cachedGithubRelease = { fetchedAt: 0, data: null };

const fetchLatestGithubRelease = async () => {
  if (Date.now() - cachedGithubRelease.fetchedAt < 60 * 1000 && cachedGithubRelease.data) {
    return cachedGithubRelease.data;
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch('https://api.github.com/repos/nishtechmark27/career-guide-app/releases/latest', {
      headers: { 'User-Agent': 'career-guide-portal' },
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!res.ok) return cachedGithubRelease.data;
    const rel = await res.json();
    const apkAsset = (rel.assets || []).find((a) => a.name.toLowerCase().endsWith('.apk'));
    if (rel?.tag_name && apkAsset?.browser_download_url) {
      cachedGithubRelease = {
        fetchedAt: Date.now(),
        data: {
          version: rel.tag_name,
          apk_url: apkAsset.browser_download_url,
          file_size: `${(apkAsset.size / (1024 * 1024)).toFixed(2)} MB`,
          release_date: (rel.published_at || new Date().toISOString()).split('T')[0]
        }
      };
      return cachedGithubRelease.data;
    }
  } catch {
    // Fallback cleanly when offline or rate-limited
  }
  return cachedGithubRelease.data;
};

app.get('/api/app-versions', async (req, res) => {
  const db = getDB();
  const versions = db.appVersions || [];
  let current = versions.find((v) => v.is_current) || versions[0] || null;
  // Automatically keep GitHub Release APK versions synchronized with latest CI build
  if (current && !current.storage_path && String(current.apk_url || '').includes('github.com/nishtechmark27/career-guide-app')) {
    const latestGh = await fetchLatestGithubRelease();
    if (latestGh && latestGh.version !== current.version) {
      current = {
        ...current,
        version: latestGh.version,
        apk_url: latestGh.apk_url,
        file_size: latestGh.file_size,
        release_date: latestGh.release_date
      };
    }
  }
  res.json({ success: true, current, versions });
});

app.post('/api/app-versions', requireAdmin, async (req, res) => {
  const db = getDB();
  const apkUrl = sanitizeOfficialUrl(req.body.apk_url);
  if (!apkUrl) {
    return res.status(400).json({ error: 'A valid https:// APK download URL is required.' });
  }
  const makeCurrent = req.body.is_current !== false;
  if (makeCurrent) {
    (db.appVersions || []).forEach((v) => {
      v.is_current = false;
    });
  }
  const iosUrl = req.body.ios_url ? sanitizeOfficialUrl(req.body.ios_url) : '';
  const entry = {
    id: crypto.randomUUID(),
    version: String(req.body.version || 'v1.0.36').trim(),
    apk_url: apkUrl,
    ios_url: iosUrl || '',
    storage_path: String(req.body.storage_path || ''),
    release_notes: String(req.body.release_notes || ''),
    file_size: String(req.body.file_size || '4.11 MB'),
    min_android_version: String(req.body.min_android_version || 'Android 7.0 (API 24)+'),
    release_date: req.body.release_date || new Date().toISOString().split('T')[0],
    is_download_enabled: req.body.is_download_enabled !== false,
    is_current: makeCurrent,
    created_at: new Date().toISOString()
  };
  db.appVersions = [entry, ...(db.appVersions || [])];
  logAdminActivity(db, req.authUser.email, 'PUBLISH', 'app_version', entry.version, `Published Android APK ${entry.version}`);
  saveDB(db);
  await supabaseStore.publishAppVersion(entry);
  res.status(201).json({ success: true, version: entry, current: entry });
});

app.put('/api/app-versions/:id', requireAdmin, async (req, res) => {
  const db = getDB();
  const versions = db.appVersions || [];
  const idx = versions.findIndex((v) => v.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Version not found' });
  const updates = { ...req.body };
  if (updates.apk_url) {
    const clean = sanitizeOfficialUrl(updates.apk_url);
    if (!clean) return res.status(400).json({ error: 'Invalid APK URL' });
    updates.apk_url = clean;
  }
  if (updates.is_current === true) {
    versions.forEach((v) => {
      v.is_current = false;
    });
  }
  versions[idx] = { ...versions[idx], ...updates, updated_at: new Date().toISOString() };
  logAdminActivity(db, req.authUser.email, 'UPDATE', 'app_version', versions[idx].version, `Updated APK download settings for ${versions[idx].version}`);
  saveDB(db);
  await supabaseStore.updateAppVersion(req.params.id, versions[idx]);
  res.json({ success: true, version: versions[idx] });
});

app.post('/api/contact', async (req, res) => {
  const { name, email, subject, message } = req.body;
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Name, email, and message are required.' });
  }
  const cleanEmail = String(email).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }
  const db = getDB();
  const entry = {
    id: crypto.randomUUID(),
    name: String(name).trim().slice(0, 100),
    email: cleanEmail,
    subject: String(subject || 'General Inquiry').trim().slice(0, 150),
    message: String(message).trim().slice(0, 2000),
    status: 'Unread',
    created_at: new Date().toISOString()
  };
  db.contactMessages = [entry, ...(db.contactMessages || [])];
  saveDB(db);
  await supabaseStore.insertContactMessage(entry);
  res.status(201).json({ success: true, message: 'Thank you! Your inquiry has been received.', contact: entry });
});

app.get('/api/contact', requireAdmin, (req, res) => {
  const db = getDB();
  res.json({ success: true, messages: db.contactMessages || [] });
});

app.put('/api/contact/:id', requireAdmin, async (req, res) => {
  const db = getDB();
  const msgs = db.contactMessages || [];
  const idx = msgs.findIndex((m) => m.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Message not found' });
  msgs[idx] = { ...msgs[idx], status: req.body.status || 'Reviewed' };
  saveDB(db);
  await supabaseStore.updateContactStatus(req.params.id, msgs[idx].status);
  res.json({ success: true, contact: msgs[idx] });
});

app.delete('/api/contact/:id', requireAdmin, async (req, res) => {
  const db = getDB();
  db.contactMessages = (db.contactMessages || []).filter((m) => m.id !== req.params.id);
  saveDB(db);
  await supabaseStore.deleteContactMessage(req.params.id);
  res.json({ success: true, message: 'Message deleted' });
});

// Structured JSON 404 for unknown API routes
app.use('/api', (req, res) => {
  res.status(404).json({ error: `API endpoint not found: ${req.method} ${req.originalUrl}` });
});

// Favicon handler so browser requests never log 404 console errors
app.get('/favicon.ico', (_req, res) => {
  res.status(204).end();
});

// Production Static Serving (Express 5-safe — avoids path-to-regexp '*' crash)
if (process.env.NODE_ENV === 'production') {
  const distDir = path.join(__dirname, '../dist');
  const distIndex = path.join(distDir, 'index.html');
  if (fs.existsSync(distIndex)) {
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.method === 'GET' && !req.path.startsWith('/api')) {
        return res.sendFile(distIndex);
      }
      return next();
    });
  }
} else {
  // Dev root landing page guiding directly to running Vite frontends and API health
  app.get('/', (_req, res) => {
    res.status(200).type('html').send(`<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Career Guidance API</title></head>
<body style="font-family:system-ui,-apple-system,sans-serif;background:#f8fbff;color:#0f172a;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px">
  <div style="max-width:460px;width:100%;background:#fff;border:1px solid #dbeafe;border-radius:16px;padding:28px;box-shadow:0 10px 30px rgba(37,99,235,.08)">
    <h1 style="margin:0 0 8px;font-size:20px">Career Guidance REST API</h1>
    <p style="margin:0 0 18px;color:#475569;font-size:14px">Backend is running on port ${PORT}. Open one of the web apps below:</p>
    <div style="display:flex;flex-direction:column;gap:10px">
      <a href="http://localhost:5175" style="padding:12px 16px;border-radius:10px;background:#2563eb;color:#fff;text-decoration:none;font-weight:600;text-align:center">Open Public Website &amp; Admin Portal (localhost:5175)</a>
      <a href="http://localhost:5173" style="padding:12px 16px;border-radius:10px;background:#eef2ff;color:#1d4ed8;text-decoration:none;font-weight:600;text-align:center">Open Student Mobile Web App (localhost:5173)</a>
      <a href="/api/health" style="padding:10px 14px;border-radius:10px;border:1px solid #e2e8f0;color:#475569;text-decoration:none;font-size:13px;text-align:center">View API Health JSON (/api/health)</a>
    </div>
  </div>
</body>
</html>`);
  });
}

// Global error handler (logs error message safely without leaking secrets)
app.use((err, req, res, _next) => {
  const status = /cors/i.test(err?.message || '') ? 403 : (err?.status || 500);
  console.error(`[API ERROR] ${req.method} ${req.originalUrl}:`, err?.message || 'Unexpected error');
  res.status(status).json({
    error: status === 403 ? 'Origin not allowed by CORS policy.' : (process.env.NODE_ENV === 'production' ? 'Internal server error.' : err?.message || 'Internal server error.')
  });
});

const dbBootHydration = (async () => {
  const db = getDB();
  const hydrated = await supabaseStore.hydrateDb(db);
  if (hydrated) {
    saveDB(db);
    console.log('✔ Synchronized startup cache from Supabase Postgres.');
  }
})();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\x1b[32m🚀 Career Guide Backend REST API running on 0.0.0.0:${PORT}\x1b[0m`);
  console.log(`\x1b[36mℹ Database Engine: Supabase + Persistent JSON Store (Hardened Auth & JWT)\x1b[0m`);
  void dbBootHydration;
});

export default app;
