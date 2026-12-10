import { supabaseServer } from './config/supabase.js';

const isUuid = (v) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(v || ''));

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
        ...(isUuid(notif.id) ? { id: notif.id } : {}),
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

  updateNotification(id, updates) {
    if (!isUuid(id)) return Promise.resolve();
    return runSafe(
      'notifications.update',
      supabaseServer.from('notifications').update({
        ...(updates.title !== undefined && { title: updates.title }),
        ...((updates.subtitle !== undefined || updates.message !== undefined) && {
          message: updates.subtitle ?? updates.message
        }),
        ...(updates.badge !== undefined && { badge: updates.badge }),
        ...(updates.isPublished !== undefined && { is_published: updates.isPublished !== false })
      }).eq('id', id)
    );
  },

  deleteNotification(id) {
    if (!isUuid(id)) return Promise.resolve();
    return runSafe('notifications.delete', supabaseServer.from('notifications').delete().eq('id', id));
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
        ...(isUuid(entry.id) ? { id: entry.id } : {}),
        name: entry.name,
        email: entry.email,
        subject: entry.subject || 'General Inquiry',
        message: entry.message,
        status: entry.status || 'Unread'
      })
    );
  },

  updateContactStatus(id, status) {
    if (!isUuid(id)) return Promise.resolve();
    return runSafe('contact_messages.update', supabaseServer.from('contact_messages').update({ status }).eq('id', id));
  },

  deleteContactMessage(id) {
    if (!isUuid(id)) return Promise.resolve();
    return runSafe('contact_messages.delete', supabaseServer.from('contact_messages').delete().eq('id', id));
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
          ...(isUuid(entry.id) ? { id: entry.id } : {}),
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
  },

  updateAppVersion(id, updates) {
    if (!isUuid(id)) return Promise.resolve();
    return runSafe(
      'app_versions.update',
      supabaseServer.from('app_versions').update({
        ...(updates.version !== undefined && { version: updates.version }),
        ...(updates.apk_url !== undefined && { apk_url: updates.apk_url }),
        ...(updates.file_size !== undefined && { file_size: updates.file_size }),
        ...(updates.min_android_version !== undefined && { min_android_version: updates.min_android_version }),
        ...(updates.release_date !== undefined && { release_date: updates.release_date }),
        ...(updates.release_notes !== undefined && { release_notes: updates.release_notes }),
        ...(updates.is_download_enabled !== undefined && { is_download_enabled: updates.is_download_enabled }),
        ...(updates.is_current !== undefined && { is_current: updates.is_current }),
        updated_at: new Date().toISOString()
      }).eq('id', id)
    );
  },

  upsertStudentProfile(user) {
    if (!user?.email) return Promise.resolve();
    return runSafe(
      'student_profiles.upsert',
      supabaseServer.from('student_profiles').upsert(
        {
          email: user.email.toLowerCase().trim(),
          full_name: user.name || '',
          phone: user.phone || '',
          education_level: user.educationLevel || 'Undergraduate',
          college: user.college || 'University / College',
          stream: user.stream || 'Computer Science',
          bio: user.bio || '',
          target_career: user.targetCareer || 'AI/ML Engineer',
          skills: Array.isArray(user.skills) ? user.skills : [],
          avatar_url: user.avatar || '',
          is_active: user.isActive !== false,
          updated_at: new Date().toISOString()
        },
        { onConflict: 'email' }
      )
    );
  },

  updateStudentStatus(email, isActive) {
    if (!email) return Promise.resolve();
    return runSafe(
      'student_profiles.status',
      supabaseServer.from('student_profiles').update({ is_active: isActive, updated_at: new Date().toISOString() }).eq('email', email.toLowerCase().trim())
    );
  },

  deleteStudentProfile(email) {
    if (!email) return Promise.resolve();
    return runSafe(
      'student_profiles.delete',
      supabaseServer.from('student_profiles').delete().eq('email', email.toLowerCase().trim())
    );
  },

  async hydrateDb(db) {
    try {
      const [
        careersRes,
        coursesRes,
        schRes,
        intRes,
        jobRes,
        notifRes,
        cmsRes,
        verRes,
        stuRes,
        admRes,
        logRes,
        msgRes
      ] = await Promise.all([
        supabaseServer.from('careers').select('*'),
        supabaseServer.from('courses').select('*'),
        supabaseServer.from('scholarships').select('*'),
        supabaseServer.from('internships').select('*'),
        supabaseServer.from('placements').select('*'),
        supabaseServer.from('notifications').select('*').order('created_at', { ascending: false }),
        supabaseServer.from('website_content').select('*').eq('id', 'main').maybeSingle(),
        supabaseServer.from('app_versions').select('*').order('created_at', { ascending: false }),
        supabaseServer.from('student_profiles').select('*'),
        supabaseServer.from('admin_users').select('*'),
        supabaseServer.from('admin_activity_logs').select('*').order('created_at', { ascending: false }).limit(100),
        supabaseServer.from('contact_messages').select('*').order('created_at', { ascending: false })
      ]);

      const mergeCatalog = (localList, sbList, idField, mapper) => {
        if (!Array.isArray(sbList) || sbList.length === 0) return localList;
        const localById = new Map((localList || []).map((i) => [i.id || i[idField], i]));
        return sbList.map((row) => {
          const id = row[idField] || row.id;
          return { ...(localById.get(id) || {}), ...mapper(row, id) };
        });
      };

      db.careers = mergeCatalog(db.careers, careersRes.data, 'career_id', (r, id) => ({
        id,
        careerId: id,
        title: r.title,
        category: r.category || 'Tech',
        tagline: r.tagline || r.description || '',
        salaryRange: r.average_salary || '',
        growthRate: r.growth_rate || '',
        matchPercent: Number(r.match_score) || 85,
        demand: r.demand || 'High demand',
        skills: r.top_skills || [],
        isPublished: r.is_published !== false
      }));

      db.courses = mergeCatalog(db.courses, coursesRes.data, 'course_id', (r, id) => ({
        id,
        courseId: id,
        title: r.title,
        provider: r.provider || '',
        instructor: r.instructor || '',
        category: r.category || 'Computer Science',
        level: r.level || 'Beginner',
        pricingType: r.pricing_type || 'Free',
        fees: r.fees || 'Free',
        duration: r.duration || 'Self-paced',
        badge: r.badge || 'Course',
        eligibility: r.eligibility || '',
        about: r.about || '',
        officialUrl: r.official_url || '',
        tagline: r.tagline || '',
        isPublished: r.is_published !== false
      }));

      db.scholarships = mergeCatalog(db.scholarships, schRes.data, 'scholarship_id', (r, id) => ({
        id,
        scholarshipId: id,
        title: r.title,
        provider: r.provider || '',
        amount: r.amount || '',
        deadline: r.deadline || 'Open',
        eligibility: r.eligibility || '',
        category: r.category || 'Government',
        about: r.about || '',
        officialUrl: r.official_url || '',
        targetLevel: r.target_level || 'Undergraduate',
        badge: r.badge || 'Open',
        isPublished: r.is_published !== false
      }));

      db.internships = mergeCatalog(db.internships, intRes.data, 'internship_id', (r, id) => ({
        id,
        internshipId: id,
        title: r.title,
        company: r.company || '',
        sector: r.sector || 'Private',
        workType: r.work_type || 'Remote',
        location: r.location || 'Remote',
        stipend: r.stipend || 'Paid',
        duration: r.duration || '3 months',
        deadline: r.deadline || 'Open',
        eligibility: r.eligibility || '',
        roleOverview: r.about || '',
        about: r.about || '',
        officialUrl: r.official_url || '',
        badge: r.badge || 'Internship',
        requirements: r.requirements || '',
        isPublished: r.is_published !== false
      }));

      db.jobs = mergeCatalog(db.jobs, jobRes.data, 'job_id', (r, id) => ({
        id,
        jobId: id,
        title: r.title,
        company: r.company || '',
        location: r.location || 'Pan-India',
        salary: r.salary || 'Competitive',
        experience: r.experience || 'Entry Level',
        jobType: r.job_type || 'Full-time',
        eligibility: r.eligibility || '',
        deadline: r.deadline || 'Open',
        officialUrl: r.official_url || '',
        skills: r.skills || [],
        roleOverview: r.description || '',
        description: r.description || '',
        sector: r.sector || 'Private',
        workType: r.work_type || 'Hybrid',
        badge: r.badge || 'Hiring',
        isPublished: r.is_published !== false
      }));

      if (Array.isArray(notifRes.data) && notifRes.data.length > 0) {
        db.notifications = notifRes.data.map((n) => ({
          id: n.id,
          title: n.title,
          subtitle: n.message || '',
          message: n.message || '',
          badge: n.badge || 'Announcement',
          badgeType: n.badge_type || 'default',
          actionType: n.action_type || n.type || 'info',
          targetId: n.target_id || '',
          read: Boolean(n.is_read),
          isPublished: n.is_published !== false,
          createdAt: n.created_at
        }));
      }

      if (cmsRes.data) {
        db.websiteContent = { ...(db.websiteContent || {}), ...cmsRes.data };
      }

      if (Array.isArray(verRes.data) && verRes.data.length > 0) {
        db.appVersions = verRes.data;
      }

      if (Array.isArray(logRes.data) && logRes.data.length > 0) {
        db.adminActivityLogs = logRes.data;
      }

      if (Array.isArray(msgRes.data) && msgRes.data.length > 0) {
        db.contactMessages = msgRes.data;
      }

      // Merge registered students & admins from Supabase so Admin Dashboard survives restarts
      const userByEmail = new Map((db.users || []).map((u) => [String(u.email || '').toLowerCase(), u]));
      for (const s of stuRes.data || []) {
        const email = String(s.email || '').toLowerCase().trim();
        if (!email) continue;
        const prev = userByEmail.get(email) || {};
        userByEmail.set(email, {
          ...prev,
          id: s.user_id || s.id || prev.id || `stu_${email}`,
          name: s.full_name || prev.name || 'Student',
          email,
          phone: s.phone || prev.phone || '',
          role: prev.role === 'admin' ? 'admin' : 'student',
          isActive: s.is_active !== false,
          educationLevel: s.education_level || prev.educationLevel || 'Undergraduate',
          college: s.college || prev.college || 'University / College',
          stream: s.stream || prev.stream || 'Computer Science',
          createdAt: s.created_at || prev.createdAt
        });
      }
      for (const a of admRes.data || []) {
        const email = String(a.email || '').toLowerCase().trim();
        if (!email) continue;
        const prev = userByEmail.get(email) || {};
        userByEmail.set(email, {
          ...prev,
          id: a.user_id || a.id || prev.id || `adm_${email}`,
          name: a.full_name || prev.name || 'Platform Administrator',
          email,
          role: 'admin',
          isActive: a.is_active !== false,
          createdAt: a.created_at || prev.createdAt
        });
      }
      db.users = Array.from(userByEmail.values());
      return true;
    } catch (err) {
      console.warn('Supabase startup hydration skipped:', err?.message || err);
      return false;
    }
  }
};
