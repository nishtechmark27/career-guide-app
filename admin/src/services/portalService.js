import { supabase } from '../utils/supabase';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// Supabase PostgrestFilterBuilder implements .then() (not .catch()), so wrap safely as a real Promise
const safeSb = (queryOrPromise) => Promise.resolve(queryOrPromise).catch(() => ({ data: null, error: true }));

export const DEFAULT_APP_VERSION = {
  version: 'v1.0.27',
  apk_url: 'https://github.com/nishtechmark27/career-guide-app/releases/download/v1.0.27/CareerGuide-v1.0.apk',
  ios_url: '',
  release_notes: 'Latest release with mandatory OTP verification and official portals.',
  file_size: '4.11 MB',
  min_android_version: 'Android 7.0 (API 24)+',
  release_date: '2026-12-08',
  is_download_enabled: true,
  is_current: true
};

let ghReleaseCache = { fetchedAt: 0, data: null };
const fetchLatestGithubReleaseClient = async () => {
  if (Date.now() - ghReleaseCache.fetchedAt < 60 * 1000 && ghReleaseCache.data) {
    return ghReleaseCache.data;
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch('https://api.github.com/repos/nishtechmark27/career-guide-app/releases/latest', {
      signal: controller.signal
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

const apiRequest = async (path, options = {}) => {
  const token = getAdminToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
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

    // Even when reading a stale Supabase seed (e.g. v1.0.19), upgrade GitHub-hosted releases to latest live release
    if (!currentVersion.storage_path && String(currentVersion.apk_url || '').includes('github.com/nishtechmark27/career-guide-app')) {
      const latestGh = await fetchLatestGithubReleaseClient();
      if (latestGh) {
        currentVersion = { ...currentVersion, ...latestGh };
      } else if (currentVersion.version === 'v1.0.19') {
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
  // ADMIN AUTHENTICATION (Supabase Auth + Mandatory OTP Backend JWT)
  // ===========================================================================
  async requestAdminOtp(email, password) {
    // Also sign into Supabase Auth if configured with matching admin credentials
    await supabase.auth.signInWithPassword({ email, password }).catch(() => null);
    return apiRequest('/api/auth/login/request-otp', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
  },

  async verifyAdminOtp(email, otp) {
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
    return apiRequest('/api/auth/resend-otp', {
      method: 'POST',
      body: JSON.stringify({ email, purpose })
    });
  },

  async requestProfessionalAdminOtp(payload) {
    return apiRequest('/api/auth/admin/register/request-otp', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async verifyProfessionalAdminOtp(email, otp) {
    const res = await apiRequest('/api/auth/register/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otp })
    });
    if (res.user?.role !== 'admin') {
      throw new Error('Administrator account activation failed.');
    }
    if (res.token) {
      localStorage.setItem('cg_admin_token', res.token);
      localStorage.setItem('cg_admin_user', JSON.stringify(res.user));
    }
    return res;
  },

  async signOutAdmin() {
    localStorage.removeItem('cg_admin_token');
    localStorage.removeItem('cg_admin_user');
    await supabase.auth.signOut().catch(() => null);
  },

  // ===========================================================================
  // ADMIN DASHBOARD OPERATIONS
  // ===========================================================================
  async fetchAdminOverview() {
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
  },

  // Generic Opportunity / Career CRUD (syncs Express + Supabase)
  async saveEntity(entityType, item, isEdit = false) {
    const endpointMap = {
      job: '/api/jobs',
      internship: '/api/internships',
      scholarship: '/api/scholarships',
      course: '/api/courses',
      career: '/api/careers',
      notification: '/api/notifications'
    };
    const sbTableMap = {
      job: 'placements',
      internship: 'internships',
      scholarship: 'scholarships',
      course: 'courses',
      career: 'careers',
      notification: 'notifications'
    };

    const base = endpointMap[entityType];
    const url = isEdit ? `${base}/${item.id}` : base;
    const method = isEdit ? 'PUT' : 'POST';
    const res = await apiRequest(url, { method, body: JSON.stringify(item) });

    // Attempt Supabase sync in parallel when admin session is authenticated
    const sbTable = sbTableMap[entityType];
    if (sbTable) {
      if (entityType === 'job') {
        const row = {
          job_id: res.job?.id || item.id,
          title: item.title,
          company: item.company,
          location: item.location || 'Pan-India',
          salary: item.salary || 'Competitive',
          official_url: item.officialUrl,
          deadline: item.deadline || 'Open',
          eligibility: item.eligibility || item.requirements || '',
          description: item.roleOverview || '',
          is_published: item.isPublished !== false
        };
        await safeSb(supabase.from(sbTable).upsert(row, { onConflict: 'job_id' }));
      } else if (entityType === 'internship') {
        const row = {
          internship_id: res.internship?.id || item.id,
          title: item.title,
          company: item.company,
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
        await safeSb(supabase.from(sbTable).upsert(row, { onConflict: 'internship_id' }));
      } else if (entityType === 'scholarship') {
        const row = {
          scholarship_id: res.scholarship?.id || item.id,
          title: item.title,
          provider: item.provider,
          amount: item.amount,
          deadline: item.deadline || 'Open',
          eligibility: item.eligibility || '',
          category: item.category || 'Government',
          official_url: item.officialUrl,
          is_published: item.isPublished !== false
        };
        await safeSb(supabase.from(sbTable).upsert(row, { onConflict: 'scholarship_id' }));
      } else if (entityType === 'course') {
        const row = {
          course_id: res.course?.id || item.id,
          title: item.title,
          provider: item.provider,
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
        await safeSb(supabase.from(sbTable).upsert(row, { onConflict: 'course_id' }));
      } else if (entityType === 'career') {
        const row = {
          career_id: res.career?.id || item.id,
          title: item.title,
          category: item.category || 'Tech',
          description: item.tagline || item.overview?.description || '',
          average_salary: item.salaryRange || '',
          growth_rate: item.growthRate || '',
          match_score: Number(item.matchPercent) || 85,
          is_published: item.isPublished !== false
        };
        await safeSb(supabase.from(sbTable).upsert(row, { onConflict: 'career_id' }));
      } else if (entityType === 'notification') {
        await safeSb(
          supabase
            .from(sbTable)
            .insert([{ title: item.title, message: item.subtitle, type: item.badge || 'Announcement', is_published: item.isPublished !== false }])
        );
      }
    }

    return res;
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
    const res = await apiRequest(`${endpointMap[entityType]}/${id}`, { method: 'DELETE' });
    return res;
  },

  async updateWebsiteContent(content) {
    await safeSb(supabase.from('website_content').upsert({ ...content, id: 'main' }));
    return apiRequest('/api/website/content', {
      method: 'PUT',
      body: JSON.stringify(content)
    });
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
    await safeSb(supabase.from('app_versions').insert([payload]));
    return apiRequest('/api/app-versions', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async updateAppVersion(id, updates) {
    return apiRequest(`/api/app-versions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  },

  async toggleStudentStatus(id, isActive) {
    return apiRequest(`/api/admin/users/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ isActive })
    });
  },

  async updateApplicationStatus(id, status, notes) {
    return apiRequest(`/api/applications/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status, notes })
    });
  },

  async updateContactStatus(id, status) {
    return apiRequest(`/api/contact/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    });
  },

  async deleteContactMessage(id) {
    return apiRequest(`/api/contact/${id}`, { method: 'DELETE' });
  }
};

export default portalService;
