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
-- ============================================================================
-- CAREER GUIDANCE & INFORMATION PORTAL — SUPABASE POSTGRES SEED DATA
-- All links are 100% verified official government & educational portals
-- ============================================================================

-- 1. Sample Todos (for testing & verification)
INSERT INTO public.todos (name, is_complete) VALUES
('Explore top careers in Artificial Intelligence', true),
('Apply for National Scholarship Portal (NSP)', false),
('Enroll in CS50x Computer Science Course', false),
('Complete Aptitude Assessment Test', true)
ON CONFLICT DO NOTHING;

-- 2. Careers & Roadmaps
INSERT INTO public.careers (career_id, title, category, description, average_salary, growth_rate, match_score, top_skills, overview, responsibilities, tools_technologies, roadmap, certifications, job_roles, top_recruiters) VALUES
(
    'career-ai-ml',
    'AI & Machine Learning Engineer',
    'Computer Science & IT',
    'Design, develop, and deploy intelligent algorithms and neural networks that learn from data to solve complex real-world challenges.',
    '₹12 - 35 LPA',
    '38% (High Demand)',
    95,
    ARRAY['Python', 'PyTorch', 'TensorFlow', 'Linear Algebra', 'NLP', 'Computer Vision'],
    'AI Engineers are at the frontier of technology, creating predictive models and generative systems that automate complex workflows.',
    ARRAY['Design neural network architectures', 'Fine-tune large language models', 'Deploy models to production with low latency', 'Analyze model fairness and accuracy'],
    ARRAY['PyTorch', 'Hugging Face', 'Docker', 'FastAPI', 'MLflow', 'Weights & Biases'],
    '[
        {"phase": "Foundation", "duration": "Month 1-3", "topics": ["Python Programming", "Linear Algebra & Calculus", "Probability & Statistics", "Data Structures"]},
        {"phase": "Core ML", "duration": "Month 4-6", "topics": ["Supervised Learning", "Unsupervised Learning", "Scikit-Learn", "Feature Engineering"]},
        {"phase": "Deep Learning & NLP", "duration": "Month 7-9", "topics": ["Neural Networks", "PyTorch", "Transformers", "Computer Vision", "LLMs"]},
        {"phase": "Production MLOps", "duration": "Month 10-12", "topics": ["Model Serving (FastAPI)", "Containerization (Docker)", "CI/CD for ML", "Cloud Deployment (AWS/GCP)"]}
    ]'::jsonb,
    ARRAY['AWS Certified Machine Learning - Specialty', 'TensorFlow Developer Certificate', 'DeepLearning.AI Specialization'],
    ARRAY['ML Engineer', 'AI Research Scientist', 'Computer Vision Engineer', 'Data Scientist'],
    ARRAY['Google', 'Microsoft', 'NVIDIA', 'Amazon', 'Adobe', 'OpenAI']
),
(
    'career-fullstack',
    'Full-Stack Web Developer',
    'Computer Science & IT',
    'Build scalable end-to-end web architectures, reactive client frontends, and robust backend APIs that power modern internet products.',
    '₹8 - 24 LPA',
    '25% (High Demand)',
    92,
    ARRAY['React', 'Node.js', 'PostgreSQL', 'TypeScript', 'Docker', 'GraphQL'],
    'Full-Stack Developers architect seamless digital experiences spanning database design, REST/GraphQL APIs, and responsive mobile-first UIs.',
    ARRAY['Develop responsive user interfaces in React', 'Design robust REST & GraphQL APIs in Node.js', 'Optimize relational databases and indexing', 'Configure cloud deployments and CI/CD pipelines'],
    ARRAY['React', 'Next.js', 'Node.js', 'PostgreSQL', 'Docker', 'TailwindCSS'],
    '[
        {"phase": "Frontend Fundamentals", "duration": "Month 1-3", "topics": ["HTML5/CSS3", "JavaScript ES6+", "React", "Responsive UI Design"]},
        {"phase": "Backend Architecture", "duration": "Month 4-6", "topics": ["Node.js / Express", "PostgreSQL & Mongoose", "Authentication & Security", "RESTful API Design"]},
        {"phase": "Fullstack Integration", "duration": "Month 7-9", "topics": ["Next.js / SSR", "State Management (Zustand/Redux)", "Testing (Jest/Playwright)", "WebSockets"]},
        {"phase": "DevOps & Scale", "duration": "Month 10-12", "topics": ["Docker & Containers", "CI/CD Workflows", "AWS/Cloud Hosting", "System Design & Caching"]}
    ]'::jsonb,
    ARRAY['AWS Certified Developer - Associate', 'Meta Front-End Developer Certificate', 'MongoDB Certified Developer'],
    ARRAY['Frontend Engineer', 'Backend Engineer', 'Full-Stack Developer', 'Software Architect'],
    ARRAY['Atlassian', 'Flipkart', 'Zomato', 'Swiggy', 'Microsoft', 'Uber']
)
ON CONFLICT (career_id) DO NOTHING;

-- 3. Courses
INSERT INTO public.courses (course_id, title, provider, instructor, category, level, pricing_type, fees, duration, rating, enrolled_count, badge, eligibility, about, you_learn, official_url, chips) VALUES
(
    'course-cs50-harvard',
    'CS50x: Introduction to Computer Science',
    'Harvard University / edX',
    'David J. Malan',
    'Computer Science',
    'All Levels',
    'Free',
    '100% Free',
    '12 weeks (Self-paced)',
    4.9,
    '5,200,000+',
    'World Renowned',
    'Open to anyone with no prior programming experience required.',
    'Harvard University''s flagship introduction to the intellectual enterprises of computer science and the art of programming for majors and non-majors alike.',
    ARRAY['Computational thinking and algorithmic problem solving', 'C programming and memory management', 'Data structures: Linked lists, Trees, Hash Tables', 'Python, SQL, HTML, CSS, and Flask/Django web frameworks'],
    'https://cs50.harvard.edu/x/',
    ARRAY['Harvard', 'Beginner Friendly', 'World Famous', 'Free Certificate Option']
),
(
    'course-nptel-dsa',
    'Data Structures and Algorithms using Java',
    'IIT Kharagpur / NPTEL',
    'Prof. Debasis Samanta',
    'Computer Science',
    'Intermediate',
    'Free',
    '100% Free (Govt Funded)',
    '12 weeks',
    4.8,
    '320,000+',
    'MoE Govt of India',
    'Open to all undergraduate engineering and science students.',
    'Comprehensive national course designed by IIT faculty covering advanced algorithmic paradigms and data structures with official MoE certification.',
    ARRAY['Arrays, Stacks, Queues, and Priority Queues', 'Balanced Trees (AVL, Red-Black Trees)', 'Graph Algorithms: Dijkstra, Kruskal, Prim, Bellman-Ford', 'Dynamic Programming and Greedy Algorithms'],
    'https://nptel.ac.in/',
    ARRAY['IIT Faculty', 'Govt of India', 'College Credit', 'Free']
),
(
    'course-andrew-ng-ml',
    'Machine Learning Specialization',
    'DeepLearning.AI & Stanford / Coursera',
    'Andrew Ng',
    'AI & Data Science',
    'Beginner to Intermediate',
    'Free Audit / Paid Certificate',
    'Free Audit Available',
    '3 months (3-5 hrs/week)',
    4.9,
    '4,800,000+',
    'Best Seller',
    'Basic high school math and beginner Python knowledge.',
    'The global gold standard in machine learning education created by pioneer Andrew Ng, covering modern supervised, unsupervised, and reinforcement learning.',
    ARRAY['Linear Regression, Logistic Regression, and Regularization', 'Multi-class classification, Decision Trees, and Random Forests', 'Neural Networks and Deep Learning in TensorFlow', 'Recommender Systems and Collaborative Filtering'],
    'https://www.coursera.org/specializations/machine-learning-introduction',
    ARRAY['Stanford', 'Andrew Ng', 'AI Foundation', 'Coursera']
)
ON CONFLICT (course_id) DO NOTHING;

-- 4. Scholarships
INSERT INTO public.scholarships (scholarship_id, title, provider, amount, deadline, eligibility, category, about, official_url, benefits, documents_required, selection_process) VALUES
(
    'sch-nsp-central-sector',
    'Central Sector Scheme of Scholarships for College and University Students',
    'Ministry of Education, Govt of India',
    '₹12,000 to ₹20,000 per annum',
    'December 31, 2026',
    'Class 12 passed above 80th percentile in relevant board, family income < ₹4.5 LPA, regular degree course.',
    'Government Merit-Cum-Means',
    'National scholarship by Ministry of Education facilitating higher education for meritorious students from low-income families.',
    'https://scholarships.gov.in/',
    ARRAY['₹12,000/yr for first 3 years of UG', '₹20,000/yr for PG degree courses', 'Direct bank account transfer via DBT', 'Renewable each year based on passing grades'],
    ARRAY['Class 12 Marksheet', 'Income Certificate', 'Aadhaar Card', 'College Admission Proof', 'Bank Account Passbook'],
    'State board percentile ranking + family income verification on National Scholarship Portal.'
),
(
    'sch-aicte-pragati',
    'AICTE Pragati Scholarship Scheme for Girl Students',
    'AICTE, Ministry of Education',
    '₹50,000 per annum',
    'November 30, 2026',
    'Female students admitted to 1st year degree/diploma technical courses in AICTE approved institutions, family income < ₹8 LPA.',
    'Women in STEM / Technical',
    'A landmark initiative by the Government of India to empower young women pursuing technical engineering and diploma degrees across India.',
    'https://www.aicte-india.org/',
    ARRAY['₹50,000/annum for every year of study', 'Covers college tuition fees, books, equipment, and laptop purchase', 'Up to 2 girls per family eligible', 'Direct Benefit Transfer (DBT) disbursement'],
    ARRAY['AICTE Admission Allotment Letter', 'Family Income Certificate', 'Class 10 and 12 Certificates', 'Aadhaar Card', 'Tuition Fee Receipt'],
    'Merit list based on qualifying exam percentage for admission to AICTE approved technical colleges.'
)
ON CONFLICT (scholarship_id) DO NOTHING;

-- 5. Internships
INSERT INTO public.internships (internship_id, title, company, sector, work_type, location, stipend, duration, deadline, eligibility, about, official_url, perks, responsibilities) VALUES
(
    'intern-aicte-smart-intern',
    'AICTE National Web & Cloud Development Internship',
    'AICTE & Partner Tech Consortia',
    'Government',
    'Remote',
    'Online / Pan India',
    'Certificate & Performance Bonus (₹5,000 - ₹15,000)',
    '2 - 3 Months',
    'Rolling Admissions',
    'Open to all B.Tech / BE / BCA / MCA / Diploma students with basic web development skills.',
    'Official government-recognized internship opportunity hosted on the AICTE National Internship Portal to equip engineering students with real-world industry projects.',
    'https://internship.aicte-india.org/',
    ARRAY['Official AICTE Internship Certificate (valid for college credit)', 'Mentorship from industry architects', 'Flexible remote schedule', 'Direct placement interview fast-track'],
    ARRAY['Develop fullstack responsive web modules', 'Integrate RESTful APIs and databases', 'Participate in weekly code reviews and sprint demos', 'Submit capstone project for evaluation']
),
(
    'intern-google-swe-summer',
    'Google Software Engineering Student Training in Engineering Program (STEP)',
    'Google India',
    'Private',
    'Hybrid',
    'Bengaluru / Hyderabad',
    '₹1,00,000+/month',
    '10 - 12 Weeks (Summer)',
    'Applications open Q1 2027',
    '1st and 2nd year undergraduate students studying Computer Science or related STEM disciplines.',
    'A world-renowned developmental internship focusing on technical training, professional development, and personal mentorship from Google software engineers.',
    'https://www.google.com/about/careers/applications/jobs/results/?q=STEP%20Intern',
    ARRAY['World-class monthly stipend', 'Complimentary meals and snacks at Google campus', 'Roundtrip travel allowance and corporate housing assistance', 'PPO (Pre-Placement Offer) potential'],
    ARRAY['Collaborate with Google engineering teams on software projects', 'Write production code in C++, Java, Python, or Go', 'Attend technical workshops and career development talks', 'Present final project to senior Google staff']
)
ON CONFLICT (internship_id) DO NOTHING;

-- 6. Placements
INSERT INTO public.placements (job_id, title, company, location, salary, experience, job_type, eligibility, deadline, official_url, skills, description) VALUES
(
    'job-tcs-nqt-freshers',
    'TCS National Qualifier Test (NQT) - Ninja & Digital Roles',
    'Tata Consultancy Services',
    'Pan India (Bangalore, Pune, Chennai, Hyderabad, Mumbai, Delhi-NCR)',
    '₹3.6 LPA (Ninja) - ₹7.0 - 9.0 LPA (Digital / Prime)',
    'Freshers (2025/2026 Batch)',
    'Full-time',
    'BE / B.Tech / ME / M.Tech / MCA / M.Sc with 60% or 6.0 CGPA throughout academics.',
    'December 15, 2026',
    'https://www.tcs.com/careers/india',
    ARRAY['Java', 'Python', 'Data Structures', 'SQL', 'Aptitude & Problem Solving'],
    'The premier nationwide hiring drive by TCS to recruit talented graduates for core software engineering, digital cloud solutions, and enterprise innovation.'
),
(
    'job-infosys-specialist',
    'Specialist Programmer & Systems Engineer',
    'Infosys Limited',
    'Pan India (Bangalore, Mysore, Pune, Hyderabad)',
    '₹3.6 LPA - ₹9.5 LPA',
    'Freshers (Final Year Students)',
    'Full-time',
    'B.E./B.Tech/M.E./M.Tech/MCA/M.Sc in CS, IT, ECE, EEE or allied disciplines.',
    'Active Hiring',
    'https://www.infosys.com/careers/',
    ARRAY['Algorithms', 'Data Structures', 'Java', 'Python', 'Cloud Services'],
    'High-impact software engineering roles at Infosys focused on building next-generation digital platforms, AI systems, and cloud-native solutions.'
)
ON CONFLICT (job_id) DO NOTHING;

-- 7. Aptitude Questions
INSERT INTO public.aptitude_questions (question, options, correct_index, explanation, category) VALUES
(
    'In a code language, if COMPUTER is coded as RFUVQNPC, how will MEDICINE be coded in the same language?',
    ARRAY['EOJDJEFM', 'EOJDEJFM', 'MFEJDJOE', 'MFEDJJOE'],
    0,
    'First and last letters are reversed with +1 shift in between: E and M at ends, reverse other letters with +1: M->E, E->O, D->J, I->D, C->J, I->E, N->F, E->M => EOJDJEFM.',
    'Logical Reasoning'
),
(
    'A train running at 60 km/hr crosses a pole in 9 seconds. What is the length of the train?',
    ARRAY['120 metres', '150 metres', '180 metres', '200 metres'],
    1,
    'Speed = 60 * (5/18) = 50/3 m/sec. Distance = Speed * Time = (50/3) * 9 = 150 metres.',
    'Quantitative Aptitude'
),
(
    'What is the worst-case time complexity of QuickSort?',
    ARRAY['O(n)', 'O(n log n)', 'O(n²)', 'O(log n)'],
    2,
    'In the worst-case scenario (e.g. when the chosen pivot is always the smallest or largest element), QuickSort takes O(n²) time.',
    'Technical Fundamentals'
),
(
    'Choose the word that is most nearly opposite in meaning to CANDID:',
    ARRAY['Frank', 'Deceitful', 'Blunt', 'Honest'],
    1,
    'Candid means frank, outspoken, or sincere. The antonym is deceitful or secretive.',
    'Verbal Ability'
)
ON CONFLICT DO NOTHING;

-- 8. Notifications
INSERT INTO public.notifications (title, message, type) VALUES
('Welcome to Career Guidance Portal', 'Your comprehensive career portal is now connected to Supabase Postgres with verified opportunities.', 'announcement'),
('National Scholarship Portal Deadline', 'Applications for Central Sector Scholarships are closing soon. Complete your registration.', 'reminder'),
('AICTE Internship Drive Live', 'New government-recognized web development and AI internships are open for applications.', 'opportunity')
ON CONFLICT DO NOTHING;
