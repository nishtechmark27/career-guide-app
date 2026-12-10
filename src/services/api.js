import { supabase } from '../utils/supabase';

// Production-ready API service with Cloud Express + Serverless Supabase Fallback

const DEFAULT_PROD_API_URL = 'https://career-guide-api-production.up.railway.app';
const rawEnvApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const API_BASE_URL = import.meta.env.PROD
  ? (/localhost|127\.0\.0\.1/i.test(rawEnvApiUrl) || !rawEnvApiUrl ? DEFAULT_PROD_API_URL : rawEnvApiUrl)
  : (rawEnvApiUrl || 'http://localhost:5000');

const getHeaders = () => {
  const token = localStorage.getItem('cg_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
};

const fetchFast = async (urlOrPath, options = {}, timeoutMs = 3000) => {
  if (!API_BASE_URL) {
    throw new TypeError('No API backend URL configured');
  }
  const fullUrl = urlOrPath.startsWith('http') ? urlOrPath : `${API_BASE_URL}${urlOrPath}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(fullUrl, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
};

const formatSbUser = (sbUser, extra = {}) => ({
  id: sbUser.id,
  name: sbUser.user_metadata?.name || extra.name || sbUser.email?.split('@')[0] || 'Student User',
  email: sbUser.email,
  phone: sbUser.user_metadata?.phone || extra.phone || '',
  role: sbUser.app_metadata?.role === 'admin' ? 'admin' : 'student',
  educationLevel: sbUser.user_metadata?.educationLevel || extra.educationLevel || 'Undergraduate',
  college: sbUser.user_metadata?.college || extra.college || 'University / College',
  stream: sbUser.user_metadata?.stream || extra.stream || 'Computer Science',
  targetCareer: 'AI/ML Engineer',
  skills: ['Problem Solving', 'Communication'],
  joinDate: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
});

const fetchSbCatalog = async (table, idCol, extraMap = (x) => x) => {
  const { data, error } = await supabase.from(table).select('*');
  if (error || !Array.isArray(data)) return null;
  return data
    .filter((row) => row.is_published !== false)
    .map((row) => ({
      ...row,
      id: row[idCol] || row.id,
      officialUrl: row.official_url || row.officialUrl || '',
      workType: row.work_type || row.workType || '',
      pricingType: row.pricing_type || row.pricingType || '',
      targetLevel: row.target_level || row.targetLevel || '',
      roleOverview: row.description || row.about || '',
      isPublished: row.is_published !== false,
      ...extraMap(row)
    }));
};

export const api = {
  // Healthcheck
  async checkHealth() {
    try {
      const res = await fetchFast('/api/health', { headers: getHeaders() });
      if (!res.ok) throw new Error('Network response not ok');
      return await res.json();
    } catch {
      return { status: 'serverless-supabase', client: 'web-mobile' };
    }
  },

  // =========================================================================
  // MANDATORY OTP AUTHENTICATION API
  // =========================================================================

  // Helper for OTP fetch calls with Serverless Supabase Auth fallback when Node API is offline
  async _postAuth(endpoint, payload, fallbackError) {
    let res;
    try {
      res = await fetchFast(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }, 15000);
      localStorage.setItem('cg_mobile_auth_mode', 'express');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || fallbackError);
      if (data.token) localStorage.setItem('cg_token', data.token);
      return data;
    } catch (err) {
      // Only fall back to Supabase Auth on network/timeout failure, never on validation errors
      const isNetworkDown = err?.name === 'AbortError' || err instanceof TypeError || /failed to fetch/i.test(err?.message || '');
      if (!isNetworkDown) throw err;
    }

    const email = String(payload.email || '').trim().toLowerCase();
    localStorage.setItem('cg_mobile_auth_mode', 'supabase');

    if (endpoint === '/api/auth/login/request-otp') {
      const pw = await supabase.auth.signInWithPassword({ email, password: payload.password });
      if (pw.error || !pw.data?.user) throw new Error('Invalid email or password.');
      await supabase.auth.signOut().catch(() => null);
      const otpRes = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
      if (otpRes.error) throw new Error(otpRes.error.message || 'Unable to send login OTP.');
      return { success: true, email, cooldownSeconds: 60 };
    }

    if (endpoint === '/api/auth/register/request-otp') {
      const signRes = await supabase.auth.signUp({
        email,
        password: payload.password,
        options: {
          data: {
            name: payload.name,
            phone: payload.phone,
            educationLevel: payload.educationLevel,
            college: payload.college,
            stream: payload.stream
          }
        }
      });
      if (signRes.error) throw new Error(signRes.error.message || fallbackError);
      sessionStorage.setItem('cg_pending_reg', JSON.stringify(payload));
      // Ensure OTP dispatch if auto-confirm is active
      if (signRes.data?.session) {
        await supabase.auth.signOut().catch(() => null);
        await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } }).catch(() => null);
      }
      return { success: true, email, cooldownSeconds: 60 };
    }

    if (endpoint === '/api/auth/login/verify-otp' || endpoint === '/api/auth/register/verify-otp') {
      const isReg = endpoint.includes('register');
      let vRes = await supabase.auth.verifyOtp({ email, token: payload.otp, type: isReg ? 'signup' : 'email' });
      if (vRes.error && isReg) {
        vRes = await supabase.auth.verifyOtp({ email, token: payload.otp, type: 'email' });
      }
      if (vRes.error || !vRes.data?.session || !vRes.data?.user) {
        throw new Error(vRes.error?.message || 'Invalid or expired OTP code.');
      }
      const pendingExtra = JSON.parse(sessionStorage.getItem('cg_pending_reg') || '{}');
      const formattedUser = formatSbUser(vRes.data.user, pendingExtra);
      sessionStorage.removeItem('cg_pending_reg');
      localStorage.setItem('cg_token', vRes.data.session.access_token);
      await Promise.resolve(
        supabase.from('student_profiles').upsert({
          user_id: vRes.data.user.id,
          full_name: formattedUser.name,
          email: formattedUser.email,
          phone: formattedUser.phone,
          education_level: formattedUser.educationLevel,
          college: formattedUser.college,
          stream: formattedUser.stream
        }, { onConflict: 'email' })
      ).catch(() => null);
      return { success: true, token: vRes.data.session.access_token, user: formattedUser };
    }

    if (endpoint === '/api/auth/resend-otp') {
      const r = payload.purpose === 'registration'
        ? await supabase.auth.resend({ type: 'signup', email })
        : await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
      if (r.error) throw new Error(r.error.message || 'Please wait before resending.');
      return { success: true, cooldownSeconds: 60 };
    }

    throw new Error(fallbackError);
  },

  // Step 1 of Login: validate credentials & request OTP
  async requestLoginOtp(email, password) {
    return this._postAuth('/api/auth/login/request-otp', { email, password }, 'Failed to request login OTP');
  },

  // Step 2 of Login: verify 6-digit OTP & get JWT session
  async verifyLoginOtp(email, otp) {
    return this._postAuth('/api/auth/login/verify-otp', { email, otp }, 'Invalid or expired OTP');
  },

  // Step 1 of Registration: validate details & request OTP
  async requestRegisterOtp(formData) {
    return this._postAuth('/api/auth/register/request-otp', formData, 'Failed to send registration OTP');
  },

  // Step 2 of Registration: verify 6-digit OTP & activate account
  async verifyRegisterOtp(email, otp) {
    return this._postAuth('/api/auth/register/verify-otp', { email, otp }, 'Invalid or expired OTP');
  },

  // Resend OTP with cooldown
  async resendOtp(email, purpose) {
    return this._postAuth('/api/auth/resend-otp', { email, purpose }, 'Failed to resend OTP');
  },

  async getProfile() {
    try {
      const res = await fetchFast('/api/auth/profile', { headers: getHeaders() });
      if (!res.ok) throw new Error('Failed to fetch profile');
      return await res.json();
    } catch {
      return { success: true, user: JSON.parse(localStorage.getItem('cg_user') || '{}') };
    }
  },

  async updateProfile(updates) {
    try {
      const res = await fetchFast('/api/auth/profile', {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(updates)
      });
      if (!res.ok) throw new Error('Profile update failed');
      return await res.json();
    } catch {
      const existing = JSON.parse(localStorage.getItem('cg_user') || '{}');
      const updated = { ...existing, ...updates };
      localStorage.setItem('cg_user', JSON.stringify(updated));
      if (updated.email) {
        await Promise.resolve(
          supabase.from('student_profiles').upsert({
            email: updated.email,
            full_name: updated.name,
            phone: updated.phone,
            education_level: updated.educationLevel,
            college: updated.college,
            stream: updated.stream
          }, { onConflict: 'email' })
        ).catch(() => null);
      }
      return { success: true, user: updated };
    }
  },

  // Careers API
  async getCareers(categoryOrFilters = {}, search = '') {
    try {
      const params = new URLSearchParams();
      if (typeof categoryOrFilters === 'string') {
        if (categoryOrFilters && categoryOrFilters !== 'All') params.append('category', categoryOrFilters);
        if (search) params.append('search', search);
      } else if (categoryOrFilters && typeof categoryOrFilters === 'object') {
        Object.entries(categoryOrFilters).forEach(([k, v]) => {
          if (v && v !== 'All') params.append(k, v);
        });
      }
      const res = await fetchFast(`${API_BASE_URL}/api/careers?${params.toString()}`, { headers: getHeaders() });
      if (!res.ok) throw new Error('Fetch careers failed');
      return await res.json();
    } catch {
      const items = await fetchSbCatalog('careers', 'career_id', (r) => ({
        salaryRange: r.average_salary || '',
        growthRate: r.growth_rate || '',
        matchPercent: r.match_score || 85,
        skills: r.top_skills || []
      }));
      return items ? { success: true, careers: items } : null;
    }
  },

  // Aptitude Evaluate API
  async evaluateAptitude(answers, traitTotals) {
    try {
      const res = await fetchFast(`/api/aptitude/evaluate`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ answers, traitTotals })
      });
      if (!res.ok) throw new Error('Aptitude evaluation failed');
      return await res.json();
    } catch {
      return null;
    }
  },

  // Notifications API
  async getNotifications() {
    try {
      const res = await fetchFast(`${API_BASE_URL}/api/notifications`, { headers: getHeaders() });
      if (!res.ok) throw new Error('Notifications fetch failed');
      return await res.json();
    } catch {
      const items = await fetchSbCatalog('notifications', 'id', (r) => ({
        subtitle: r.message || '',
        badge: r.badge || 'Update',
        badgeType: r.badge_type || 'default',
        actionType: r.action_type || 'info',
        targetId: r.target_id || '',
        read: Boolean(r.is_read)
      }));
      return items ? { success: true, notifications: items } : null;
    }
  },

  async markNotificationRead(id) {
    try {
      const res = await fetchFast(`/api/notifications/${id}/read`, {
        method: 'PUT',
        headers: getHeaders()
      });
      return await res.json();
    } catch {
      return { success: true };
    }
  },

  async markAllNotificationsRead() {
    try {
      const res = await fetchFast(`/api/notifications/read-all`, {
        method: 'PUT',
        headers: getHeaders()
      });
      return await res.json();
    } catch {
      return { success: true };
    }
  },

  // Bookmarks API
  async toggleBookmarkCareer(careerId) {
    try {
      const res = await fetchFast(`/api/bookmarks/career`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ careerId })
      });
      return await res.json();
    } catch {
      return null;
    }
  },

  async toggleBookmarkOpportunity(oppId) {
    try {
      const res = await fetchFast(`/api/bookmarks/opportunity`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ oppId })
      });
      return await res.json();
    } catch {
      return null;
    }
  },

  // Roadmap API
  async getRoadmap(careerId) {
    try {
      const res = await fetchFast(`/api/roadmap/${careerId}`, { headers: getHeaders() });
      if (!res.ok) throw new Error('Roadmap fetch failed');
      return await res.json();
    } catch {
      return null;
    }
  },

  async updateRoadmapStep(careerId, stepId) {
    try {
      const res = await fetchFast(`/api/roadmap/${careerId}/step/${stepId}`, {
        method: 'PUT',
        headers: getHeaders()
      });
      if (!res.ok) throw new Error('Roadmap update step failed');
      return await res.json();
    } catch (err) {
      return { success: false, error: err?.message || 'Unable to update roadmap step.' };
    }
  },

  // Courses API
  async getCourses(filters = {}) {
    try {
      const params = new URLSearchParams(filters);
      const res = await fetchFast(`${API_BASE_URL}/api/courses?${params.toString()}`, { headers: getHeaders() });
      if (!res.ok) throw new Error('Courses fetch failed');
      return await res.json();
    } catch {
      const items = await fetchSbCatalog('courses', 'course_id');
      return items ? { success: true, courses: items } : null;
    }
  },

  async createCourse(data) {
    try {
      const res = await fetchFast(`/api/courses`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data)
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { success: false, error: json.error || `Failed (${res.status})` };
      return json;
    } catch (err) {
      return { success: false, error: err?.message || 'Unable to create course.' };
    }
  },

  async updateCourse(id, data) {
    try {
      const res = await fetchFast(`/api/courses/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(data)
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { success: false, error: json.error || `Failed (${res.status})` };
      return json;
    } catch (err) {
      return { success: false, error: err?.message || 'Unable to update course.' };
    }
  },

  async deleteCourse(id) {
    try {
      const res = await fetchFast(`/api/courses/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { success: false, error: json.error || `Failed (${res.status})` };
      return json;
    } catch (err) {
      return { success: false, error: err?.message || 'Unable to delete course.' };
    }
  },

  // Scholarships API
  async getScholarships(filters = {}) {
    try {
      const params = new URLSearchParams(filters);
      const res = await fetchFast(`${API_BASE_URL}/api/scholarships?${params.toString()}`, { headers: getHeaders() });
      if (!res.ok) throw new Error('Scholarships fetch failed');
      return await res.json();
    } catch {
      const items = await fetchSbCatalog('scholarships', 'scholarship_id');
      return items ? { success: true, scholarships: items } : null;
    }
  },

  async createScholarship(data) {
    try {
      const res = await fetchFast(`/api/scholarships`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data)
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { success: false, error: json.error || `Failed (${res.status})` };
      return json;
    } catch (err) {
      return { success: false, error: err?.message || 'Unable to create scholarship.' };
    }
  },

  async deleteScholarship(id) {
    try {
      const res = await fetchFast(`/api/scholarships/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { success: false, error: json.error || `Failed (${res.status})` };
      return json;
    } catch (err) {
      return { success: false, error: err?.message || 'Unable to delete scholarship.' };
    }
  },

  // Internships API
  async getInternships(filters = {}) {
    try {
      const params = new URLSearchParams(filters);
      const res = await fetchFast(`${API_BASE_URL}/api/internships?${params.toString()}`, { headers: getHeaders() });
      if (!res.ok) throw new Error('Internships fetch failed');
      return await res.json();
    } catch {
      const items = await fetchSbCatalog('internships', 'internship_id');
      return items ? { success: true, internships: items } : null;
    }
  },

  async createInternship(data) {
    try {
      const res = await fetchFast(`/api/internships`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data)
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { success: false, error: json.error || `Failed (${res.status})` };
      return json;
    } catch (err) {
      return { success: false, error: err?.message || 'Unable to create internship.' };
    }
  },

  async deleteInternship(id) {
    try {
      const res = await fetchFast(`/api/internships/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { success: false, error: json.error || `Failed (${res.status})` };
      return json;
    } catch (err) {
      return { success: false, error: err?.message || 'Unable to delete internship.' };
    }
  },

  // Jobs API
  async getJobs(filters = {}) {
    try {
      const params = new URLSearchParams(filters);
      const res = await fetchFast(`${API_BASE_URL}/api/jobs?${params.toString()}`, { headers: getHeaders() });
      if (!res.ok) throw new Error('Jobs fetch failed');
      return await res.json();
    } catch {
      const items = await fetchSbCatalog('placements', 'job_id');
      return items ? { success: true, jobs: items } : null;
    }
  },

  async createJob(data) {
    try {
      const res = await fetchFast(`/api/jobs`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data)
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { success: false, error: json.error || `Failed (${res.status})` };
      return json;
    } catch (err) {
      return { success: false, error: err?.message || 'Unable to create job.' };
    }
  },

  async deleteJob(id) {
    try {
      const res = await fetchFast(`/api/jobs/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { success: false, error: json.error || `Failed (${res.status})` };
      return json;
    } catch (err) {
      return { success: false, error: err?.message || 'Unable to delete job.' };
    }
  },

  // Application Tracking API
  async getApplications() {
    try {
      const res = await fetchFast(`/api/applications`, { headers: getHeaders() });
      if (!res.ok) throw new Error('Applications fetch failed');
      return await res.json();
    } catch {
      return null;
    }
  },

  async createApplication(data) {
    try {
      const res = await fetchFast(`/api/applications`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data)
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { success: false, error: json.error || `Failed (${res.status})` };
      return json;
    } catch (err) {
      return { success: false, error: err?.message || 'Unable to save application.' };
    }
  },

  async updateApplication(id, updates) {
    try {
      const res = await fetchFast(`/api/applications/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(updates)
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { success: false, error: json.error || `Failed (${res.status})` };
      return json;
    } catch (err) {
      return { success: false, error: err?.message || 'Unable to update application.' };
    }
  },

  async deleteApplication(id) {
    try {
      const res = await fetchFast(`/api/applications/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { success: false, error: json.error || `Failed (${res.status})` };
      return json;
    } catch (err) {
      return { success: false, error: err?.message || 'Unable to delete application.' };
    }
  },

  // Reminders API
  async getReminders() {
    try {
      const res = await fetchFast(`/api/reminders`, { headers: getHeaders() });
      if (!res.ok) throw new Error('Reminders fetch failed');
      return await res.json();
    } catch {
      return null;
    }
  },

  async createReminder(data) {
    try {
      const res = await fetchFast(`/api/reminders`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data)
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { success: false, error: json.error || `Failed (${res.status})` };
      return json;
    } catch (err) {
      return { success: false, error: err?.message || 'Unable to create reminder.' };
    }
  },

  async toggleReminder(id) {
    try {
      const res = await fetchFast(`/api/reminders/${id}`, {
        method: 'PUT',
        headers: getHeaders()
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { success: false, error: json.error || `Failed (${res.status})` };
      return json;
    } catch (err) {
      return { success: false, error: err?.message || 'Unable to update reminder.' };
    }
  },

  async deleteReminder(id) {
    try {
      const res = await fetchFast(`/api/reminders/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { success: false, error: json.error || `Failed (${res.status})` };
      return json;
    } catch (err) {
      return { success: false, error: err?.message || 'Unable to delete reminder.' };
    }
  },

  // Feedback API
  async getFeedback() {
    try {
      const res = await fetchFast(`/api/feedback`, { headers: getHeaders() });
      if (!res.ok) throw new Error('Feedback fetch failed');
      return await res.json();
    } catch {
      return null;
    }
  },

  async submitFeedback(data) {
    try {
      const res = await fetchFast(`/api/feedback`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data)
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { success: false, error: json.error || `Failed (${res.status})` };
      return json;
    } catch (err) {
      return { success: false, error: err?.message || 'Unable to submit feedback.' };
    }
  },

  // Admin Dashboard API
  async getAdminStats() {
    try {
      const res = await fetchFast(`/api/admin/stats`, { headers: getHeaders() });
      if (!res.ok) throw new Error('Admin stats fetch failed');
      return await res.json();
    } catch {
      return null;
    }
  },

  async getAdminUsers() {
    try {
      const res = await fetchFast(`/api/admin/users`, { headers: getHeaders() });
      if (!res.ok) throw new Error('Admin users fetch failed');
      return await res.json();
    } catch {
      return null;
    }
  },

  async deleteUser(id) {
    try {
      const res = await fetchFast(`/api/admin/users/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { success: false, error: json.error || `Failed (${res.status})` };
      return json;
    } catch (err) {
      return { success: false, error: err?.message || 'Unable to delete user.' };
    }
  }
};
