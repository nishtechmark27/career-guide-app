// Production-ready API service with Cloud Backend & Offline-First Android fallback

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getHeaders = () => {
  const token = localStorage.getItem('cg_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
};

export const api = {
  // Healthcheck
  async checkHealth() {
    try {
      const res = await fetch(`${API_BASE_URL}/api/health`, { headers: getHeaders() });
      if (!res.ok) throw new Error('Network response not ok');
      return await res.json();
    } catch (err) {
      return { status: 'offline-mode', client: 'native-android' };
    }
  },

  // =========================================================================
  // MANDATORY OTP AUTHENTICATION API
  // =========================================================================

  // Step 1 of Login: validate credentials & request OTP
  async requestLoginOtp(email, password) {
    const res = await fetch(`${API_BASE_URL}/api/auth/login/request-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to request login OTP');
    return data;
  },

  // Step 2 of Login: verify 6-digit OTP & get JWT session
  async verifyLoginOtp(email, otp) {
    const res = await fetch(`${API_BASE_URL}/api/auth/login/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Invalid or expired OTP');
    if (data.token) localStorage.setItem('cg_token', data.token);
    return data;
  },

  // Step 1 of Registration: validate details & request OTP
  async requestRegisterOtp(formData) {
    const res = await fetch(`${API_BASE_URL}/api/auth/register/request-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to send registration OTP');
    return data;
  },

  // Step 2 of Registration: verify 6-digit OTP & activate account
  async verifyRegisterOtp(email, otp) {
    const res = await fetch(`${API_BASE_URL}/api/auth/register/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Invalid or expired OTP');
    if (data.token) localStorage.setItem('cg_token', data.token);
    return data;
  },

  // Resend OTP with cooldown
  async resendOtp(email, purpose) {
    const res = await fetch(`${API_BASE_URL}/api/auth/resend-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, purpose })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to resend OTP');
    return data;
  },

  async getProfile() {
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/profile`, { headers: getHeaders() });
      if (!res.ok) throw new Error('Failed to fetch profile');
      return await res.json();
    } catch (err) {
      return { success: true, user: JSON.parse(localStorage.getItem('cg_user') || '{}') };
    }
  },

  async updateProfile(updates) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/profile`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(updates)
      });
      if (!res.ok) throw new Error('Profile update failed');
      return await res.json();
    } catch (err) {
      const existing = JSON.parse(localStorage.getItem('cg_user') || '{}');
      const updated = { ...existing, ...updates };
      localStorage.setItem('cg_user', JSON.stringify(updated));
      return { success: true, user: updated };
    }
  },

  // Careers API
  async getCareers(category = '', search = '') {
    try {
      const params = new URLSearchParams();
      if (category && category !== 'All') params.append('category', category);
      if (search) params.append('search', search);
      const res = await fetch(`${API_BASE_URL}/api/careers?${params.toString()}`, { headers: getHeaders() });
      if (!res.ok) throw new Error('Fetch careers failed');
      return await res.json();
    } catch (err) {
      return null; // Signals context to use local seed data
    }
  },

  // Roadmap API
  async getRoadmap(careerId) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/roadmap/${careerId}`, { headers: getHeaders() });
      if (!res.ok) throw new Error('Roadmap fetch failed');
      return await res.json();
    } catch (err) {
      return null;
    }
  },

  async updateRoadmapStep(careerId, stepId) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/roadmap/${careerId}/step/${stepId}`, {
        method: 'PUT',
        headers: getHeaders()
      });
      if (!res.ok) throw new Error('Roadmap update step failed');
      return await res.json();
    } catch (err) {
      return { success: true };
    }
  },

  // Courses API
  async getCourses(filters = {}) {
    try {
      const params = new URLSearchParams(filters);
      const res = await fetch(`${API_BASE_URL}/api/courses?${params.toString()}`, { headers: getHeaders() });
      if (!res.ok) throw new Error('Courses fetch failed');
      return await res.json();
    } catch (err) {
      return null;
    }
  },

  async createCourse(data) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/courses`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (err) {
      return { success: true, course: { id: `course-${Date.now()}`, ...data } };
    }
  },

  async updateCourse(id, data) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/courses/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (err) {
      return { success: true };
    }
  },

  async deleteCourse(id) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/courses/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      return await res.json();
    } catch (err) {
      return { success: true };
    }
  },

  // Scholarships API
  async getScholarships(filters = {}) {
    try {
      const params = new URLSearchParams(filters);
      const res = await fetch(`${API_BASE_URL}/api/scholarships?${params.toString()}`, { headers: getHeaders() });
      if (!res.ok) throw new Error('Scholarships fetch failed');
      return await res.json();
    } catch (err) {
      return null;
    }
  },

  async createScholarship(data) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/scholarships`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (err) {
      return { success: true, scholarship: { id: `sch-${Date.now()}`, ...data } };
    }
  },

  async deleteScholarship(id) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/scholarships/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      return await res.json();
    } catch (err) {
      return { success: true };
    }
  },

  // Internships API
  async getInternships(filters = {}) {
    try {
      const params = new URLSearchParams(filters);
      const res = await fetch(`${API_BASE_URL}/api/internships?${params.toString()}`, { headers: getHeaders() });
      if (!res.ok) throw new Error('Internships fetch failed');
      return await res.json();
    } catch (err) {
      return null;
    }
  },

  async createInternship(data) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/internships`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (err) {
      return { success: true, internship: { id: `intern-${Date.now()}`, ...data } };
    }
  },

  async deleteInternship(id) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/internships/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      return await res.json();
    } catch (err) {
      return { success: true };
    }
  },

  // Jobs API
  async getJobs(filters = {}) {
    try {
      const params = new URLSearchParams(filters);
      const res = await fetch(`${API_BASE_URL}/api/jobs?${params.toString()}`, { headers: getHeaders() });
      if (!res.ok) throw new Error('Jobs fetch failed');
      return await res.json();
    } catch (err) {
      return null;
    }
  },

  async createJob(data) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/jobs`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (err) {
      return { success: true, job: { id: `job-${Date.now()}`, ...data } };
    }
  },

  async deleteJob(id) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/jobs/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      return await res.json();
    } catch (err) {
      return { success: true };
    }
  },

  // Application Tracking API
  async getApplications() {
    try {
      const res = await fetch(`${API_BASE_URL}/api/applications`, { headers: getHeaders() });
      if (!res.ok) throw new Error('Applications fetch failed');
      return await res.json();
    } catch (err) {
      return null;
    }
  },

  async createApplication(data) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/applications`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (err) {
      return { success: true, application: { id: `app_${Date.now()}`, ...data } };
    }
  },

  async updateApplication(id, updates) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/applications/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(updates)
      });
      return await res.json();
    } catch (err) {
      return { success: true };
    }
  },

  async deleteApplication(id) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/applications/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      return await res.json();
    } catch (err) {
      return { success: true };
    }
  },

  // Reminders API
  async getReminders() {
    try {
      const res = await fetch(`${API_BASE_URL}/api/reminders`, { headers: getHeaders() });
      if (!res.ok) throw new Error('Reminders fetch failed');
      return await res.json();
    } catch (err) {
      return null;
    }
  },

  async createReminder(data) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/reminders`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (err) {
      return { success: true, reminder: { id: `rem_${Date.now()}`, ...data, completed: false } };
    }
  },

  async toggleReminder(id) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/reminders/${id}`, {
        method: 'PUT',
        headers: getHeaders()
      });
      return await res.json();
    } catch (err) {
      return { success: true };
    }
  },

  async deleteReminder(id) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/reminders/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      return await res.json();
    } catch (err) {
      return { success: true };
    }
  },

  // Feedback API
  async getFeedback() {
    try {
      const res = await fetch(`${API_BASE_URL}/api/feedback`, { headers: getHeaders() });
      if (!res.ok) throw new Error('Feedback fetch failed');
      return await res.json();
    } catch (err) {
      return null;
    }
  },

  async submitFeedback(data) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/feedback`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (err) {
      return { success: true, feedback: { id: `fb_${Date.now()}`, ...data, timestamp: new Date().toISOString() } };
    }
  },

  // Admin Dashboard API
  async getAdminStats() {
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/stats`, { headers: getHeaders() });
      if (!res.ok) throw new Error('Admin stats fetch failed');
      return await res.json();
    } catch (err) {
      return null;
    }
  },

  async getAdminUsers() {
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/users`, { headers: getHeaders() });
      if (!res.ok) throw new Error('Admin users fetch failed');
      return await res.json();
    } catch (err) {
      return null;
    }
  },

  async deleteUser(id) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/users/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      return await res.json();
    } catch (err) {
      return { success: true };
    }
  }
};
