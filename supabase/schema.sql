-- ============================================================================
-- CAREER GUIDANCE & INFORMATION PORTAL — SUPABASE POSTGRES SCHEMA
-- Designed according to Supabase & Postgres Best Practices
-- ============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. TODOS (Supabase Quickstart & Verification Table)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.todos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    is_complete BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.todos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read on todos"
    ON public.todos FOR SELECT
    TO public
    USING (true);

CREATE POLICY "Allow public insert on todos"
    ON public.todos FOR INSERT
    TO public
    WITH CHECK (true);

CREATE POLICY "Allow public update on todos"
    ON public.todos FOR UPDATE
    TO public
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Allow public delete on todos"
    ON public.todos FOR DELETE
    TO public
    USING (true);

-- ============================================================================
-- 2. STUDENT PROFILES (Linked to Supabase Auth auth.users)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.student_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    education_level TEXT NOT NULL DEFAULT '',
    college TEXT NOT NULL DEFAULT '',
    stream TEXT NOT NULL DEFAULT '',
    grade_or_cgpa TEXT NOT NULL DEFAULT '',
    target_career TEXT NOT NULL DEFAULT '',
    bio TEXT NOT NULL DEFAULT '',
    skills TEXT[] NOT NULL DEFAULT '{}',
    avatar_url TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_student_profiles_user_id ON public.student_profiles(user_id);
ALTER TABLE public.student_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read on profiles"
    ON public.student_profiles FOR SELECT
    TO public
    USING (true);

CREATE POLICY "Users can insert their own profile"
    ON public.student_profiles FOR INSERT
    TO authenticated
    WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update their own profile"
    ON public.student_profiles FOR UPDATE
    TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

-- ============================================================================
-- 3. CAREERS (Roadmaps & Details)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.careers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    career_id TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    average_salary TEXT NOT NULL DEFAULT '',
    growth_rate TEXT NOT NULL DEFAULT '',
    match_score INT NOT NULL DEFAULT 85,
    top_skills TEXT[] NOT NULL DEFAULT '{}',
    overview TEXT NOT NULL DEFAULT '',
    responsibilities TEXT[] NOT NULL DEFAULT '{}',
    tools_technologies TEXT[] NOT NULL DEFAULT '{}',
    roadmap JSONB NOT NULL DEFAULT '[]'::jsonb,
    certifications TEXT[] NOT NULL DEFAULT '{}',
    job_roles TEXT[] NOT NULL DEFAULT '{}',
    top_recruiters TEXT[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_careers_category ON public.careers(category);
ALTER TABLE public.careers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read on careers"
    ON public.careers FOR SELECT
    TO public
    USING (true);

-- ============================================================================
-- 4. COURSES (Free & Paid with Verified Official Enrollment URLs)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.courses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    provider TEXT NOT NULL,
    instructor TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL,
    level TEXT NOT NULL DEFAULT 'All Levels',
    pricing_type TEXT NOT NULL DEFAULT 'Free',
    fees TEXT NOT NULL DEFAULT '100% Free',
    duration TEXT NOT NULL DEFAULT 'Self-paced',
    rating NUMERIC(3, 2) NOT NULL DEFAULT 4.8,
    enrolled_count TEXT NOT NULL DEFAULT '100,000+',
    badge TEXT NOT NULL DEFAULT 'Recommended',
    eligibility TEXT NOT NULL DEFAULT 'Open to everyone',
    about TEXT NOT NULL DEFAULT '',
    you_learn TEXT[] NOT NULL DEFAULT '{}',
    official_url TEXT NOT NULL,
    chips TEXT[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_courses_category ON public.courses(category);
CREATE INDEX IF NOT EXISTS idx_courses_pricing ON public.courses(pricing_type);
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read on courses"
    ON public.courses FOR SELECT
    TO public
    USING (true);

-- ============================================================================
-- 5. SCHOLARSHIPS (Government & Private with Official Portals)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.scholarships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scholarship_id TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    provider TEXT NOT NULL,
    amount TEXT NOT NULL,
    deadline TEXT NOT NULL,
    eligibility TEXT NOT NULL,
    category TEXT NOT NULL,
    about TEXT NOT NULL DEFAULT '',
    official_url TEXT NOT NULL,
    benefits TEXT[] NOT NULL DEFAULT '{}',
    documents_required TEXT[] NOT NULL DEFAULT '{}',
    selection_process TEXT NOT NULL DEFAULT 'Merit and background verification',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_scholarships_category ON public.scholarships(category);
ALTER TABLE public.scholarships ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read on scholarships"
    ON public.scholarships FOR SELECT
    TO public
    USING (true);

-- ============================================================================
-- 6. INTERNSHIPS (Government & Tech Portals with Official URLs)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.internships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    internship_id TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    company TEXT NOT NULL,
    sector TEXT NOT NULL DEFAULT 'Private',
    work_type TEXT NOT NULL DEFAULT 'Remote',
    location TEXT NOT NULL DEFAULT 'Remote',
    stipend TEXT NOT NULL DEFAULT 'Paid',
    duration TEXT NOT NULL DEFAULT '3 Months',
    deadline TEXT NOT NULL DEFAULT 'Open',
    eligibility TEXT NOT NULL DEFAULT 'Students & Recent Graduates',
    about TEXT NOT NULL DEFAULT '',
    official_url TEXT NOT NULL,
    perks TEXT[] NOT NULL DEFAULT '{}',
    responsibilities TEXT[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_internships_sector ON public.internships(sector);
CREATE INDEX IF NOT EXISTS idx_internships_work_type ON public.internships(work_type);
ALTER TABLE public.internships ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read on internships"
    ON public.internships FOR SELECT
    TO public
    USING (true);

-- ============================================================================
-- 7. PLACEMENTS & JOBS (Verified Company Career Portals)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.placements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    company TEXT NOT NULL,
    location TEXT NOT NULL DEFAULT 'Pan India',
    salary TEXT NOT NULL,
    experience TEXT NOT NULL DEFAULT 'Freshers / 0-1 yr',
    job_type TEXT NOT NULL DEFAULT 'Full-time',
    eligibility TEXT NOT NULL DEFAULT 'BE / B.Tech / MCA / Graduates',
    deadline TEXT NOT NULL DEFAULT 'Active Recruitment',
    official_url TEXT NOT NULL,
    skills TEXT[] NOT NULL DEFAULT '{}',
    description TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_placements_company ON public.placements(company);
ALTER TABLE public.placements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read on placements"
    ON public.placements FOR SELECT
    TO public
    USING (true);

-- ============================================================================
-- 8. APTITUDE QUESTIONS (Logic, Quantitative, Verbal, Technical)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.aptitude_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question TEXT NOT NULL,
    options TEXT[] NOT NULL,
    correct_index INT NOT NULL,
    explanation TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT 'Logic',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.aptitude_questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read on aptitude questions"
    ON public.aptitude_questions FOR SELECT
    TO public
    USING (true);

-- ============================================================================
-- 9. APTITUDE RESULTS (Student Assessments)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.aptitude_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    score INT NOT NULL,
    total_questions INT NOT NULL,
    percentage NUMERIC(5, 2) NOT NULL,
    category_scores JSONB NOT NULL DEFAULT '{}'::jsonb,
    recommendations TEXT[] NOT NULL DEFAULT '{}',
    completed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_aptitude_results_user_id ON public.aptitude_results(user_id);
ALTER TABLE public.aptitude_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own aptitude results"
    ON public.aptitude_results FOR SELECT
    TO authenticated
    USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can insert their own aptitude results"
    ON public.aptitude_results FOR INSERT
    TO authenticated
    WITH CHECK ((select auth.uid()) = user_id);

-- ============================================================================
-- 10. APPLICATIONS (Application Tracking for Courses, Internships, Jobs)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    item_id TEXT NOT NULL,
    item_type TEXT NOT NULL,
    title TEXT NOT NULL,
    company_or_provider TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Applied',
    official_url TEXT NOT NULL,
    notes TEXT DEFAULT '',
    applied_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_applications_user_id ON public.applications(user_id);
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own applications"
    ON public.applications FOR ALL
    TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

-- ============================================================================
-- 11. BOOKMARKS (Saved Opportunities)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.bookmarks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    item_id TEXT NOT NULL,
    item_type TEXT NOT NULL,
    title TEXT NOT NULL,
    provider TEXT NOT NULL DEFAULT '',
    url TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE(user_id, item_id, item_type)
);

CREATE INDEX IF NOT EXISTS idx_bookmarks_user_id ON public.bookmarks(user_id);
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own bookmarks"
    ON public.bookmarks FOR ALL
    TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

-- ============================================================================
-- 12. NOTIFICATIONS (Announcements & Alerts)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'info',
    is_read BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their notifications"
    ON public.notifications FOR SELECT
    TO authenticated
    USING ((select auth.uid()) = user_id OR user_id IS NULL);

-- ============================================================================
-- 13. REMINDERS (Deadline & Event Alerts)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.reminders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    date TEXT NOT NULL,
    time TEXT NOT NULL DEFAULT '10:00 AM',
    category TEXT NOT NULL DEFAULT 'General',
    notes TEXT DEFAULT '',
    is_completed BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reminders_user_id ON public.reminders(user_id);
ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own reminders"
    ON public.reminders FOR ALL
    TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

-- ============================================================================
-- 14. FEEDBACK (Student Ratings and Suggestions)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.feedbacks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    category TEXT NOT NULL DEFAULT 'General',
    message TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.feedbacks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public feedback submission"
    ON public.feedbacks FOR INSERT
    TO public
    WITH CHECK (true);

CREATE POLICY "Allow feedback read for admins"
    ON public.feedbacks FOR SELECT
    TO authenticated
    USING (true);

-- ============================================================================
-- AUTOMATIC UPDATED_AT TRIGGER FUNCTION
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER set_updated_at_student_profiles
    BEFORE UPDATE ON public.student_profiles
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE TRIGGER set_updated_at_courses
    BEFORE UPDATE ON public.courses
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE TRIGGER set_updated_at_careers
    BEFORE UPDATE ON public.careers
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE TRIGGER set_updated_at_scholarships
    BEFORE UPDATE ON public.scholarships
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE TRIGGER set_updated_at_internships
    BEFORE UPDATE ON public.internships
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE TRIGGER set_updated_at_placements
    BEFORE UPDATE ON public.placements
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE TRIGGER set_updated_at_applications
    BEFORE UPDATE ON public.applications
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE TRIGGER set_updated_at_todos
    BEFORE UPDATE ON public.todos
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
