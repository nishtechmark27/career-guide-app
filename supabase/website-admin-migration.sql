-- ============================================================================
-- CAREER GUIDANCE & INFORMATION PORTAL
-- WEBSITE, ADMIN DASHBOARD, STORAGE & REALTIME MIGRATION
-- Safe, idempotent migration preserving all existing tables & records
-- ============================================================================

-- 1. Ensure publish visibility & status flags on existing catalog/profile tables
ALTER TABLE IF EXISTS public.careers
    ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN IF NOT EXISTS demand TEXT DEFAULT 'High demand',
    ADD COLUMN IF NOT EXISTS tagline TEXT DEFAULT '';

ALTER TABLE IF EXISTS public.courses
    ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN IF NOT EXISTS tagline TEXT DEFAULT '';

ALTER TABLE IF EXISTS public.scholarships
    ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN IF NOT EXISTS days_remaining INT DEFAULT 30,
    ADD COLUMN IF NOT EXISTS target_level TEXT DEFAULT 'Undergraduate',
    ADD COLUMN IF NOT EXISTS badge TEXT DEFAULT 'Open';

ALTER TABLE IF EXISTS public.internships
    ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN IF NOT EXISTS badge TEXT DEFAULT 'Internship',
    ADD COLUMN IF NOT EXISTS requirements TEXT DEFAULT '';

ALTER TABLE IF EXISTS public.placements
    ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN IF NOT EXISTS sector TEXT DEFAULT 'Private',
    ADD COLUMN IF NOT EXISTS work_type TEXT DEFAULT 'Hybrid',
    ADD COLUMN IF NOT EXISTS openings INT DEFAULT 10,
    ADD COLUMN IF NOT EXISTS badge TEXT DEFAULT 'Hiring';

ALTER TABLE IF EXISTS public.student_profiles
    ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN IF NOT EXISTS phone TEXT DEFAULT '';

ALTER TABLE IF EXISTS public.notifications
    ADD COLUMN IF NOT EXISTS badge TEXT DEFAULT 'Update',
    ADD COLUMN IF NOT EXISTS badge_type TEXT DEFAULT 'default',
    ADD COLUMN IF NOT EXISTS action_type TEXT DEFAULT 'info',
    ADD COLUMN IF NOT EXISTS target_id TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT true;

-- ============================================================================
-- 2. ADMIN USERS TABLE (Strict Role-Based Access Control)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.admin_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL DEFAULT 'Platform Administrator',
    role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'super_admin')),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- Authenticated users can inspect only their own admin record
CREATE POLICY "Admins can view own admin record"
    ON public.admin_users FOR SELECT
    TO authenticated
    USING (
        email = (select auth.jwt() ->> 'email')
        OR (select auth.uid()) = user_id
    );

-- Reusable admin check expression used in RLS policies below:
-- ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin' OR EXISTS (SELECT 1 FROM public.admin_users a WHERE (a.user_id = (select auth.uid()) OR a.email = (select auth.jwt() ->> 'email')) AND a.is_active = true))

-- ============================================================================
-- 3. WEBSITE CONTENT CMS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.website_content (
    id TEXT PRIMARY KEY DEFAULT 'main',
    announcement_banner TEXT NOT NULL DEFAULT 'Admissions & 2026 Scholarship Applications are now open across verified official portals.',
    hero_heading TEXT NOT NULL DEFAULT 'Discover Your Path. Build Your Future.',
    hero_description TEXT NOT NULL DEFAULT 'Your journey towards the right career starts here. Explore opportunities, discover scholarships, find internships, and access career guidance in one place.',
    about_intro TEXT NOT NULL DEFAULT 'Career Guidance and Information Portal is an integrated student mentorship, assessment, and verified opportunity discovery ecosystem designed to bridge students with authentic education and career pathways.',
    about_purpose TEXT NOT NULL DEFAULT 'To eliminate misinformation and fragmented portals by organizing verified jobs, internships, scholarships, courses, and structured roadmaps in one intuitive experience.',
    about_mission TEXT NOT NULL DEFAULT 'Empower every student across urban and rural communities with accurate career intelligence, personalized aptitude guidance, and direct access to official application portals.',
    about_vision TEXT NOT NULL DEFAULT 'A future where every learner confidently transitions from classroom education to meaningful, high-impact careers.',
    student_benefits JSONB NOT NULL DEFAULT '["Verified Official Application Links", "AI-Matched Career Roadmaps", "Real-Time Scholarship & Deadline Alerts", "Free & Certified Course Discovery"]'::jsonb,
    features_list JSONB NOT NULL DEFAULT '[
      {"key": "career", "title": "Career Exploration", "description": "Explore salary ranges, demand trends, and detailed skill breakdowns across tech, healthcare, design, and business."},
      {"key": "aptitude", "title": "Aptitude Assessment", "description": "Take structured assessments evaluating your logical, analytical, and creative problem-solving strengths."},
      {"key": "jobs", "title": "Job Opportunities", "description": "Browse entry-level graduate placements and connect directly to official company recruitment portals."},
      {"key": "internships", "title": "Internship Discovery", "description": "Find verified government and corporate internships with clear stipends, duration, and remote filters."},
      {"key": "scholarships", "title": "Scholarship Discovery", "description": "Discover merit and need-based national scholarships with eligibility checklists and deadline alerts."},
      {"key": "courses", "title": "Course Discovery", "description": "Access free and certified top-rated programs from IIT NPTEL, Harvard, Coursera, and Google."},
      {"key": "recommendations", "title": "Career Recommendations", "description": "Receive personalized career match scores aligned with your skills, interests, and assessment outcomes."},
      {"key": "notifications", "title": "Notifications", "description": "Stay ahead of closing deadlines, roadmap milestones, and newly published opportunities."}
    ]'::jsonb,
    contact_email TEXT NOT NULL DEFAULT 'support@careerguideportal.org',
    contact_phone TEXT NOT NULL DEFAULT '+91 800-123-4567',
    contact_address TEXT NOT NULL DEFAULT 'Innovation Hub, Academic Technology Campus, Bengaluru, India',
    footer_tagline TEXT NOT NULL DEFAULT 'Empowering students with verified career roadmaps, assessments, scholarships, internships, and placement opportunities.',
    social_links JSONB NOT NULL DEFAULT '{"github": "https://github.com/nishtechmark27/career-guide-app", "linkedin": "https://www.linkedin.com", "twitter": "https://x.com", "youtube": "https://www.youtube.com"}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.website_content ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read website_content"
    ON public.website_content FOR SELECT
    TO public
    USING (true);

CREATE POLICY "Admin manage website_content"
    ON public.website_content FOR ALL
    TO authenticated
    USING (
        (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
        OR EXISTS (SELECT 1 FROM public.admin_users a WHERE (a.user_id = (select auth.uid()) OR a.email = (select auth.jwt() ->> 'email')) AND a.is_active = true)
    )
    WITH CHECK (
        (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
        OR EXISTS (SELECT 1 FROM public.admin_users a WHERE (a.user_id = (select auth.uid()) OR a.email = (select auth.jwt() ->> 'email')) AND a.is_active = true)
    );

-- ============================================================================
-- 4. APPLICATION DOWNLOAD VERSIONS TABLE (APK + QR CODE)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.app_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    version TEXT NOT NULL,
    apk_url TEXT NOT NULL,
    storage_path TEXT DEFAULT '',
    release_notes TEXT NOT NULL DEFAULT '',
    file_size TEXT NOT NULL DEFAULT '4.2 MB',
    min_android_version TEXT NOT NULL DEFAULT 'Android 7.0 (API 24)+',
    release_date DATE NOT NULL DEFAULT CURRENT_DATE,
    is_download_enabled BOOLEAN NOT NULL DEFAULT true,
    is_current BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_app_versions_current ON public.app_versions(is_current, created_at DESC);
ALTER TABLE public.app_versions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read app_versions"
    ON public.app_versions FOR SELECT
    TO public
    USING (true);

CREATE POLICY "Admin manage app_versions"
    ON public.app_versions FOR ALL
    TO authenticated
    USING (
        (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
        OR EXISTS (SELECT 1 FROM public.admin_users a WHERE (a.user_id = (select auth.uid()) OR a.email = (select auth.jwt() ->> 'email')) AND a.is_active = true)
    )
    WITH CHECK (
        (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
        OR EXISTS (SELECT 1 FROM public.admin_users a WHERE (a.user_id = (select auth.uid()) OR a.email = (select auth.jwt() ->> 'email')) AND a.is_active = true)
    );

-- ============================================================================
-- 5. ADMIN ACTIVITY LOGS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.admin_activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_email TEXT NOT NULL,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT DEFAULT '',
    details TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_activity_created_at ON public.admin_activity_logs(created_at DESC);
ALTER TABLE public.admin_activity_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin read and insert activity logs"
    ON public.admin_activity_logs FOR ALL
    TO authenticated
    USING (
        (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
        OR EXISTS (SELECT 1 FROM public.admin_users a WHERE (a.user_id = (select auth.uid()) OR a.email = (select auth.jwt() ->> 'email')) AND a.is_active = true)
    )
    WITH CHECK (
        (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
        OR EXISTS (SELECT 1 FROM public.admin_users a WHERE (a.user_id = (select auth.uid()) OR a.email = (select auth.jwt() ->> 'email')) AND a.is_active = true)
    );

-- ============================================================================
-- 6. CONTACT MESSAGES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.contact_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    subject TEXT NOT NULL DEFAULT 'General Inquiry',
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Unread' CHECK (status IN ('Unread', 'Reviewed', 'Resolved')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_contact_messages_created ON public.contact_messages(created_at DESC);
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

-- Public website visitors can submit contact inquiries
CREATE POLICY "Public insert contact_messages"
    ON public.contact_messages FOR INSERT
    TO public
    WITH CHECK (true);

CREATE POLICY "Admin manage contact_messages"
    ON public.contact_messages FOR SELECT
    TO authenticated
    USING (
        (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
        OR EXISTS (SELECT 1 FROM public.admin_users a WHERE (a.user_id = (select auth.uid()) OR a.email = (select auth.jwt() ->> 'email')) AND a.is_active = true)
    );

CREATE POLICY "Admin update contact_messages"
    ON public.contact_messages FOR UPDATE
    TO authenticated
    USING (
        (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
        OR EXISTS (SELECT 1 FROM public.admin_users a WHERE (a.user_id = (select auth.uid()) OR a.email = (select auth.jwt() ->> 'email')) AND a.is_active = true)
    )
    WITH CHECK (
        (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
        OR EXISTS (SELECT 1 FROM public.admin_users a WHERE (a.user_id = (select auth.uid()) OR a.email = (select auth.jwt() ->> 'email')) AND a.is_active = true)
    );

CREATE POLICY "Admin delete contact_messages"
    ON public.contact_messages FOR DELETE
    TO authenticated
    USING (
        (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
        OR EXISTS (SELECT 1 FROM public.admin_users a WHERE (a.user_id = (select auth.uid()) OR a.email = (select auth.jwt() ->> 'email')) AND a.is_active = true)
    );

-- ============================================================================
-- 7. ADMIN RLS POLICIES FOR EXISTING TABLES
-- ============================================================================
DO $$
DECLARE
    tbl TEXT;
BEGIN
    FOREACH tbl IN ARRAY ARRAY['careers', 'courses', 'scholarships', 'internships', 'placements', 'notifications']
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS "Admin manage %s" ON public.%I', tbl, tbl);
        EXECUTE format(
            'CREATE POLICY "Admin manage %s" ON public.%I FOR ALL TO authenticated USING ((select auth.jwt() -> ''app_metadata'' ->> ''role'') = ''admin'' OR EXISTS (SELECT 1 FROM public.admin_users a WHERE (a.user_id = (select auth.uid()) OR a.email = (select auth.jwt() ->> ''email'')) AND a.is_active = true)) WITH CHECK ((select auth.jwt() -> ''app_metadata'' ->> ''role'') = ''admin'' OR EXISTS (SELECT 1 FROM public.admin_users a WHERE (a.user_id = (select auth.uid()) OR a.email = (select auth.jwt() ->> ''email'')) AND a.is_active = true))',
            tbl, tbl
        );
    END LOOP;
END $$;

-- Allow public read of published notifications too (for mobile + website announcements)
DROP POLICY IF EXISTS "Public read published notifications" ON public.notifications;
CREATE POLICY "Public read published notifications"
    ON public.notifications FOR SELECT
    TO public
    USING (user_id IS NULL AND is_published = true);

-- Allow admins to manage student_profiles and view applications
DROP POLICY IF EXISTS "Admin manage student_profiles" ON public.student_profiles;
CREATE POLICY "Admin manage student_profiles"
    ON public.student_profiles FOR UPDATE
    TO authenticated
    USING (
        (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
        OR EXISTS (SELECT 1 FROM public.admin_users a WHERE (a.user_id = (select auth.uid()) OR a.email = (select auth.jwt() ->> 'email')) AND a.is_active = true)
    )
    WITH CHECK (
        (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
        OR EXISTS (SELECT 1 FROM public.admin_users a WHERE (a.user_id = (select auth.uid()) OR a.email = (select auth.jwt() ->> 'email')) AND a.is_active = true)
    );

DROP POLICY IF EXISTS "Admin view and update applications" ON public.applications;
CREATE POLICY "Admin view and update applications"
    ON public.applications FOR ALL
    TO authenticated
    USING (
        (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
        OR EXISTS (SELECT 1 FROM public.admin_users a WHERE (a.user_id = (select auth.uid()) OR a.email = (select auth.jwt() ->> 'email')) AND a.is_active = true)
    )
    WITH CHECK (
        (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
        OR EXISTS (SELECT 1 FROM public.admin_users a WHERE (a.user_id = (select auth.uid()) OR a.email = (select auth.jwt() ->> 'email')) AND a.is_active = true)
    );

-- ============================================================================
-- 8. SUPABASE STORAGE BUCKET FOR ANDROID APKS
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'apks',
    'apks',
    true,
    104857600,
    ARRAY['application/vnd.android.package-archive', 'application/octet-stream']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public download APKs" ON storage.objects;
CREATE POLICY "Public download APKs"
    ON storage.objects FOR SELECT
    TO public
    USING (bucket_id = 'apks');

DROP POLICY IF EXISTS "Admin upload APKs" ON storage.objects;
CREATE POLICY "Admin upload APKs"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'apks' AND (
            (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
            OR EXISTS (SELECT 1 FROM public.admin_users a WHERE (a.user_id = (select auth.uid()) OR a.email = (select auth.jwt() ->> 'email')) AND a.is_active = true)
        )
    );

DROP POLICY IF EXISTS "Admin update APKs" ON storage.objects;
CREATE POLICY "Admin update APKs"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (
        bucket_id = 'apks' AND (
            (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
            OR EXISTS (SELECT 1 FROM public.admin_users a WHERE (a.user_id = (select auth.uid()) OR a.email = (select auth.jwt() ->> 'email')) AND a.is_active = true)
        )
    )
    WITH CHECK (
        bucket_id = 'apks' AND (
            (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
            OR EXISTS (SELECT 1 FROM public.admin_users a WHERE (a.user_id = (select auth.uid()) OR a.email = (select auth.jwt() ->> 'email')) AND a.is_active = true)
        )
    );

DROP POLICY IF EXISTS "Admin delete APKs" ON storage.objects;
CREATE POLICY "Admin delete APKs"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (
        bucket_id = 'apks' AND (
            (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
            OR EXISTS (SELECT 1 FROM public.admin_users a WHERE (a.user_id = (select auth.uid()) OR a.email = (select auth.jwt() ->> 'email')) AND a.is_active = true)
        )
    );

-- ============================================================================
-- 9. TRIGGERS & SEED DEFAULT CMS + CURRENT PUBLISHED APK VERSION
-- ============================================================================
CREATE OR REPLACE TRIGGER set_updated_at_website_content
    BEFORE UPDATE ON public.website_content
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE TRIGGER set_updated_at_app_versions
    BEFORE UPDATE ON public.app_versions
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE TRIGGER set_updated_at_admin_users
    BEFORE UPDATE ON public.admin_users
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

INSERT INTO public.website_content (id)
VALUES ('main')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.admin_users (email, full_name, role, is_active)
VALUES ('admin@careerguide.com', 'Platform Administrator', 'super_admin', true)
ON CONFLICT (email) DO NOTHING;

INSERT INTO public.app_versions (version, apk_url, release_notes, file_size, min_android_version, release_date, is_download_enabled, is_current)
SELECT
    'v1.0.26',
    'https://github.com/nishtechmark27/career-guide-app/releases/download/v1.0.26/CareerGuide-v1.0.apk',
    'Latest production release with mandatory Email OTP security, personalized AI career matching, and verified official application portals.',
    '4.11 MB',
    'Android 7.0 (API 24)+',
    '2026-12-03',
    true,
    true
WHERE NOT EXISTS (SELECT 1 FROM public.app_versions WHERE is_current = true);

-- Enable Supabase Realtime idempotently across Web, Admin & Mobile
DO $$
DECLARE
    rt_tbl TEXT;
BEGIN
    FOREACH rt_tbl IN ARRAY ARRAY[
        'careers', 'courses', 'scholarships', 'internships',
        'placements', 'notifications', 'website_content', 'app_versions'
    ]
    LOOP
        BEGIN
            EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', rt_tbl);
        EXCEPTION WHEN duplicate_object THEN
            NULL;
        END;
    END LOOP;
END $$;
