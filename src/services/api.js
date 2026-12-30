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
  // MANDATORY OTP AUTHENTICATION API (Backend + Brevo HTTPS Email)
  // =========================================================================

  async _postAuth(endpoint, payload, fallbackError) {
    let res;
    try {
      res = await fetchFast(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }, 20000);
    } catch (firstErr) {
      // In local Vite dev mode, fall back to the deployed Railway API when localhost:5000 is not running
      if (!import.meta.env.PROD && API_BASE_URL !== DEFAULT_PROD_API_URL) {
        try {
          res = await fetchFast(`${DEFAULT_PROD_API_URL}${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          }, 20000);
        } catch (prodErr) {
          const networkErr = new Error(
            prodErr?.name === 'AbortError'
              ? 'Authentication server timed out. Please try again.'
              : 'Could not reach authentication server. Please check your internet connection.'
          );
          networkErr.isNetworkError = true;
          throw networkErr;
        }
      } else {
        const networkErr = new Error(
          firstErr?.name === 'AbortError'
            ? 'Authentication server timed out. Please try again.'
            : 'Could not reach authentication server. Please check your internet connection.'
        );
        networkErr.isNetworkError = true;
        throw networkErr;
      }
    }
    localStorage.setItem('cg_mobile_auth_mode', 'express');
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const isMissingCloudApp = res.status === 404 && /application not found/i.test(data.message || '');
      const err = new Error(isMissingCloudApp ? 'Cloud backend is offline right now.' : (data.error || fallbackError));
      if (isMissingCloudApp) err.isNetworkError = true;
      throw err;
    }
    if (data.token) localStorage.setItem('cg_token', data.token);
    return data;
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

  // Sandbox Demo Login (student@email.com)
  async demoLogin(role = 'student') {
    try {
      return await this._postAuth('/api/auth/demo-login', { role }, 'Demo login failed');
    } catch (err) {
      if (err?.isNetworkError && role === 'student') {
        const demoUser = {
          id: 'usr_1',
          name: 'Aarav Sharma',
          email: 'student@email.com',
          phone: '+91 9876543210',
          educationLevel: 'B.Tech CSE (6th Sem)',
          college: 'National Institute of Technology',
          stream: 'Computer Science & Engineering',
          skills: ['Python', 'Data Structures', 'SQL', 'React', 'Machine Learning'],
          interests: ['Artificial Intelligence', 'Software Systems', 'Cloud Computing'],
          targetCareer: 'AI / Machine Learning Engineer',
          role: 'student',
          isVerified: true,
          isActive: true
        };
        const token = 'demo-offline-student-token';
        localStorage.setItem('cg_token', token);
        localStorage.setItem('cg_mobile_auth_mode', 'demo-offline');
        return { success: true, demo: true, offlineFallback: true, token, user: demoUser };
      }
      throw err;
    }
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
