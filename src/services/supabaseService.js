import { supabase } from '../utils/supabase';

/**
 * Supabase Service Layer
 * Direct, reactive PostgreSQL queries via @supabase/supabase-js
 */

export const supabaseService = {
  // =========================================================================
  // TODOS (Quickstart & Realtime verification)
  // =========================================================================
  async getTodos() {
    const { data, error } = await supabase
      .from('todos')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async addTodo(name) {
    const { data, error } = await supabase
      .from('todos')
      .insert([{ name, is_complete: false }])
      .select();
    if (error) throw error;
    return data?.[0];
  },

  async toggleTodo(id, is_complete) {
    const { data, error } = await supabase
      .from('todos')
      .update({ is_complete })
      .eq('id', id)
      .select();
    if (error) throw error;
    return data?.[0];
  },

  // =========================================================================
  // COURSES
  // =========================================================================
  async getCourses() {
    const { data, error } = await supabase
      .from('courses')
      .select('*')
      .order('rating', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async getCourseById(courseId) {
    const { data, error } = await supabase
      .from('courses')
      .select('*')
      .eq('course_id', courseId)
      .single();
    if (error) throw error;
    return data;
  },

  // =========================================================================
  // CAREERS
  // =========================================================================
  async getCareers() {
    const { data, error } = await supabase
      .from('careers')
      .select('*')
      .order('match_score', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async getCareerById(careerId) {
    const { data, error } = await supabase
      .from('careers')
      .select('*')
      .eq('career_id', careerId)
      .single();
    if (error) throw error;
    return data;
  },

  // =========================================================================
  // SCHOLARSHIPS
  // =========================================================================
  async getScholarships() {
    const { data, error } = await supabase
      .from('scholarships')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  // =========================================================================
  // INTERNSHIPS
  // =========================================================================
  async getInternships() {
    const { data, error } = await supabase
      .from('internships')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  // =========================================================================
  // PLACEMENTS & JOBS
  // =========================================================================
  async getPlacements() {
    const { data, error } = await supabase
      .from('placements')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  // =========================================================================
  // APTITUDE TEST
  // =========================================================================
  async getAptitudeQuestions() {
    const { data, error } = await supabase
      .from('aptitude_questions')
      .select('*');
    if (error) throw error;
    return data || [];
  },

  async saveAptitudeResult(resultData) {
    const { data, error } = await supabase
      .from('aptitude_results')
      .insert([resultData])
      .select();
    if (error) throw error;
    return data?.[0];
  },

  // =========================================================================
  // NOTIFICATIONS
  // =========================================================================
  async getNotifications() {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  // =========================================================================
  // FEEDBACK
  // =========================================================================
  async submitFeedback(feedback) {
    const { data, error } = await supabase
      .from('feedbacks')
      .insert([feedback])
      .select();
    if (error) throw error;
    return data?.[0];
  }
};

export default supabaseService;
