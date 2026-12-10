import { supabase } from '../utils/supabase';

const DEFAULT_PROD_API = 'https://career-guide-api-production.up.railway.app';
const rawEnvApi = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const API_BASE = import.meta.env.PROD
  ? (/localhost|127\.0\.0\.1/i.test(rawEnvApi) || !rawEnvApi ? DEFAULT_PROD_API : rawEnvApi)
  : (rawEnvApi || 'http://localhost:5000');

// Supabase PostgrestFilterBuilder implements .then() (not .catch()), so wrap safely as a real Promise
const safeSb = (queryOrPromise) => Promise.resolve(queryOrPromise).catch(() => ({ data: null, error: true }));

export const DEFAULT_APP_VERSION = {
  version: 'v1.0.36',
  apk_url: 'https://github.com/nishtechmark27/career-guide-app/releases/latest/download/CareerGuide-v1.0.apk',
  ios_url: '',
  release_notes: 'Latest release with mandatory OTP verification and official portals.',
  file_size: '4.11 MB',
  min_android_version: 'Android 7.0 (API 24)+',
  release_date: '2026-12-10',
  is_download_enabled: true,
  is_current: true
};

const parsePatchVersion = (tag) => {
  const match = String(tag || '').match(/(\d+)\s*$/);
  return match ? Number(match[1]) : 0;
};

let ghReleaseCache = { fetchedAt: 0, data: null };
const fetchLatestGithubReleaseClient = async () => {
  if (Date.now() - ghReleaseCache.fetchedAt < 60 * 1000 && ghReleaseCache.data) {
    return ghReleaseCache.data;
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch('https://api.github.com/repos/nishtechmark27/career-guide-app/releases/latest', {
      signal: controller.signal,
      headers: { Accept: 'application/vnd.github+json' }
    });
    clearTimeout(timer);
    if (!res.ok) return ghReleaseCache.data;
    const rel = await res.json();
    const apkAsset = (rel.assets || []).find((a) => a.name.toLowerCase().endsWith('.apk'));
    if (rel?.tag_name && apkAsset?.browser_download_url) {
      ghReleaseCache = {
        fetchedAt: Date.now(),
        data: {
          version: rel.tag_name,
          apk_url: apkAsset.browser_download_url,
          file_size: `${(apkAsset.size / (1024 * 1024)).toFixed(2)} MB`,
          release_date: (rel.published_at || new Date().toISOString()).split('T')[0]
        }
      };
      return ghReleaseCache.data;
    }
  } catch {
    // Ignore offline / rate limit errors cleanly
  }
  return ghReleaseCache.data;
};

const getAdminToken = () => localStorage.getItem('cg_admin_token') || '';
const getAuthMode = () => localStorage.getItem('cg_admin_auth_mode') || 'express';

const apiRequest = async (path, options = {}) => {
  if (!API_BASE) {
    const err = new Error('Backend API URL is not configured.');
    err.isOffline = true;
    throw err;
  }
  const token = getAdminToken();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token && !token.includes('.') ? {} : token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {})
      }
    });
  } catch (networkErr) {
    const isTimeout = networkErr?.name === 'AbortError';
    const err = new Error(
      isTimeout
        ? 'Backend server timed out while processing your request. Please try again.'
        : 'Backend unavailable. Could not connect to the server right now.'
    );
    err.isOffline = true;
    throw err;
  } finally {
    clearTimeout(timer);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || data.message || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
};

const SUPABASE_TABLE_MAP = {
  job: { table: 'placements', idCol: 'job_id' },
  internship: { table: 'internships', idCol: 'internship_id' },
  scholarship: { table: 'scholarships', idCol: 'scholarship_id' },
  course: { table: 'courses', idCol: 'course_id' },
  career: { table: 'careers', idCol: 'career_id' },
  notification: { table: 'notifications', idCol: 'id' }
};

const buildSupabaseEntityRow = (entityType, item, resolvedId) => {
  const id = resolvedId || item.id;
  if (entityType === 'job') {
    return {
      job_id: id,
      title: item.title,
      company: item.company || '',
      location: item.location || 'Pan-India',
      salary: item.salary || 'Competitive',
      official_url: item.officialUrl,
      deadline: item.deadline || 'Open',
      eligibility: item.eligibility || item.requirements || '',
      description: item.roleOverview || '',
      is_published: item.isPublished !== false
    };
  }
  if (entityType === 'internship') {
    return {
      internship_id: id,
      title: item.title,
      company: item.company || '',
      sector: item.sector || 'Private',
      work_type: item.workType || 'Remote',
      location: item.location || 'Remote',
      stipend: item.stipend || 'Paid',
      duration: item.duration || '3 months',
      deadline: item.deadline || 'Open',
      about: item.roleOverview || '',
      official_url: item.officialUrl,
      is_published: item.isPublished !== false
    };
  }
  if (entityType === 'scholarship') {
    return {
      scholarship_id: id,
      title: item.title,
      provider: item.provider || '',
      amount: item.amount || '',
      deadline: item.deadline || 'Open',
      eligibility: item.eligibility || '',
      category: item.category || 'Government',
      official_url: item.officialUrl,
      is_published: item.isPublished !== false
    };
  }
  if (entityType === 'course') {
    return {
      course_id: id,
      title: item.title,
      provider: item.provider || '',
      instructor: item.instructor || '',
      category: item.category || 'Computer Science',
      level: item.level || 'Beginner',
      pricing_type: item.pricingType || 'Free',
      fees: item.fees || 'Free',
      duration: item.duration || 'Self-paced',
      about: item.about || '',
      official_url: item.officialUrl,
      is_published: item.isPublished !== false
    };
  }
  if (entityType === 'career') {
    return {
      career_id: id,
      title: item.title,
      category: item.category || 'Tech',
      description: item.tagline || item.overview?.description || '',
      average_salary: item.salaryRange || '',
      growth_rate: item.growthRate || '',
      match_score: Number(item.matchPercent) || 85,
      is_published: item.isPublished !== false
    };
  }
  return {
    title: item.title,
    message: item.subtitle || item.message || '',
    type: item.actionType || 'info',
    badge: item.badge || 'Announcement',
    is_published: item.isPublished !== false
  };
};

const verifyAdminInSupabase = async (user) => {
  if (user?.app_metadata?.role === 'admin' || user?.app_metadata?.role === 'super_admin') return true;
  const { data } = await safeSb(
    supabase.from('admin_users').select('id, is_active').eq('email', user?.email).eq('is_active', true).maybeSingle()
  );
  return Boolean(data?.id);
};

// Normalize fields between Supabase snake_case & Express camelCase
const normalizeItem = (item, idField) => ({
  ...item,
  id: item[idField] || item.id,
  officialUrl: item.officialUrl || item.official_url || '',
  workType: item.workType || item.work_type || '',
  pricingType: item.pricingType || item.pricing_type || '',
  targetLevel: item.targetLevel || item.target_level || '',
  roleOverview: item.roleOverview || item.description || item.about || '',
  isPublished: item.isPublished !== false && item.is_published !== false
});

export const DEFAULT_WEBSITE_CONTENT = {
  id: 'main',
  announcement_banner: 'Admissions & 2026 Scholarship Applications are now open across verified official portals.',
  hero_heading: 'Discover Your Path. Build Your Future.',
  hero_description: 'Your journey towards the right career starts here. Explore opportunities, discover scholarships, find internships, and access career guidance in one place.',
  about_intro: 'Career Guidance and Information Portal is an integrated student mentorship, assessment, and verified opportunity discovery platform built to connect learners with authentic opportunities.',
  about_purpose: 'To replace fragmented, outdated portals with verified jobs, internships, scholarships, courses, and structured roadmaps in one intuitive experience.',
  about_mission: 'Empower every student with clear career intelligence, personalized aptitude guidance, and direct access to official application portals.',
  about_vision: 'A future where every learner transitions confidently from education to meaningful, high-impact careers.',
  student_benefits: [
    'Verified Official Application Links',
    'AI-Matched Career Roadmaps',
    'Real-Time Scholarship & Deadline Alerts',
    'Free & Certified Course Discovery'
  ],
  features_list: [
    { key: 'career', title: 'Career Exploration', description: 'Explore salary bands, demand growth, and skill breakdowns across technology, healthcare, design, and business.' },
    { key: 'aptitude', title: 'Aptitude Assessment', description: 'Take structured assessments evaluating logical, quantitative, verbal, and technical problem-solving.' },
    { key: 'jobs', title: 'Job Opportunities', description: 'Browse graduate placements and connect directly to official company career portals.' },
    { key: 'internships', title: 'Internship Discovery', description: 'Find government and corporate internships with clear stipends, durations, and remote/hybrid filters.' },
    { key: 'scholarships', title: 'Scholarship Discovery', description: 'Discover merit and need-based national scholarships with eligibility checklists and deadlines.' },
    { key: 'courses', title: 'Course Discovery', description: 'Access free and certified top-rated programs from Harvard, IIT NPTEL, Coursera, and Google.' },
    { key: 'recommendations', title: 'Career Recommendations', description: 'Receive AI career match scores aligned with your profile, interests, and assessment answers.' },
    { key: 'notifications', title: 'Notifications', description: 'Stay ahead of closing deadlines, roadmap milestones, and newly published opportunities.' }
  ],
  contact_email: 'support@careerguideportal.org',
  contact_phone: '+91 800-123-4567',
  contact_address: 'Innovation Hub, Academic Technology Campus, Bengaluru, India',
  footer_tagline: 'Empowering students with verified career roadmaps, assessments, scholarships, internships, and placement opportunities.',
  social_links: {
    github: 'https://github.com/nishtechmark27/career-guide-app',
    linkedin: 'https://www.linkedin.com',
    twitter: 'https://x.com',
    youtube: 'https://www.youtube.com'
  }
};

export const portalService = {
  // ===========================================================================
  // PUBLIC CATALOG & WEBSITE DATA (Supabase + Express Hybrid Sync)
  // ===========================================================================
  async fetchPublicCatalog({ includeUnpublished = false } = {}) {
    const querySuffix = includeUnpublished ? '?includeUnpublished=true' : '';
    const [apiJobs, apiInterns, apiSchols, apiCourses, apiCareers, apiNotifs, apiCms, apiVers] = await Promise.all([
      apiRequest(`/api/jobs${querySuffix}`).catch(() => null),
      apiRequest(`/api/internships${querySuffix}`).catch(() => null),
      apiRequest(`/api/scholarships${querySuffix}`).catch(() => null),
      apiRequest(`/api/courses${querySuffix}`).catch(() => null),
      apiRequest(`/api/careers${querySuffix}`).catch(() => null),
      apiRequest(`/api/notifications${querySuffix}`).catch(() => null),
      apiRequest('/api/website/content').catch(() => null),
      apiRequest('/api/app-versions').catch(() => null)
    ]);

    // Also inspect live Supabase tables so direct Supabase edits reflect automatically
    const [sbJobs, sbInterns, sbSchols, sbCourses, sbCareers, sbNotifs, sbCms, sbVers] = await Promise.all([
      safeSb(supabase.from('placements').select('*')),
      safeSb(supabase.from('internships').select('*')),
      safeSb(supabase.from('scholarships').select('*')),
      safeSb(supabase.from('courses').select('*')),
      safeSb(supabase.from('careers').select('*')),
      safeSb(supabase.from('notifications').select('*')),
      safeSb(supabase.from('website_content').select('*').eq('id', 'main').maybeSingle()),
      safeSb(supabase.from('app_versions').select('*').order('created_at', { ascending: false }))
    ]);

    const mergeList = (apiList, sbList, idField) => {
      const base = (apiList || []).map((item) => normalizeItem(item, idField));
      if (!Array.isArray(sbList) || sbList.length === 0) return base;
      const map = new Map(base.map((i) => [i.id, i]));
      sbList.forEach((row) => {
        const norm = normalizeItem(row, idField);
        if (!map.has(norm.id)) map.set(norm.id, norm);
      });
      const result = Array.from(map.values());
      return includeUnpublished ? result : result.filter((i) => i.isPublished !== false);
    };

    let currentVersion =
      apiVers?.current ||
      (sbVers?.data || []).find((v) => v.is_current) ||
      sbVers?.data?.[0] ||
      DEFAULT_APP_VERSION;

    // Even when reading a stale Supabase seed, upgrade GitHub-hosted releases to latest live release
    if (!currentVersion.storage_path && String(currentVersion.apk_url || '').includes('github.com/nishtechmark27/career-guide-app')) {
      const latestGh = await fetchLatestGithubReleaseClient();
      if (latestGh && parsePatchVersion(latestGh.version) >= parsePatchVersion(currentVersion.version)) {
        currentVersion = { ...currentVersion, ...latestGh };
      } else if (parsePatchVersion(currentVersion.version) < parsePatchVersion(DEFAULT_APP_VERSION.version)) {
        currentVersion = { ...currentVersion, ...DEFAULT_APP_VERSION };
      }
    }

    return {
      jobs: mergeList(apiJobs?.jobs, sbJobs?.data, 'job_id'),
      internships: mergeList(apiInterns?.internships, sbInterns?.data, 'internship_id'),
      scholarships: mergeList(apiSchols?.scholarships, sbSchols?.data, 'scholarship_id'),
      courses: mergeList(apiCourses?.courses, sbCourses?.data, 'course_id'),
      careers: mergeList(apiCareers?.careers, sbCareers?.data, 'career_id'),
      notifications: mergeList(apiNotifs?.notifications, sbNotifs?.data, 'id'),
      websiteContent: { ...DEFAULT_WEBSITE_CONTENT, ...(sbCms?.data || {}), ...(apiCms?.content || {}) },
      currentAppVersion: currentVersion,
      appVersions: apiVers?.versions?.length ? apiVers.versions : (sbVers?.data || [currentVersion]),
      supabaseConnected: !sbCourses?.error
    };
  },

  // Subscribe to live catalog sync (focus/visibility + optional Supabase Realtime WebSocket)
  subscribeRealtime(onUpdate) {
    const intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') onUpdate();
    }, 20000);

    const onFocus = () => onUpdate();
    window.addEventListener('focus', onFocus);

    let channel = null;
    if (import.meta.env.VITE_ENABLE_SUPABASE_REALTIME === 'true') {
      channel = supabase
        .channel('portal-live-sync')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'placements' }, onUpdate)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'internships' }, onUpdate)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'scholarships' }, onUpdate)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'courses' }, onUpdate)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'careers' }, onUpdate)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, onUpdate)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'website_content' }, onUpdate)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'app_versions' }, onUpdate)
        .subscribe((status) => {
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            supabase.removeChannel(channel);
          }
        });
    }

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('focus', onFocus);
      if (channel) supabase.removeChannel(channel);
    };
  },

  // Public contact message submission
  async submitContactMessage(payload) {
    // Save to both Supabase & Express Backend cleanly
    await safeSb(supabase.from('contact_messages').insert([payload]));
    return apiRequest('/api/contact', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  // ===========================================================================
  // ADMIN AUTHENTICATION (Express JWT OR Serverless Supabase Auth + Email OTP)
  // ===========================================================================
  async requestAdminOtp(email, password) {
    try {
      const res = await apiRequest('/api/auth/login/request-otp', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      localStorage.setItem('cg_admin_auth_mode', 'express');
      await supabase.auth.signInWithPassword({ email, password }).catch(() => null);
      return res;
    } catch (err) {
      if (!err.isOffline) throw err;
      // Serverless Supabase Auth fallback when local Node backend is stopped
      const pwRes = await supabase.auth.signInWithPassword({ email, password });
      if (pwRes.error || !pwRes.data?.user) {
        throw new Error('Invalid administrator email or password.');
      }
      const isAdmin = await verifyAdminInSupabase(pwRes.data.user);
      await supabase.auth.signOut().catch(() => null);
      if (!isAdmin) {
        throw new Error('Access denied: Administrator privileges are required.');
      }
      const otpRes = await supabase.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: false }
      });
      if (otpRes.error) {
        throw new Error(otpRes.error.message || 'Unable to send verification OTP via Supabase.');
      }
      localStorage.setItem('cg_admin_auth_mode', 'supabase');
      return {
        success: true,
        email,
        emailSent: true,
        deliveryChannel: 'supabase',
        cooldownSeconds: 60
      };
    }
  },

  async verifyAdminOtp(email, otp) {
    if (getAuthMode() === 'supabase') {
      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token: otp,
        type: 'email'
      });
      if (error || !data?.session || !data?.user) {
        throw new Error(error?.message || 'Invalid or expired OTP code.');
      }
      const isAdmin = await verifyAdminInSupabase(data.user);
      if (!isAdmin) {
        await supabase.auth.signOut().catch(() => null);
        throw new Error('Access denied: Administrator privileges are required.');
      }
      const formattedUser = {
        id: data.user.id,
        name: data.user.user_metadata?.name || 'Platform Administrator',
        email: data.user.email,
        role: 'admin'
      };
      localStorage.setItem('cg_admin_token', data.session.access_token);
      localStorage.setItem('cg_admin_user', JSON.stringify(formattedUser));
      return { success: true, token: data.session.access_token, user: formattedUser };
    }

    const res = await apiRequest('/api/auth/login/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otp })
    });
    if (res.user?.role !== 'admin') {
      throw new Error('Access denied: Administrator privileges are required.');
    }
    if (res.token) {
      localStorage.setItem('cg_admin_token', res.token);
      localStorage.setItem('cg_admin_user', JSON.stringify(res.user));
    }
    return res;
  },

  async resendAdminOtp(email, purpose = 'login') {
    if (getAuthMode() === 'supabase') {
      const { error } = await supabase.auth.signInWithOtp({ email });
      if (error) throw new Error(error.message || 'Please wait before requesting a new OTP.');
      return { success: true, cooldownSeconds: 60, emailSent: true, deliveryChannel: 'supabase' };
    }
    return apiRequest('/api/auth/resend-otp', {
      method: 'POST',
      body: JSON.stringify({ email, purpose })
    });
  },

  async requestProfessionalAdminOtp(payload) {
    const res = await apiRequest('/api/auth/admin/register/request-otp', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    localStorage.setItem('cg_admin_auth_mode', 'express');
    return res;
  },

  async verifyProfessionalAdminOtp(email, otp) {
    const res = await apiRequest('/api/auth/register/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otp })
    });
    if (res.user?.role !== 'admin') {
      throw new Error('Administrator account activation failed.');
    }
    localStorage.setItem('cg_admin_auth_mode', 'express');
    if (res.token) {
      localStorage.setItem('cg_admin_token', res.token);
      localStorage.setItem('cg_admin_user', JSON.stringify(res.user));
    }
    return res;
  },

  async signOutAdmin() {
    localStorage.removeItem('cg_admin_token');
    localStorage.removeItem('cg_admin_user');
    localStorage.removeItem('cg_admin_auth_mode');
    await supabase.auth.signOut().catch(() => null);
  },

  // ===========================================================================
  // ADMIN DASHBOARD OPERATIONS (Express + Serverless Supabase Fallback)
  // ===========================================================================
  async fetchAdminOverview() {
    try {
      const [statsRes, usersRes, appsRes, logsRes, msgsRes] = await Promise.all([
        apiRequest('/api/admin/stats'),
        apiRequest('/api/admin/users'),
        apiRequest('/api/applications'),
        apiRequest('/api/admin/activity-logs'),
        apiRequest('/api/contact')
      ]);
      return {
        stats: statsRes.stats,
        users: usersRes.users || [],
        applications: appsRes.applications || [],
        logs: logsRes.logs || [],
        contactMessages: msgsRes.messages || []
      };
    } catch (err) {
      if (!err.isOffline) throw err;
      const [stuRes, appsRes, logsRes, msgsRes] = await Promise.all([
        safeSb(supabase.from('student_profiles').select('*').order('created_at', { ascending: false })),
        safeSb(supabase.from('applications').select('*').order('created_at', { ascending: false })),
        safeSb(supabase.from('admin_activity_logs').select('*').order('created_at', { ascending: false }).limit(50)),
        safeSb(supabase.from('contact_messages').select('*').order('created_at', { ascending: false }))
      ]);
      const users = (stuRes?.data || []).map((u) => ({
        id: u.id,
        name: u.full_name || u.name || 'Student',
        email: u.email,
        role: 'student',
        isActive: u.is_active !== false,
        stream: u.stream || u.branch || 'General',
        educationLevel: u.education_level || 'Undergraduate',
        joinDate: (u.created_at || '').split('T')[0]
      }));
      return {
        stats: {
          totalUsers: users.length,
          totalApplications: (appsRes?.data || []).length,
          databaseStatus: 'Supabase Cloud (Serverless)',
          verifiedLinksRatio: '100% Verified Official'
        },
        users,
        applications: appsRes?.data || [],
        logs: logsRes?.data || [],
        contactMessages: msgsRes?.data || []
      };
    }
  },

  // Generic Opportunity / Career CRUD (syncs Express + Supabase, or runs serverless on Supabase)
  async saveEntity(entityType, item, isEdit = false) {
    const endpointMap = {
      job: '/api/jobs',
      internship: '/api/internships',
      scholarship: '/api/scholarships',
      course: '/api/courses',
      career: '/api/careers',
      notification: '/api/notifications'
    };
    const meta = SUPABASE_TABLE_MAP[entityType];
    const generatedId = item.id || `${entityType}-${Date.now()}`;
    const sbRow = buildSupabaseEntityRow(entityType, item, generatedId);

    try {
      const base = endpointMap[entityType];
      const url = isEdit ? `${base}/${item.id}` : base;
      const method = isEdit ? 'PUT' : 'POST';
      const res = await apiRequest(url, { method, body: JSON.stringify(item) });

      if (meta) {
        const resEntity = res.job || res.internship || res.scholarship || res.course || res.career;
        const syncRow = buildSupabaseEntityRow(entityType, item, resEntity?.id || generatedId);
        if (entityType === 'notification') {
          await safeSb(supabase.from(meta.table).insert([syncRow]));
        } else {
          await safeSb(supabase.from(meta.table).upsert(syncRow, { onConflict: meta.idCol }));
        }
      }
      return res;
    } catch (err) {
      if (!err.isOffline || !meta) throw err;
      if (entityType === 'notification') {
        const op = isEdit
          ? supabase.from(meta.table).update(sbRow).eq('id', item.id).select()
          : supabase.from(meta.table).insert([sbRow]).select();
        const { data, error } = await op;
        if (error) throw new Error(error.message);
        return { success: true, notification: data?.[0] || sbRow };
      }
      const { data, error } = await supabase
        .from(meta.table)
        .upsert(sbRow, { onConflict: meta.idCol })
        .select();
      if (error) throw new Error(error.message);
      return { success: true, [entityType]: data?.[0] || sbRow };
    }
  },

  async deleteEntity(entityType, id) {
    const endpointMap = {
      job: '/api/jobs',
      internship: '/api/internships',
      scholarship: '/api/scholarships',
      course: '/api/courses',
      career: '/api/careers',
      notification: '/api/notifications'
    };
    const meta = SUPABASE_TABLE_MAP[entityType];
    try {
      const res = await apiRequest(`${endpointMap[entityType]}/${id}`, { method: 'DELETE' });
      if (meta) {
        await safeSb(supabase.from(meta.table).delete().eq(meta.idCol, id));
      }
      return res;
    } catch (err) {
      if (!err.isOffline || !meta) throw err;
      const { error } = await supabase.from(meta.table).delete().eq(meta.idCol, id);
      if (error) throw new Error(error.message);
      return { success: true };
    }
  },

  async updateWebsiteContent(content) {
    const cleanRow = { ...content, id: 'main', updated_at: new Date().toISOString() };
    try {
      await safeSb(supabase.from('website_content').upsert(cleanRow, { onConflict: 'id' }));
      return await apiRequest('/api/website/content', {
        method: 'PUT',
        body: JSON.stringify(content)
      });
    } catch (err) {
      if (!err.isOffline) throw err;
      const { data, error } = await supabase.from('website_content').upsert(cleanRow, { onConflict: 'id' }).select();
      if (error) throw new Error(error.message);
      return { success: true, content: data?.[0] || cleanRow };
    }
  },

  async uploadApkToSupabase(file, version) {
    const safeName = `CareerGuide-${version.replace(/[^a-zA-Z0-9._-]/g, '_')}-${Date.now()}.apk`;
    const { data, error } = await supabase.storage
      .from('apks')
      .upload(safeName, file, {
        cacheControl: '3600',
        upsert: true,
        contentType: 'application/vnd.android.package-archive'
      });
    if (error) {
      throw new Error(`Supabase Storage upload failed: ${error.message}`);
    }
    const { data: pubData } = supabase.storage.from('apks').getPublicUrl(data.path);
    return { apkUrl: pubData.publicUrl, storagePath: data.path };
  },

  async publishAppVersion(payload) {
    try {
      await safeSb(supabase.from('app_versions').insert([payload]));
      return await apiRequest('/api/app-versions', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    } catch (err) {
      if (!err.isOffline) throw err;
      if (payload.is_current !== false) {
        await safeSb(supabase.from('app_versions').update({ is_current: false }).eq('is_current', true));
      }
      const { data, error } = await supabase.from('app_versions').insert([payload]).select();
      if (error) throw new Error(error.message);
      return { success: true, version: data?.[0] || payload, current: data?.[0] || payload };
    }
  },

  async updateAppVersion(id, updates) {
    try {
      return await apiRequest(`/api/app-versions/${id}`, {
        method: 'PUT',
        body: JSON.stringify(updates)
      });
    } catch (err) {
      if (!err.isOffline) throw err;
      const { data, error } = await supabase.from('app_versions').update(updates).eq('id', id).select();
      if (error) throw new Error(error.message);
      return { success: true, version: data?.[0] };
    }
  },

  async toggleStudentStatus(id, isActive) {
    try {
      return await apiRequest(`/api/admin/users/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ isActive })
      });
    } catch (err) {
      if (!err.isOffline) throw err;
      const { error } = await supabase.from('student_profiles').update({ is_active: isActive }).eq('id', id);
      if (error) throw new Error(error.message);
      return { success: true };
    }
  },

  async updateApplicationStatus(id, status, notes) {
    try {
      return await apiRequest(`/api/applications/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status, notes })
      });
    } catch (err) {
      if (!err.isOffline) throw err;
      const { error } = await supabase.from('applications').update({ status, notes }).eq('id', id);
      if (error) throw new Error(error.message);
      return { success: true };
    }
  },

  async updateContactStatus(id, status) {
    try {
      return await apiRequest(`/api/contact/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status })
      });
    } catch (err) {
      if (!err.isOffline) throw err;
      const { error } = await supabase.from('contact_messages').update({ status }).eq('id', id);
      if (error) throw new Error(error.message);
      return { success: true };
    }
  },

  async deleteContactMessage(id) {
    try {
      return await apiRequest(`/api/contact/${id}`, { method: 'DELETE' });
    } catch (err) {
      if (!err.isOffline) throw err;
      const { error } = await supabase.from('contact_messages').delete().eq('id', id);
      if (error) throw new Error(error.message);
      return { success: true };
    }
  }
};

export default portalService;
