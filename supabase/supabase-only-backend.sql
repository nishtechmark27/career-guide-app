-- ============================================================================
-- CAREER GUIDANCE & INFORMATION PORTAL
-- SUPABASE-ONLY BACKEND MIGRATION (Replaces local server/database.json store)
-- Safe, idempotent PostgreSQL migration with strict RLS enabled
-- ============================================================================

-- 1. PORTAL USERS TABLE (Backend Auth + Student & Professional Admin Accounts)
CREATE TABLE IF NOT EXISTS public.portal_users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT DEFAULT '',
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
    is_active BOOLEAN NOT NULL DEFAULT true,
    designation TEXT,
    organization TEXT,
    education_level TEXT DEFAULT 'Undergraduate',
    college TEXT DEFAULT 'University / College',
    stream TEXT DEFAULT 'Computer Science',
    bio TEXT DEFAULT '',
    target_career TEXT DEFAULT 'AI/ML Engineer',
    skills JSONB NOT NULL DEFAULT '[]'::jsonb,
    interests JSONB NOT NULL DEFAULT '[]'::jsonb,
    saved_careers JSONB NOT NULL DEFAULT '[]'::jsonb,
    saved_opportunities JSONB NOT NULL DEFAULT '{"courses":[],"scholarships":[],"internships":[],"jobs":[]}'::jsonb,
    quiz_result JSONB,
    completed_roadmap_steps JSONB NOT NULL DEFAULT '[]'::jsonb,
    join_date TEXT DEFAULT 'December 2026',
    avatar TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_portal_users_email ON public.portal_users (email);
CREATE INDEX IF NOT EXISTS idx_portal_users_role ON public.portal_users (role);

-- Strict RLS: Service-role backend (`SUPABASE_SECRET_KEY`) only; block public anon/client reads of password hashes
ALTER TABLE public.portal_users ENABLE ROW LEVEL SECURITY;

DROP TRIGGER IF EXISTS trg_portal_users_updated_at ON public.portal_users;
CREATE TRIGGER trg_portal_users_updated_at
    BEFORE UPDATE ON public.portal_users
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 2. OTP VERIFICATIONS TABLE (Mandatory Registration & Login 6-Digit OTP Hashes)
CREATE TABLE IF NOT EXISTS public.otp_verifications (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES public.portal_users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    hashed_otp TEXT NOT NULL,
    purpose TEXT NOT NULL CHECK (purpose IN ('registration', 'login')),
    registration_data JSONB,
    attempts INT NOT NULL DEFAULT 0,
    is_verified BOOLEAN NOT NULL DEFAULT false,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_otp_email_purpose_created
    ON public.otp_verifications (email, purpose, created_at DESC);

-- Strict RLS: Server-only access via SUPABASE_SECRET_KEY (never expose OTP hashes to browser clients)
ALTER TABLE public.otp_verifications ENABLE ROW LEVEL SECURITY;

-- 3. ADD iOS URL SUPPORT + UPDATE LIVE APK RELEASE ROW IN app_versions
ALTER TABLE public.app_versions
    ADD COLUMN IF NOT EXISTS ios_url TEXT DEFAULT '';

UPDATE public.app_versions
SET
    version = 'v1.0.27',
    apk_url = 'https://github.com/nishtechmark27/career-guide-app/releases/download/v1.0.27/CareerGuide-v1.0.apk',
    file_size = '4.11 MB',
    release_date = '2026-12-08',
    updated_at = now()
WHERE version = 'v1.0.19' OR is_current = true;

-- 4. ENSURE DEFAULT ADMIN + SAMPLE ACCOUNTS EXIST IN portal_users
INSERT INTO public.portal_users (
    id, name, email, phone, password_hash, role, is_active,
    education_level, college, bio, target_career, skills, join_date
)
VALUES
(
    'usr_admin',
    'Platform Administrator',
    'admin@careerguide.com',
    '+91 800-123-4567',
    '$2b$10$HkVBlOk8m6/EVRjFVD9Sc.bO40wUykmg9W7LGcR8zVA89Vpnn6/JG',
    'admin',
    true,
    'System Administrator',
    'Career Guide Headquarters',
    'Platform Administrator managing opportunities, careers, verified links, and student applications.',
    'Administration',
    '["Management", "Platform Ops"]'::jsonb,
    'December 2026'
),
(
    'usr_1',
    'Student User',
    'student@email.com',
    '+91 9000000000',
    '$2b$10$SucAHes9cfU2FTA0Ih1HceiyyE4n1udwhfokojisey3uwaiATfq0u',
    'student',
    true,
    'Undergraduate (3rd Year, Computer Science)',
    'National Institute of Technology',
    'Aspiring AI/ML Engineer passionate about neural networks, data structures, and computer vision.',
    'AI/ML Engineer',
    '["Python", "SQL", "Machine Learning", "Data Analysis", "React"]'::jsonb,
    'October 2026'
)
ON CONFLICT (email) DO NOTHING;

INSERT INTO public.admin_users (email, full_name, role, is_active)
VALUES ('admin@careerguide.com', 'Platform Administrator', 'super_admin', true)
ON CONFLICT (email) DO NOTHING;
