import { supabaseServer } from './config/supabase.js';

const runSafe = async (label, promise) => {
  try {
    const { error } = await promise;
    if (error) {
      console.warn(`Supabase sync skipped (${label}):`, error.message);
    }
  } catch (err) {
    console.warn(`Supabase sync exception (${label}):`, err.message);
  }
};

export const supabaseStore = {
  upsertCareer(career) {
    return runSafe(
      'careers.upsert',
      supabaseServer.from('careers').upsert(
        {
          career_id: career.id || career.careerId,
          title: career.title,
          category: career.category || 'Tech',
          description: career.tagline || career.overview?.description || '',
          average_salary: career.salaryRange || '',
          growth_rate: career.growthRate || '',
          match_score: Number(career.matchPercent) || 85,
          top_skills: career.skills || career.topSkills || [],
          is_published: career.isPublished !== false,
          demand: career.demand || 'High demand',
          tagline: career.tagline || ''
        },
        { onConflict: 'career_id' }
      )
    );
  },

  deleteCareer(id) {
    return runSafe('careers.delete', supabaseServer.from('careers').delete().eq('career_id', id));
  },

  upsertCourse(course) {
    return runSafe(
      'courses.upsert',
      supabaseServer.from('courses').upsert(
        {
          course_id: course.id || course.courseId,
          title: course.title,
          provider: course.provider || '',
          instructor: course.instructor || '',
          category: course.category || 'Computer Science',
          level: course.level || 'Beginner',
          pricing_type: course.pricingType || 'Free',
          fees: course.fees || 'Free',
          duration: course.duration || 'Self-paced',
          badge: course.badge || 'Course',
          eligibility: course.eligibility || '',
          about: course.about || '',
          official_url: course.officialUrl || course.externalUrl || '',
          is_published: course.isPublished !== false,
          tagline: course.tagline || ''
        },
        { onConflict: 'course_id' }
      )
    );
  },

  deleteCourse(id) {
    return runSafe('courses.delete', supabaseServer.from('courses').delete().eq('course_id', id));
  },

  upsertScholarship(scholarship) {
    return runSafe(
      'scholarships.upsert',
      supabaseServer.from('scholarships').upsert(
        {
          scholarship_id: scholarship.id || scholarship.scholarshipId,
          title: scholarship.title,
          provider: scholarship.provider || '',
          amount: scholarship.amount || '',
          deadline: scholarship.deadline || 'Open',
          eligibility: scholarship.eligibility || '',
          category: scholarship.category || 'Government',
          about: scholarship.about || '',
          official_url: scholarship.officialUrl || scholarship.externalUrl || '',
          target_level: scholarship.targetLevel || 'Undergraduate',
          badge: scholarship.badge || 'Open',
          is_published: scholarship.isPublished !== false
        },
        { onConflict: 'scholarship_id' }
      )
    );
  },

  deleteScholarship(id) {
    return runSafe('scholarships.delete', supabaseServer.from('scholarships').delete().eq('scholarship_id', id));
  },

  upsertInternship(internship) {
    return runSafe(
      'internships.upsert',
      supabaseServer.from('internships').upsert(
        {
          internship_id: internship.id || internship.internshipId,
          title: internship.title,
          company: internship.company || '',
          sector: internship.sector || 'Private',
          work_type: internship.workType || 'Remote',
          location: internship.location || 'Remote',
          stipend: internship.stipend || 'Paid',
          duration: internship.duration || '3 months',
          deadline: internship.deadline || 'Open',
          eligibility: internship.eligibility || '',
          about: internship.roleOverview || internship.about || '',
          official_url: internship.officialUrl || internship.externalUrl || '',
          badge: internship.badge || 'Internship',
          requirements: internship.requirements || '',
          is_published: internship.isPublished !== false
        },
        { onConflict: 'internship_id' }
      )
    );
  },

  deleteInternship(id) {
    return runSafe('internships.delete', supabaseServer.from('internships').delete().eq('internship_id', id));
  },

  upsertJob(job) {
    return runSafe(
      'placements.upsert',
      supabaseServer.from('placements').upsert(
        {
          job_id: job.id || job.jobId,
          title: job.title,
          company: job.company || '',
          location: job.location || 'Pan-India',
          salary: job.salary || 'Competitive',
          experience: job.experience || 'Entry Level',
          job_type: job.jobType || 'Full-time',
          eligibility: job.eligibility || '',
          deadline: job.deadline || 'Open',
          official_url: job.officialUrl || job.externalUrl || '',
          skills: job.skills || [],
          description: job.roleOverview || job.description || '',
          sector: job.sector || 'Private',
          work_type: job.workType || 'Hybrid',
          badge: job.badge || 'Hiring',
          is_published: job.isPublished !== false
        },
        { onConflict: 'job_id' }
      )
    );
  },

  deleteJob(id) {
    return runSafe('placements.delete', supabaseServer.from('placements').delete().eq('job_id', id));
  },

  insertNotification(notif) {
    return runSafe(
      'notifications.insert',
      supabaseServer.from('notifications').insert({
        title: notif.title,
        message: notif.subtitle || notif.message || '',
        type: notif.actionType || 'info',
        badge: notif.badge || 'Update',
        badge_type: notif.badgeType || 'default',
        action_type: notif.actionType || 'info',
        target_id: notif.targetId || '',
        is_published: notif.isPublished !== false
      })
    );
  },

  upsertWebsiteContent(content) {
    return runSafe(
      'website_content.upsert',
      supabaseServer.from('website_content').upsert(
        {
          id: 'main',
          announcement_banner: content.announcement_banner || '',
          hero_heading: content.hero_heading || '',
          hero_description: content.hero_description || '',
          about_intro: content.about_intro || '',
          about_purpose: content.about_purpose || '',
          about_mission: content.about_mission || '',
          about_vision: content.about_vision || '',
          student_benefits: content.student_benefits || [],
          features_list: content.features_list || [],
          footer_tagline: content.footer_tagline || '',
          social_links: content.social_links || {}
        },
        { onConflict: 'id' }
      )
    );
  },

  insertContactMessage(entry) {
    return runSafe(
      'contact_messages.insert',
      supabaseServer.from('contact_messages').insert({
        name: entry.name,
        email: entry.email,
        subject: entry.subject || 'General Inquiry',
        message: entry.message,
        status: entry.status || 'Unread'
      })
    );
  },

  logActivity(entry) {
    return runSafe(
      'admin_activity_logs.insert',
      supabaseServer.from('admin_activity_logs').insert({
        admin_email: entry.admin_email,
        action: entry.action,
        entity_type: entry.entity_type,
        entity_id: String(entry.entity_id || ''),
        details: entry.details || ''
      })
    );
  },

  publishAppVersion(entry) {
    return runSafe(
      'app_versions.publish',
      (async () => {
        if (entry.is_current) {
          await supabaseServer.from('app_versions').update({ is_current: false }).eq('is_current', true);
        }
        return supabaseServer.from('app_versions').insert({
          version: entry.version,
          apk_url: entry.apk_url,
          storage_path: entry.storage_path || '',
          release_notes: entry.release_notes || '',
          file_size: entry.file_size || '4.11 MB',
          min_android_version: entry.min_android_version || 'Android 7.0 (API 24)+',
          release_date: entry.release_date,
          is_download_enabled: entry.is_download_enabled !== false,
          is_current: entry.is_current !== false
        });
      })()
    );
  }
};
