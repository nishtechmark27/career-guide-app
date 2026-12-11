import test, { describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawn } from 'node:child_process';

import { sendEmail, sendOTPEmail, generatePhoneSampleOtp, resolveOtpCode } from '../server/services/emailService.js';

const PORT = 5097;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const DB_PATH = 'server/database.json';
const ORIG_DB = fs.readFileSync(DB_PATH, 'utf8');
const ENV_TEXT = fs.existsSync('server/.env') ? fs.readFileSync('server/.env', 'utf8') : '';
const getEnv = (key) => (ENV_TEXT.match(new RegExp(`^${key}=(.*)$`, 'm'))?.[1] || '').trim();
const SB_URL = process.env.SUPABASE_URL || getEnv('SUPABASE_URL');
const SB_SEC = process.env.SUPABASE_SECRET_KEY || getEnv('SUPABASE_SECRET_KEY');

const TEST_ADMIN_EMAIL = `test.audit.admin.${Date.now()}@example.com`;
const TEST_STUDENT_EMAIL = `test.audit.student.${Date.now()}@example.com`;

let serverProc = null;
let serverLogs = '';
let adminToken = '';
let studentToken = '';
let createdJobId = '';

const extractLastOtp = (email) => {
  const escaped = email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const matches = [...serverLogs.matchAll(new RegExp(`To:\\s*${escaped}[\\s\\S]*?6-Digit OTP Code:\\s*(\\d{6})`, 'g'))];
  return matches.length ? matches[matches.length - 1][1] : null;
};

describe('Career Guidance API, Auth, OTP, Security & Database Suite', () => {
  before(async () => {
    serverProc = spawn('node', ['server/index.js'], {
      env: { ...process.env, PORT: String(PORT), NODE_ENV: 'development' },
      stdio: ['ignore', 'pipe', 'pipe']
    });
    serverProc.stdout.on('data', (d) => { serverLogs += d.toString(); });
    serverProc.stderr.on('data', (d) => { serverLogs += d.toString(); });

    let ready = false;
    for (let i = 0; i < 40; i++) {
      try {
        const res = await fetch(`${BASE_URL}/api/health`);
        if (res.ok) {
          ready = true;
          break;
        }
      } catch {
        // Retry until listening
      }
      await new Promise((r) => setTimeout(r, 250));
    }
    assert.equal(ready, true, `Server failed to boot:\n${serverLogs}`);
  });

  after(async () => {
    if (serverProc) serverProc.kill();
    fs.writeFileSync(DB_PATH, ORIG_DB, 'utf8');

    if (SB_URL && SB_SEC && !SB_SEC.includes('placeholder')) {
      const headers = { apikey: SB_SEC, Authorization: `Bearer ${SB_SEC}` };
      await fetch(`${SB_URL}/rest/v1/admin_users?email=eq.${encodeURIComponent(TEST_ADMIN_EMAIL)}`, { method: 'DELETE', headers }).catch(() => null);
      await fetch(`${SB_URL}/rest/v1/student_profiles?email=eq.${encodeURIComponent(TEST_STUDENT_EMAIL)}`, { method: 'DELETE', headers }).catch(() => null);
      await fetch(`${SB_URL}/rest/v1/admin_activity_logs?admin_email=eq.${encodeURIComponent(TEST_ADMIN_EMAIL)}`, { method: 'DELETE', headers }).catch(() => null);
      if (createdJobId) {
        await fetch(`${SB_URL}/rest/v1/placements?job_id=eq.${encodeURIComponent(createdJobId)}`, { method: 'DELETE', headers }).catch(() => null);
      }
      const listAuth = await fetch(`${SB_URL}/auth/v1/admin/users?per_page=100`, { headers }).then((r) => r.json()).catch(() => ({}));
      for (const u of listAuth.users || []) {
        if (u.email === TEST_ADMIN_EMAIL || u.email === TEST_STUDENT_EMAIL) {
          await fetch(`${SB_URL}/auth/v1/admin/users/${u.id}`, { method: 'DELETE', headers }).catch(() => null);
        }
      }
    }
  });

  test('Health endpoint & Supabase connectivity', async () => {
    const res = await fetch(`${BASE_URL}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'online');
    assert.equal(body.database?.localMongoRemoved, true);
  });

  test('CORS allows Netlify, Vercel, and Capacitor mobile origins', async () => {
    for (const origin of [
      'https://careerguidancea.netlify.app',
      'https://career-guide-app.vercel.app',
      'https://localhost',
      'capacitor://localhost'
    ]) {
      const res = await fetch(`${BASE_URL}/api/auth/admin/register/request-otp`, {
        method: 'OPTIONS',
        headers: {
          Origin: origin,
          'Access-Control-Request-Method': 'POST',
          'Access-Control-Request-Headers': 'Content-Type,Authorization'
        }
      });
      assert.equal(res.status, 204);
      assert.equal(res.headers.get('access-control-allow-origin'), origin);
    }
  });

  test('Unauthenticated access to protected endpoints is rejected (401)', async () => {
    for (const path of ['/api/auth/profile', '/api/admin/stats', '/api/admin/users', '/api/applications']) {
      const res = await fetch(`${BASE_URL}${path}`);
      assert.equal(res.status, 401, `${path} must return 401`);
    }
  });

  test('Student registration validation, OTP security, login & profile persistence', async () => {
    // Missing fields & short password
    const badRes = await fetch(`${BASE_URL}/api/auth/register/request-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Stu', email: TEST_STUDENT_EMAIL, phone: '9999999999', password: '123' })
    });
    assert.equal(badRes.status, 400);

    // Valid registration OTP request
    const reqRes = await fetch(`${BASE_URL}/api/auth/register/request-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Audit Student', email: TEST_STUDENT_EMAIL, phone: '+919800000010', password: 'StudentPassword123!' })
    });
    assert.equal(reqRes.status, 200);

    await new Promise((r) => setTimeout(r, 150));
    const otp = extractLastOtp(TEST_STUDENT_EMAIL);
    assert.match(otp || '', /^\d{6}$/);

    // Verify OTP hashes stored instead of plaintext OTP
    const dbText = fs.readFileSync(DB_PATH, 'utf8');
    assert.equal(dbText.includes(`"${otp}"`), false, 'Plaintext OTP must never be persisted');

    // Wrong OTP decrements attempts cleanly
    const wrongRes = await fetch(`${BASE_URL}/api/auth/register/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: TEST_STUDENT_EMAIL, otp: '000000' === otp ? '111111' : '000000' })
    });
    assert.equal(wrongRes.status, 400);
    const wrongJson = await wrongRes.json();
    assert.equal(wrongJson.remainingAttempts, 4);

    // Valid OTP creates account and returns JWT without password
    const verRes = await fetch(`${BASE_URL}/api/auth/register/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: TEST_STUDENT_EMAIL, otp })
    });
    assert.equal(verRes.status, 201);
    const verJson = await verRes.json();
    assert.equal(verJson.user?.role, 'student');
    assert.equal(verJson.user?.password, undefined);
    assert.ok(verJson.token);
    studentToken = verJson.token;

    // Single-use OTP check
    const reuseRes = await fetch(`${BASE_URL}/api/auth/register/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: TEST_STUDENT_EMAIL, otp })
    });
    assert.equal(reuseRes.status, 400);

    // Student role cannot hit admin endpoints (403)
    const forbRes = await fetch(`${BASE_URL}/api/admin/stats`, {
      headers: { Authorization: `Bearer ${studentToken}` }
    });
    assert.equal(forbRes.status, 403);

    // Student profile update
    const profRes = await fetch(`${BASE_URL}/api/auth/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${studentToken}` },
      body: JSON.stringify({ targetCareer: 'Data Scientist', college: 'Audit Institute' })
    });
    assert.equal(profRes.status, 200);
    const profJson = await profRes.json();
    assert.equal(profJson.user?.targetCareer, 'Data Scientist');

    // Invalid password rejected on login
    const badLogin = await fetch(`${BASE_URL}/api/auth/login/request-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: TEST_STUDENT_EMAIL, password: 'WrongPassword!' })
    });
    assert.equal(badLogin.status, 401);
  });

  test('Public admin registration without invitation code, OTP login, XSS guard & Admin CRUD', async () => {
    const missingFields = await fetch(`${BASE_URL}/api/auth/admin/register/request-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Admin', email: TEST_ADMIN_EMAIL })
    });
    assert.equal(missingFields.status, 400);

    const reqRes = await fetch(`${BASE_URL}/api/auth/admin/register/request-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Audit Counselor',
        phone: '+919876543211',
        designation: 'Placement Director',
        organization: 'National Audit College',
        email: TEST_ADMIN_EMAIL,
        password: 'AdminPassword123!'
      })
    });
    assert.equal(reqRes.status, 200);

    await new Promise((r) => setTimeout(r, 150));
    const otp = extractLastOtp(TEST_ADMIN_EMAIL);
    assert.match(otp || '', /^\d{6}$/);

    const verRes = await fetch(`${BASE_URL}/api/auth/register/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: TEST_ADMIN_EMAIL, otp })
    });
    assert.equal(verRes.status, 201);
    const verJson = await verRes.json();
    assert.equal(verJson.user?.role, 'admin');
    adminToken = verJson.token;
    assert.ok(adminToken);

    // XSS javascript: URL must be rejected on opportunity creation
    const xssJob = await fetch(`${BASE_URL}/api/jobs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ title: 'XSS Test', officialUrl: 'javascript:alert(1)' })
    });
    assert.equal(xssJob.status, 400);

    // Valid Job CRUD + delete
    const addJob = await fetch(`${BASE_URL}/api/jobs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        title: 'Audit Backend Engineer',
        company: 'Audit Corp',
        location: 'Remote',
        salary: '12 LPA',
        officialUrl: 'https://careers.example.com/audit'
      })
    });
    assert.equal(addJob.status, 201);
    const addJson = await addJob.json();
    createdJobId = addJson.job.id;

    const searchJobs = await fetch(`${BASE_URL}/api/jobs?search=Audit%20Backend`).then((r) => r.json());
    assert.ok(searchJobs.jobs.some((j) => j.id === createdJobId));

    const delJob = await fetch(`${BASE_URL}/api/jobs/${createdJobId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(delJob.status, 200);
    createdJobId = '';

    // Admin stats accessible
    const statsRes = await fetch(`${BASE_URL}/api/admin/stats`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(statsRes.status, 200);
  });

  test('Demo login works for fixed student and admin sandbox accounts without weakening role guards', async () => {
    const stuDemo = await fetch(`${BASE_URL}/api/auth/demo-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'student' })
    });
    assert.equal(stuDemo.status, 200);
    const stuJson = await stuDemo.json();
    assert.equal(stuJson.demo, true);
    assert.equal(stuJson.user?.email, 'student@email.com');
    assert.equal(stuJson.user?.role, 'student');
    assert.ok(stuJson.token);

    const stuOnAdmin = await fetch(`${BASE_URL}/api/admin/stats`, {
      headers: { Authorization: `Bearer ${stuJson.token}` }
    });
    assert.equal(stuOnAdmin.status, 403);

    const admDemo = await fetch(`${BASE_URL}/api/auth/demo-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'admin' })
    });
    assert.equal(admDemo.status, 200);
    const admJson = await admDemo.json();
    assert.equal(admJson.demo, true);
    assert.equal(admJson.user?.email, 'admin@careerguide.com');
    assert.equal(admJson.user?.role, 'admin');
    assert.ok(admJson.token);

    const admStats = await fetch(`${BASE_URL}/api/admin/stats`, {
      headers: { Authorization: `Bearer ${admJson.token}` }
    });
    assert.equal(admStats.status, 200);

    const badRole = await fetch(`${BASE_URL}/api/auth/demo-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'superadmin' })
    });
    assert.equal(badRole.status, 400);
  });

  test('Brevo HTTPS email sender builds exact API payload, handles errors safely & keeps user error simple', async () => {
    const prevKey = process.env.BREVO_API_KEY;
    const prevSender = process.env.BREVO_SENDER_EMAIL;
    const prevFetch = globalThis.fetch;

    let capturedUrl = '';
    let capturedOpts = null;

    try {
      process.env.BREVO_API_KEY = 'xkeysib-test-value-not-real';
      process.env.BREVO_SENDER_EMAIL = 'verified@careerguide.test';

      globalThis.fetch = async (url, opts) => {
        capturedUrl = url;
        capturedOpts = opts;
        return new Response(JSON.stringify({ messageId: '<brevo-test-123>' }), {
          status: 201,
          headers: { 'content-type': 'application/json' }
        });
      };

      const okRes = await sendOTPEmail('recipient@example.com', '654321', 'registration');
      assert.equal(okRes.sent, true);
      assert.equal(okRes.provider, 'brevo');
      assert.equal(capturedUrl, 'https://api.brevo.com/v3/smtp/email');
      assert.equal(capturedOpts.method, 'POST');
      assert.equal(capturedOpts.headers['api-key'], 'xkeysib-test-value-not-real');
      assert.equal(capturedOpts.headers['content-type'], 'application/json');
      const sentBody = JSON.parse(capturedOpts.body);
      assert.deepEqual(sentBody.sender, {
        name: 'Career Guidance and Information Portal',
        email: 'verified@careerguide.test'
      });
      assert.deepEqual(sentBody.to, [{ email: 'recipient@example.com' }]);
      assert.ok(sentBody.htmlContent.includes('654321'));

      // Non-2xx from Brevo must return sent: false without throwing
      globalThis.fetch = async () =>
        new Response(JSON.stringify({ code: 'unauthorized', message: 'Invalid key' }), { status: 401 });
      const failRes = await sendEmail({ to: 'recipient@example.com', subject: 'Test', htmlContent: '<p>Test</p>' });
      assert.equal(failRes.sent, false);

      // Sample phone OTP extraction (last 6 digits)
      assert.equal(generatePhoneSampleOtp('+91 98691-99880'), '199880');
      assert.equal(generatePhoneSampleOtp('9876543210'), '543210');
      process.env.SAMPLE_PHONE_OTP = 'true';
      assert.equal(resolveOtpCode('+919986919988'), '919988');
      delete process.env.SAMPLE_PHONE_OTP;
    } finally {
      delete process.env.SAMPLE_PHONE_OTP;
      globalThis.fetch = prevFetch;
      if (prevKey === undefined) delete process.env.BREVO_API_KEY;
      else process.env.BREVO_API_KEY = prevKey;
      if (prevSender === undefined) delete process.env.BREVO_SENDER_EMAIL;
      else process.env.BREVO_SENDER_EMAIL = prevSender;
    }
  });

  test('Public catalog, search, notifications & APK version endpoints', async () => {
    const endpoints = [
      '/api/careers',
      '/api/courses?search=Python',
      '/api/scholarships',
      '/api/internships',
      '/api/jobs',
      '/api/notifications',
      '/api/aptitude/questions',
      '/api/website/content',
      '/api/app-versions'
    ];
    for (const ep of endpoints) {
      const res = await fetch(`${BASE_URL}${ep}`);
      assert.equal(res.status, 200, `${ep} failed`);
      const json = await res.json();
      assert.equal(json.success, true);
    }
  });
});
