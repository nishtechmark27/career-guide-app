import React, { useState, useMemo } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Compass, Briefcase, GraduationCap, Award, BookOpen, Bell, Sparkles, Brain,
  Download, Smartphone, CheckCircle2, ArrowRight, ExternalLink, Search,
  ShieldCheck, X, Menu, UserPlus, RefreshCw, Lock
} from 'lucide-react';
import { DEFAULT_WEBSITE_CONTENT } from '../services/portalService';

const FEATURE_ICON_MAP = {
  career: Compass,
  aptitude: Brain,
  jobs: Briefcase,
  internships: GraduationCap,
  scholarships: Award,
  courses: BookOpen,
  recommendations: Sparkles,
  notifications: Bell
};

export const PublicWebsite = ({
  catalog,
  onNavigateLogin,
  isAdminLoggedIn,
  onOpenAdmin
}) => {
  const {
    websiteContent,
    jobs = [],
    internships = [],
    scholarships = [],
    courses = [],
    currentAppVersion
  } = catalog || {};
  const cms = websiteContent ? { ...DEFAULT_WEBSITE_CONTENT, ...websiteContent } : DEFAULT_WEBSITE_CONTENT;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [viewAllType, setViewAllType] = useState(null); // 'jobs' | 'internships' | 'scholarships' | 'courses'
  const [modalSearch, setModalSearch] = useState('');
  const [legalModal, setLegalModal] = useState(null); // 'privacy' | 'terms'
  const [downloadPlatform, setDownloadPlatform] = useState('android'); // 'android' | 'ios'

  const viewAllItems = useMemo(() => {
    if (!viewAllType) return [];
    const listMap = { jobs, internships, scholarships, courses };
    const list = listMap[viewAllType] || [];
    const q = modalSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter((item) =>
      `${item.title} ${item.company || item.provider} ${item.location || ''} ${item.category || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [viewAllType, modalSearch, jobs, internships, scholarships, courses]);

  const apkEnabled = currentAppVersion?.is_download_enabled !== false && Boolean(currentAppVersion?.apk_url);
  const apkUrl = currentAppVersion?.apk_url || '';
  const iosDownloadHref = currentAppVersion?.ios_url || './CareerGuide-iOS.mobileconfig';
  const iosQrUrl =
    currentAppVersion?.ios_url ||
    (typeof window !== 'undefined'
      ? `${window.location.origin}/CareerGuide-iOS.mobileconfig`
      : 'https://nishtechmark27.github.io/career-guide-app/');

  return (
    <div style={{ minHeight: '100vh', background: '#ffffff', color: '#0f172a' }}>
      {/* Announcement Strip */}
      {cms.announcement_banner && (
        <div className="announcement-strip">
          <span>✨ {cms.announcement_banner}</span>
        </div>
      )}

      {/* A. Navigation Bar */}
      <header className="public-navbar">
        <div className="container navbar-inner">
          <a href="#home" className="brand-logo">
            <div className="brand-icon-box">
              <GraduationCap size={22} />
            </div>
            <span>Career Guidance</span>
          </a>

          <nav className="nav-links-row" aria-label="Primary Navigation">
            <a href="#home" className="nav-link-item">Home</a>
            <a href="#about" className="nav-link-item">About Us</a>
            <a href="#opportunities" className="nav-link-item">Opportunities</a>
            <a href="#features" className="nav-link-item">Features</a>
            <a href="#administration" className="nav-link-item">For Admins</a>
            <a href="#download" className="nav-link-item">Download App</a>
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {isAdminLoggedIn ? (
              <button className="btn btn-primary" onClick={onOpenAdmin}>
                <ShieldCheck size={16} /> Admin Dashboard
              </button>
            ) : (
              <button className="btn btn-primary" onClick={() => onNavigateLogin('login')}>
                <ShieldCheck size={16} /> Admin Login
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              style={{
                display: 'none',
                background: '#eff6ff',
                border: '1px solid #bfdbfe',
                borderRadius: '10px',
                padding: '8px',
                color: '#2563eb',
                cursor: 'pointer'
              }}
              className="mobile-menu-toggle"
              aria-label="Toggle Menu"
            >
              <Menu size={20} />
            </button>
          </div>
        </div>

        {/* Responsive Mobile Dropdown */}
        {mobileMenuOpen && (
          <div style={{ background: '#ffffff', borderTop: '1px solid #e2e8f0', padding: '16px 24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <a href="#home" onClick={() => setMobileMenuOpen(false)}>Home</a>
            <a href="#about" onClick={() => setMobileMenuOpen(false)}>About Us</a>
            <a href="#opportunities" onClick={() => setMobileMenuOpen(false)}>Opportunities</a>
            <a href="#features" onClick={() => setMobileMenuOpen(false)}>Features</a>
            <a href="#administration" onClick={() => setMobileMenuOpen(false)}>For Admins</a>
            <a href="#download" onClick={() => setMobileMenuOpen(false)}>Download App</a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                if (isAdminLoggedIn) {
                  onOpenAdmin();
                } else {
                  onNavigateLogin('login');
                }
              }}
              style={{ textAlign: 'left', background: 'none', border: 'none', color: '#2563eb', fontWeight: 700, padding: 0, cursor: 'pointer', fontSize: '15px' }}
            >
              {isAdminLoggedIn ? 'Admin Dashboard' : 'Admin Login'}
            </button>
          </div>
        )}
      </header>

      {/* B. Hero Section */}
      <section id="home" className="hero-section">
        <div className="container hero-grid">
          <div>
            <span className="pill-tag">
              <Sparkles size={14} /> Official Career & Scholarship Hub
            </span>
            <h1 className="hero-title">
              {cms.hero_heading.split('.').slice(0, 1).join('.')}.{' '}
              <span className="gradient-text">
                {cms.hero_heading.split('.').slice(1).join('.').trim() || 'Build Your Future.'}
              </span>
            </h1>
            <p className="hero-desc">{cms.hero_description}</p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px' }}>
              <a href="#opportunities" className="btn btn-primary" style={{ padding: '14px 26px', fontSize: '15px' }}>
                Explore Opportunities <ArrowRight size={18} />
              </a>
              <a href="#download" className="btn btn-outline" style={{ padding: '14px 26px', fontSize: '15px' }}>
                <Download size={18} /> Download Application
              </a>
            </div>

            {/* Live Connected Counts Strip */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '28px', marginTop: '36px', paddingTop: '24px', borderTop: '1px solid #e2e8f0' }}>
              <div>
                <div style={{ fontSize: '24px', fontWeight: 800, color: '#2563eb' }}>{jobs.length + internships.length}+</div>
                <div style={{ fontSize: '13px', color: '#64748b' }}>Verified Jobs & Internships</div>
              </div>
              <div>
                <div style={{ fontSize: '24px', fontWeight: 800, color: '#7c3aed' }}>{scholarships.length}+</div>
                <div style={{ fontSize: '13px', color: '#64748b' }}>Active Scholarships</div>
              </div>
              <div>
                <div style={{ fontSize: '24px', fontWeight: 800, color: '#0ea5e9' }}>{courses.length}+</div>
                <div style={{ fontSize: '13px', color: '#64748b' }}>Curated Courses</div>
              </div>
            </div>
          </div>

          {/* Modern EdTech Illustration Card */}
          <div style={{ position: 'relative' }}>
            <div style={{
              background: 'linear-gradient(135deg, #eff6ff 0%, #f5f3ff 100%)',
              borderRadius: '28px',
              padding: '28px',
              border: '1px solid #dbeafe',
              boxShadow: '0 24px 50px rgba(37, 99, 235, 0.12)'
            }}>
              <svg viewBox="0 0 480 340" width="100%" height="auto" role="img" aria-label="Students and career technology illustration">
                <defs>
                  <linearGradient id="skyGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" />
                    <stop offset="100%" stopColor="#7c3aed" />
                  </linearGradient>
                  <linearGradient id="softBlue" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#dbeafe" />
                    <stop offset="100%" stopColor="#ede9fe" />
                  </linearGradient>
                </defs>
                <rect x="20" y="20" width="440" height="300" rx="22" fill="#ffffff" stroke="#dbeafe" strokeWidth="2" />
                <rect x="44" y="46" width="190" height="18" rx="9" fill="#eff6ff" />
                <circle cx="56" cy="55" r="5" fill="#2563eb" />
                <rect x="70" y="51" width="120" height="8" rx="4" fill="#93c5fd" />

                {/* Analytics Card inside illustration */}
                <rect x="44" y="84" width="220" height="130" rx="16" fill="url(#softBlue)" />
                <text x="64" y="114" fill="#1e3a8a" fontSize="14" fontWeight="700" fontFamily="Inter, sans-serif">Career Readiness</text>
                <rect x="64" y="132" width="180" height="10" rx="5" fill="#ffffff" />
                <rect x="64" y="132" width="152" height="10" rx="5" fill="url(#skyGrad)" />
                <text x="64" y="164" fill="#475569" fontSize="12" fontFamily="Inter, sans-serif">94% Match · AI / Data Science</text>
                <rect x="64" y="178" width="96" height="22" rx="11" fill="#ffffff" />
                <text x="78" y="193" fill="#2563eb" fontSize="11" fontWeight="700" fontFamily="Inter, sans-serif">Verified Path</text>

                {/* Right Floating Milestone Nodes */}
                <rect x="284" y="64" width="152" height="68" rx="14" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
                <circle cx="310" cy="98" r="14" fill="#ecfdf5" />
                <path d="M304 98l4 4 8-8" stroke="#059669" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                <text x="334" y="94" fill="#0f172a" fontSize="12" fontWeight="700" fontFamily="Inter, sans-serif">Scholarships</text>
                <text x="334" y="111" fill="#64748b" fontSize="11" fontFamily="Inter, sans-serif">Direct Official Links</text>

                <rect x="284" y="148" width="152" height="68" rx="14" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
                <circle cx="310" cy="182" r="14" fill="#eff6ff" />
                <rect x="303" y="176" width="14" height="11" rx="2" stroke="#2563eb" strokeWidth="2" fill="none" />
                <text x="334" y="178" fill="#0f172a" fontSize="12" fontWeight="700" fontFamily="Inter, sans-serif">Internships</text>
                <text x="334" y="195" fill="#64748b" fontSize="11" fontFamily="Inter, sans-serif">Govt &amp; Tech Roles</text>

                {/* Bottom Roadmap Progress */}
                <rect x="44" y="232" width="392" height="64" rx="14" fill="#f8fbff" stroke="#dbeafe" strokeWidth="1.5" />
                <circle cx="80" cy="264" r="16" fill="url(#skyGrad)" />
                <text x="76" y="269" fill="#ffffff" fontSize="13" fontWeight="700" fontFamily="Inter, sans-serif">1</text>
                <line x1="96" y1="264" x2="194" y2="264" stroke="#93c5fd" strokeWidth="3" />
                <circle cx="210" cy="264" r="16" fill="url(#skyGrad)" />
                <text x="206" y="269" fill="#ffffff" fontSize="13" fontWeight="700" fontFamily="Inter, sans-serif">2</text>
                <line x1="226" y1="264" x2="324" y2="264" stroke="#cbd5e1" strokeWidth="3" strokeDasharray="5 4" />
                <circle cx="340" cy="264" r="16" fill="#ede9fe" stroke="#7c3aed" strokeWidth="2" />
                <text x="336" y="269" fill="#7c3aed" fontSize="13" fontWeight="700" fontFamily="Inter, sans-serif">3</text>
                <text x="368" y="268" fill="#334155" fontSize="12" fontWeight="600" fontFamily="Inter, sans-serif">Hired!</text>
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* C. About the Platform */}
      <section id="about" className="section-block">
        <div className="container">
          <div className="section-header">
            <span className="pill-tag pill-purple">About the Platform</span>
            <h2 className="section-title">Built to Guide Every Student Step by Step</h2>
            <p className="section-subtitle">{cms.about_intro}</p>
          </div>

          <div className="grid-3" style={{ marginBottom: '28px' }}>
            <div className="light-card">
              <span className="pill-tag">Our Purpose</span>
              <h3 style={{ fontSize: '19px', fontWeight: 700, margin: '12px 0 8px' }}>Clarity Without Noise</h3>
              <p style={{ fontSize: '14px', color: '#475569' }}>{cms.about_purpose}</p>
            </div>
            <div className="light-card">
              <span className="pill-tag pill-purple">Our Mission</span>
              <h3 style={{ fontSize: '19px', fontWeight: 700, margin: '12px 0 8px' }}>Accessible Guidance</h3>
              <p style={{ fontSize: '14px', color: '#475569' }}>{cms.about_mission}</p>
            </div>
            <div className="light-card">
              <span className="pill-tag pill-green">Our Vision</span>
              <h3 style={{ fontSize: '19px', fontWeight: 700, margin: '12px 0 8px' }}>Confident Transitions</h3>
              <p style={{ fontSize: '14px', color: '#475569' }}>{cms.about_vision}</p>
            </div>
          </div>

          {/* Student Benefits Strip */}
          <div className="light-card" style={{ background: 'linear-gradient(135deg, #f8fbff 0%, #f5f3ff 100%)', borderColor: '#dbeafe' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '4px' }}>How Students Benefit</h3>
                <p style={{ fontSize: '14px', color: '#64748b' }}>
                  Informed career choices powered by assessments, curated opportunities, and direct official links.
                </p>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                {(cms.student_benefits || []).map((benefit, idx) => (
                  <span key={idx} className="pill-tag" style={{ background: '#ffffff' }}>
                    <CheckCircle2 size={14} color="#2563eb" /> {benefit}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* D. Application Features */}
      <section id="features" className="section-block section-soft-bg">
        <div className="container">
          <div className="section-header">
            <span className="pill-tag">Platform Capabilities</span>
            <h2 className="section-title">Everything You Need in One Portal</h2>
            <p className="section-subtitle">
              Synchronized seamlessly across this website and our Android mobile application.
            </p>
          </div>

          <div className="grid-4">
            {(cms.features_list || []).map((feat, idx) => {
              const Icon = FEATURE_ICON_MAP[feat.key] || Sparkles;
              const isPurple = idx % 2 === 1;
              return (
                <div key={feat.key || idx} className="light-card">
                  <div style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '14px',
                    background: isPurple ? '#f5f3ff' : '#eff6ff',
                    color: isPurple ? '#7c3aed' : '#2563eb',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '16px'
                  }}>
                    <Icon size={22} />
                  </div>
                  <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '8px' }}>{feat.title}</h3>
                  <p style={{ fontSize: '13.5px', color: '#475569', lineHeight: 1.6 }}>{feat.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* E. Live Opportunities Preview */}
      <section id="opportunities" className="section-block">
        <div className="container">
          <div className="section-header">
            <span className="pill-tag pill-purple">Live Connected Database</span>
            <h2 className="section-title">Explore Verified Opportunities</h2>
            <p className="section-subtitle">
              Real-time listings synced directly from our database. Every Apply and Enroll button opens the verified official portal.
            </p>
          </div>

          <div className="grid-2">
            {/* Latest Jobs */}
            <OpportunityPreviewBlock
              title="Latest Jobs"
              icon={Briefcase}
              accent="#2563eb"
              items={jobs.slice(0, 2)}
              type="jobs"
              onViewAll={() => { setViewAllType('jobs'); setModalSearch(''); }}
            />
            {/* Latest Internships */}
            <OpportunityPreviewBlock
              title="Latest Internships"
              icon={GraduationCap}
              accent="#7c3aed"
              items={internships.slice(0, 2)}
              type="internships"
              onViewAll={() => { setViewAllType('internships'); setModalSearch(''); }}
            />
            {/* Latest Scholarships */}
            <OpportunityPreviewBlock
              title="Latest Scholarships"
              icon={Award}
              accent="#0ea5e9"
              items={scholarships.slice(0, 2)}
              type="scholarships"
              onViewAll={() => { setViewAllType('scholarships'); setModalSearch(''); }}
            />
            {/* Latest Courses */}
            <OpportunityPreviewBlock
              title="Latest Courses"
              icon={BookOpen}
              accent="#059669"
              items={courses.slice(0, 2)}
              type="courses"
              onViewAll={() => { setViewAllType('courses'); setModalSearch(''); }}
            />
          </div>
        </div>
      </section>

      {/* F. How It Works */}
      <section id="how-it-works" className="section-block section-soft-bg">
        <div className="container">
          <div className="section-header">
            <span className="pill-tag">Simple 5-Step Journey</span>
            <h2 className="section-title">How It Works</h2>
            <p className="section-subtitle">Start your career journey in minutes with verified OTP security.</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '18px' }}>
            {[
              { step: '01', title: 'Create an account', desc: 'Sign up with email and phone and verify instantly via 6-digit OTP.' },
              { step: '02', title: 'Complete your profile', desc: 'Add your stream, skills, interests, and career goals.' },
              { step: '03', title: 'Explore career opportunities', desc: 'Take aptitude tests and explore personalized career roadmaps.' },
              { step: '04', title: 'Discover courses & scholarships', desc: 'Filter free courses, internships, and scholarships tailored to you.' },
              { step: '05', title: 'Apply through official websites', desc: 'Click Apply or Enroll to open verified official application portals.' }
            ].map((item) => (
              <div key={item.step} className="light-card" style={{ textAlign: 'left' }}>
                <div style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, #2563eb, #7c3aed)',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '14px'
                }}>
                  {item.step}
                </div>
                <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '6px' }}>{item.title}</h3>
                <p style={{ fontSize: '13.5px', color: '#475569' }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Platform Administration & Professional Onboarding Explanation */}
      <section id="administration" className="section-block" style={{ background: '#ffffff' }}>
        <div className="container">
          <div style={{
            borderRadius: '28px',
            padding: '44px 36px',
            background: 'linear-gradient(135deg, #f8fbff 0%, #eff6ff 55%, #f5f3ff 100%)',
            border: '1px solid #dbeafe'
          }}>
            <div style={{ textAlign: 'center', maxWidth: '800px', margin: '0 auto 36px' }}>
              <span className="pill-tag pill-purple">
                <ShieldCheck size={14} /> Platform Administration &amp; Governance
              </span>
              <h2 className="section-title" style={{ marginTop: '14px', marginBottom: '14px', fontSize: 'clamp(28px, 3.6vw, 40px)' }}>
                How Administrators &amp; Career Professionals Power This Portal
              </h2>
              <p style={{ fontSize: '16.5px', color: '#475569', lineHeight: 1.75 }}>
                Verified institutional counselors, placement officers, and platform administrators manage the entire Career Guidance ecosystem through our OTP-secured Admin Dashboard — reviewing opportunities, controlling live visibility across this website and the mobile application, managing student accounts, publishing verified Android releases, and keeping every link authentic.
              </p>
            </div>

            <div className="grid-4" style={{ gap: '18px' }}>
              {[
                {
                  icon: ShieldCheck,
                  color: '#2563eb',
                  bg: '#dbeafe',
                  title: 'Verified Opportunity Curation',
                  desc: 'Administrators inspect and publish Jobs, Internships, Scholarships, and Courses with checked official https:// application URLs.'
                },
                {
                  icon: RefreshCw,
                  color: '#0284c7',
                  bg: '#e0f2fe',
                  title: 'Live Website & App Sync',
                  desc: 'Publish, edit, or unpublish listings once in the Admin Dashboard and changes reflect immediately on both this website and the mobile app.'
                },
                {
                  icon: Bell,
                  color: '#7c3aed',
                  bg: '#ede9fe',
                  title: 'Alerts & APK Releases',
                  desc: 'Broadcast deadline notifications to students, manage student accounts, and push updated Android APK downloads with live QR codes.'
                },
                {
                  icon: Lock,
                  color: '#059669',
                  bg: '#d1fae5',
                  title: 'OTP-Secured Audit Trail',
                  desc: 'Professional admins register with verified role details plus mandatory 6-digit Email OTP, with every action logged for transparency.'
                }
              ].map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div key={pillar.title} className="light-card" style={{ padding: '22px', background: '#ffffff' }}>
                    <div style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '13px',
                      background: pillar.bg,
                      color: pillar.color,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: '12px'
                    }}>
                      <Icon size={20} />
                    </div>
                    <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '6px' }}>{pillar.title}</h3>
                    <p style={{ fontSize: '13.5px', color: '#475569', lineHeight: 1.6 }}>{pillar.desc}</p>
                  </div>
                );
              })}
            </div>

            {/* Detailed Breakdown: What Admins Can Access & Work On */}
            <div style={{
              marginTop: '24px',
              background: '#ffffff',
              borderRadius: '20px',
              padding: '26px',
              border: '1px solid #dbeafe'
            }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '18px' }}>
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#0f172a', marginBottom: '4px' }}>
                    What an Administrator Can Access &amp; Work On
                  </h3>
                  <p style={{ fontSize: '13.5px', color: '#64748b' }}>
                    Once verified via Professional Onboarding and 6-digit Email OTP, administrators unlock full operational control over these modules:
                  </p>
                </div>
                <span className="pill-tag" style={{ fontSize: '12px' }}>Role-Based Access • Live Sync</span>
              </div>

              <div className="grid-3" style={{ gap: '14px', marginBottom: '20px' }}>
                {[
                  {
                    title: '1. Public Website CMS',
                    desc: 'Edit hero headlines, announcement banners, about/mission/vision text, student benefits, and portal metadata without touching code.'
                  },
                  {
                    title: '2. Opportunities & Career Catalog',
                    desc: 'Create, edit, publish/unpublish, and remove Jobs, Internships, Scholarships, Courses, and Career Roadmaps with verified official links.'
                  },
                  {
                    title: '3. Student Account Management',
                    desc: 'View registered learners, filter by stream or activity status, and suspend or reactivate accounts when moderation is needed.'
                  },
                  {
                    title: '4. Application & Analytics Oversight',
                    desc: 'Monitor total counts across opportunities, student application activity, and real-time database sync health from the Overview Dashboard.'
                  },
                  {
                    title: '5. Notifications & APK Releases',
                    desc: 'Send important announcements to students, upload new Android APK builds or release links, pause/enable downloads, and refresh QR codes.'
                  },
                  {
                    title: '6. Audit Logs & Portal Security',
                    desc: 'Inspect timestamped administrator activity logs tracking every publish, edit, status change, and deletion across the ecosystem.'
                  }
                ].map((cap) => (
                  <div key={cap.title} style={{
                    padding: '16px',
                    borderRadius: '14px',
                    background: '#f8fbff',
                    border: '1px solid #e2e8f0'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14.5px', fontWeight: 700, color: '#1e3a8a', marginBottom: '6px' }}>
                      <CheckCircle2 size={16} color="#2563eb" />
                      <span>{cap.title}</span>
                    </div>
                    <p style={{ fontSize: '13px', color: '#475569', lineHeight: 1.55 }}>{cap.desc}</p>
                  </div>
                ))}
              </div>

              <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '14px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '12.5px', fontWeight: 700, color: '#475569', marginRight: '4px' }}>Accessible Dashboard Workspaces:</span>
                {[
                  'Dashboard Analytics',
                  'Website CMS',
                  'Jobs',
                  'Internships',
                  'Scholarships',
                  'Courses',
                  'Careers',
                  'Notifications',
                  'Student Accounts',
                  'Applications',
                  'APK Downloads',
                  'Settings & Audit Logs'
                ].map((mod) => (
                  <span key={mod} style={{
                    fontSize: '12px',
                    fontWeight: 600,
                    padding: '4px 10px',
                    borderRadius: '999px',
                    background: '#eff6ff',
                    color: '#2563eb',
                    border: '1px solid #dbeafe'
                  }}>
                    {mod}
                  </span>
                ))}
              </div>
            </div>

            {/* Bottom Call-to-Action after Reading the Full Admin Explanation */}
            <div style={{
              marginTop: '24px',
              padding: '28px 30px',
              borderRadius: '20px',
              background: '#ffffff',
              border: '1px solid #bfdbfe',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '20px',
              boxShadow: '0 8px 24px rgba(37, 99, 235, 0.08)'
            }}>
              <div style={{ maxWidth: '540px' }}>
                <h3 style={{ fontSize: '20px', fontWeight: 800, color: '#0f172a', marginBottom: '6px' }}>
                  Ready to Access the Admin Workspace?
                </h3>
                <p style={{ fontSize: '14px', color: '#475569', lineHeight: 1.6 }}>
                  Sign in with your administrator email and 6-digit OTP, or create a new professional admin account with email verification.
                </p>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ padding: '14px 26px', fontSize: '15px' }}
                  onClick={() => (isAdminLoggedIn ? onOpenAdmin() : onNavigateLogin('login'))}
                >
                  <ShieldCheck size={18} /> {isAdminLoggedIn ? 'Open Admin Dashboard' : 'Go to Admin Login'} <ArrowRight size={17} />
                </button>
                {!isAdminLoggedIn && (
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ padding: '14px 22px', fontSize: '14.5px' }}
                    onClick={() => onNavigateLogin('register')}
                  >
                    <UserPlus size={17} /> Create Professional Admin Account
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* G. Download Application Section */}
      <section id="download" className="section-block">
        <div className="container">
          <div className="download-showcase">
            <div>
              <span className="pill-tag pill-purple">
                <Smartphone size={14} /> Mobile App for Android &amp; iOS
              </span>
              <h2 className="section-title" style={{ marginTop: '14px' }}>
                Your Career Journey, One App Away.
              </h2>
              <p style={{ fontSize: '16px', color: '#334155', marginBottom: '18px' }}>
                Get access to career guidance, scholarships, internships and opportunities directly on your Android phone, iPhone, or iPad.
              </p>

              {/* Platform Switcher */}
              <div style={{ display: 'inline-flex', gap: '8px', background: '#ffffff', padding: '5px', borderRadius: '14px', border: '1px solid #dbeafe', marginBottom: '20px' }}>
                <button
                  type="button"
                  onClick={() => setDownloadPlatform('android')}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '10px',
                    border: 'none',
                    fontSize: '13.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: downloadPlatform === 'android' ? '#2563eb' : 'transparent',
                    color: downloadPlatform === 'android' ? '#ffffff' : '#475569'
                  }}
                >
                  Android (.APK)
                </button>
                <button
                  type="button"
                  onClick={() => setDownloadPlatform('ios')}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '10px',
                    border: 'none',
                    fontSize: '13.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: downloadPlatform === 'ios' ? '#7c3aed' : 'transparent',
                    color: downloadPlatform === 'ios' ? '#ffffff' : '#475569'
                  }}
                >
                  iOS (iPhone / iPad)
                </button>
              </div>

              {/* Version & App Info Pills */}
              <div className="grid-2" style={{ gap: '12px', marginBottom: '24px' }}>
                <div style={{ background: '#ffffff', padding: '12px 14px', borderRadius: '14px', border: '1px solid #dbeafe' }}>
                  <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>VERSION</div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>{currentAppVersion?.version || 'v1.0.36'}</div>
                </div>
                <div style={{ background: '#ffffff', padding: '12px 14px', borderRadius: '14px', border: '1px solid #dbeafe' }}>
                  <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>UPDATED</div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>{currentAppVersion?.release_date || '2026-12-10'}</div>
                </div>
                <div style={{ background: '#ffffff', padding: '12px 14px', borderRadius: '14px', border: '1px solid #dbeafe' }}>
                  <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>
                    {downloadPlatform === 'ios' ? 'PACKAGE FORMAT' : 'APP SIZE'}
                  </div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>
                    {downloadPlatform === 'ios' ? 'iOS Web Clip (.mobileconfig)' : (currentAppVersion?.file_size || '4.11 MB')}
                  </div>
                </div>
                <div style={{ background: '#ffffff', padding: '12px 14px', borderRadius: '14px', border: '1px solid #dbeafe' }}>
                  <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>
                    {downloadPlatform === 'ios' ? 'MINIMUM iOS' : 'MINIMUM ANDROID'}
                  </div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>
                    {downloadPlatform === 'ios' ? 'iOS 14.0+ / iPadOS' : (currentAppVersion?.min_android_version || 'Android 7.0+')}
                  </div>
                </div>
              </div>

              {/* Action Download Buttons (Android & iOS) */}
              {apkEnabled ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                  <a
                    href={apkUrl}
                    download={`CareerGuide-${currentAppVersion?.version || 'latest'}.apk`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={downloadPlatform === 'android' ? 'btn btn-primary' : 'btn btn-outline'}
                    style={{ padding: '14px 22px', fontSize: '14.5px' }}
                  >
                    <Download size={18} /> Download Android (.APK)
                  </a>
                  <a
                    href={iosDownloadHref}
                    download={currentAppVersion?.ios_url ? undefined : 'CareerGuide-iOS.mobileconfig'}
                    target={currentAppVersion?.ios_url ? '_blank' : undefined}
                    rel={currentAppVersion?.ios_url ? 'noopener noreferrer' : undefined}
                    className={downloadPlatform === 'ios' ? 'btn btn-primary' : 'btn btn-outline'}
                    style={{ padding: '14px 22px', fontSize: '14.5px' }}
                  >
                    <Download size={18} /> Download for iOS (.mobileconfig)
                  </a>
                </div>
              ) : (
                <div className="pill-tag pill-amber" style={{ padding: '12px 18px', fontSize: '13px' }}>
                  Downloads are temporarily paused by administrator. Check back shortly.
                </div>
              )}

              {/* Install Instructions */}
              <div style={{ marginTop: '20px', background: 'rgba(255,255,255,0.75)', padding: '14px 16px', borderRadius: '14px', border: '1px solid #dbeafe' }}>
                <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '6px', color: '#1e3a8a' }}>
                  {downloadPlatform === 'ios' ? 'iPhone & iPad Installation Guide' : 'Quick Android Installation Guide'}
                </div>
                {downloadPlatform === 'ios' ? (
                  <ol style={{ paddingLeft: '18px', fontSize: '13px', color: '#475569', lineHeight: 1.7 }}>
                    <li>Open this page in <strong>Safari</strong> on your iPhone/iPad and tap <strong>Download for iOS (.mobileconfig)</strong> (or scan the iOS QR code).</li>
                    <li>When prompted, tap <strong>Allow</strong> to download the Career Guide configuration profile.</li>
                    <li>Open iPhone <strong>Settings → Profile Downloaded → Install</strong> to add the fullscreen Career Guide app to your Home Screen.</li>
                    <li>Alternatively, tap Safari&apos;s <strong>Share</strong> button and choose <strong>Add to Home Screen</strong>.</li>
                  </ol>
                ) : (
                  <ol style={{ paddingLeft: '18px', fontSize: '13px', color: '#475569', lineHeight: 1.7 }}>
                    <li>Tap <strong>Download Android (.APK)</strong> or scan the QR code with your phone camera.</li>
                    <li>Open the downloaded <code>CareerGuide.apk</code> file from your notifications or Downloads folder.</li>
                    <li>If prompted, select <strong>Allow from this source</strong> in Android Settings.</li>
                    <li>Tap <strong>Install</strong> and verify your student account via Email OTP.</li>
                  </ol>
                )}
              </div>
            </div>

            {/* Mobile Mockup + Live QR Code */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '24px', justifyContent: 'center', alignItems: 'center' }}>
              <div className="phone-preview-card">
                <div style={{ background: 'linear-gradient(135deg, #2563eb, #7c3aed)', color: '#ffffff', borderRadius: '22px', padding: '18px 14px', marginBottom: '10px' }}>
                  <div style={{ fontSize: '11px', opacity: 0.85 }}>Career Guidance App</div>
                  <div style={{ fontSize: '16px', fontWeight: 700, marginTop: '4px' }}>Welcome Back, Student</div>
                  <div style={{ marginTop: '10px', background: 'rgba(255,255,255,0.2)', borderRadius: '10px', padding: '8px 10px', fontSize: '12px' }}>
                    🎯 AI Match: 94% AI/ML Engineer
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  {['Jobs', 'Internships', 'Scholarships', 'Courses'].map((lbl) => (
                    <div key={lbl} style={{ background: '#f8fbff', border: '1px solid #dbeafe', borderRadius: '12px', padding: '10px 8px', textAlign: 'center', fontSize: '12px', fontWeight: 600, color: '#2563eb' }}>
                      {lbl}
                    </div>
                  ))}
                </div>
              </div>

              {/* QR Code Card */}
              <div style={{ background: '#ffffff', padding: '20px', borderRadius: '20px', border: '1px solid #dbeafe', textAlign: 'center', boxShadow: '0 10px 25px rgba(37, 99, 235, 0.1)' }}>
                {apkEnabled ? (
                  <QRCodeSVG
                    value={downloadPlatform === 'ios' ? iosQrUrl : apkUrl}
                    size={146}
                    bgColor="#ffffff"
                    fgColor="#0f172a"
                    level="M"
                  />
                ) : (
                  <div style={{ width: '146px', height: '146px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fbff', color: '#64748b', fontSize: '12px' }}>
                    Publishing Pending
                  </div>
                )}
                <div style={{ fontSize: '13px', fontWeight: 700, marginTop: '12px', color: '#0f172a' }}>
                  {downloadPlatform === 'ios' ? 'Scan to Install on iOS' : 'Scan to Download APK'}
                </div>
                <div style={{ fontSize: '11.5px', color: '#64748b' }}>
                  {downloadPlatform === 'ios' ? 'Downloads CareerGuide-iOS.mobileconfig' : `Points directly to ${currentAppVersion?.version}`}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* H. Light Footer */}
      <footer style={{ background: '#f8fbff', borderTop: '1px solid #e2e8f0', padding: '56px 0 32px' }}>
        <div className="container">
          <div className="grid-4" style={{ marginBottom: '36px' }}>
            <div>
              <div className="brand-logo" style={{ marginBottom: '12px' }}>
                <div className="brand-icon-box" style={{ width: '34px', height: '34px' }}>
                  <GraduationCap size={18} />
                </div>
                <span>Career Guidance</span>
              </div>
              <p style={{ fontSize: '13.5px', color: '#64748b', lineHeight: 1.6 }}>{cms.footer_tagline}</p>
            </div>

            <div>
              <h4 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '12px' }}>Quick Links</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13.5px', color: '#475569' }}>
                <a href="#home">Home</a>
                <a href="#about">About Us</a>
                <a href="#opportunities">Opportunities</a>
                <a href="#features">Features</a>
                <a href="#download">Download App</a>
              </div>
            </div>

            <div>
              <h4 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '12px' }}>Legal &amp; Portal</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13.5px', color: '#475569', alignItems: 'flex-start' }}>
                <button type="button" onClick={() => setLegalModal('privacy')} style={{ background: 'none', border: 'none', color: '#475569', cursor: 'pointer', fontSize: '13.5px' }}>
                  Privacy Policy
                </button>
                <button type="button" onClick={() => setLegalModal('terms')} style={{ background: 'none', border: 'none', color: '#475569', cursor: 'pointer', fontSize: '13.5px' }}>
                  Terms and Conditions
                </button>
                <button type="button" onClick={() => onNavigateLogin('login')} style={{ background: 'none', border: 'none', color: '#2563eb', cursor: 'pointer', fontSize: '13.5px', fontWeight: 600 }}>
                  Administrator Login
                </button>
                <button type="button" onClick={() => onNavigateLogin('register')} style={{ background: 'none', border: 'none', color: '#7c3aed', cursor: 'pointer', fontSize: '13.5px', fontWeight: 600 }}>
                  Create Professional Admin Account
                </button>
              </div>
            </div>

            <div>
              <h4 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '12px' }}>Connect &amp; Download</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13.5px', color: '#475569' }}>
                {cms.social_links?.github && <a href={cms.social_links.github} target="_blank" rel="noopener noreferrer">GitHub Repository ↗</a>}
                {cms.social_links?.linkedin && <a href={cms.social_links.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>}
                {cms.social_links?.twitter && <a href={cms.social_links.twitter} target="_blank" rel="noopener noreferrer">X (Twitter) ↗</a>}
                {apkEnabled && <a href={apkUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#2563eb', fontWeight: 600 }}>Download APK ({currentAppVersion?.version})</a>}
              </div>
            </div>
          </div>

          <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '20px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '12px', fontSize: '13px', color: '#64748b' }}>
            <span>© 2026 Career Guidance and Information Portal. All rights reserved.</span>
            <span>Official Career &amp; Scholarship Hub</span>
          </div>
        </div>
      </footer>

      {/* View All Opportunities Modal */}
      {viewAllType && (
        <div className="modal-overlay" onClick={() => setViewAllType(null)}>
          <div className="modal-card" style={{ maxWidth: '840px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h3 style={{ fontSize: '20px', fontWeight: 800, textTransform: 'capitalize' }}>All Verified {viewAllType}</h3>
                <p style={{ fontSize: '13px', color: '#64748b' }}>Live listings synchronized with our Supabase &amp; Portal backend.</p>
              </div>
              <button type="button" onClick={() => setViewAllType(null)} style={{ background: '#eff6ff', border: 'none', borderRadius: '10px', padding: '8px', cursor: 'pointer', color: '#2563eb' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ position: 'relative', marginBottom: '18px' }}>
              <Search size={16} color="#64748b" style={{ position: 'absolute', left: '14px', top: '13px' }} />
              <input
                type="text"
                className="input-field"
                style={{ paddingLeft: '40px' }}
                placeholder={`Filter ${viewAllType} by title, organization, or location...`}
                value={modalSearch}
                onChange={(e) => setModalSearch(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {viewAllItems.map((item) => (
                <div key={item.id} className="light-card" style={{ padding: '16px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '14px' }}>
                  <div style={{ flex: '1 1 320px' }}>
                    <div style={{ fontWeight: 700, fontSize: '15.5px' }}>{item.title}</div>
                    <div style={{ fontSize: '13px', color: '#64748b', marginTop: '2px' }}>
                      {item.company || item.provider} · {item.location || item.duration || item.category} · {item.salary || item.stipend || item.amount || item.fees}
                    </div>
                    {item.deadline && (
                      <div style={{ fontSize: '12px', color: '#2563eb', marginTop: '4px', fontWeight: 500 }}>
                        Deadline: {item.deadline}
                      </div>
                    )}
                  </div>
                  {item.officialUrl ? (
                    <a
                      href={item.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-primary"
                      style={{ padding: '9px 16px', fontSize: '13px' }}
                    >
                      {viewAllType === 'courses' ? 'Enroll Now' : 'Apply Now'} <ExternalLink size={14} />
                    </a>
                  ) : null}
                </div>
              ))}
              {viewAllItems.length === 0 && (
                <div style={{ textAlign: 'center', padding: '28px', color: '#64748b', fontSize: '14px' }}>
                  No matching {viewAllType} found.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Privacy Policy / Terms Modal */}
      {legalModal && (
        <div className="modal-overlay" onClick={() => setLegalModal(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ fontSize: '20px', fontWeight: 700 }}>
                {legalModal === 'privacy' ? 'Privacy Policy' : 'Terms and Conditions'}
              </h3>
              <button type="button" onClick={() => setLegalModal(null)} style={{ background: '#eff6ff', border: 'none', borderRadius: '10px', padding: '8px', cursor: 'pointer', color: '#2563eb' }}>
                <X size={18} />
              </button>
            </div>
            <div style={{ fontSize: '14px', color: '#475569', lineHeight: 1.7 }}>
              {legalModal === 'privacy' ? (
                <>
                  <p>Career Guidance and Information Portal protects student accounts with mandatory Email OTP authentication, encrypted passwords, and Supabase Row Level Security.</p>
                  <p style={{ marginTop: '10px' }}>We collect only academic profile preferences needed for career matching and never sell or share personal student details with third-party advertisers.</p>
                </>
              ) : (
                <>
                  <p>All job, internship, scholarship, and course Apply/Enroll actions link students directly to verified official institutions and portals.</p>
                  <p style={{ marginTop: '10px' }}>Users must provide accurate information during registration and respect institution-specific deadlines and eligibility guidelines.</p>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const OpportunityPreviewBlock = ({ title, icon: Icon, accent, items, type, onViewAll }) => (
  <div className="light-card" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div style={{ width: '38px', height: '38px', borderRadius: '12px', background: '#eff6ff', color: accent, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={19} />
        </div>
        <h3 style={{ fontSize: '18px', fontWeight: 700 }}>{title}</h3>
      </div>
      <button type="button" className="btn btn-outline" style={{ padding: '7px 14px', fontSize: '12.5px' }} onClick={onViewAll}>
        View All
      </button>
    </div>

    {items.map((item) => (
      <div
        key={item.id}
        style={{
          padding: '14px',
          borderRadius: '14px',
          background: '#f8fbff',
          border: '1px solid #e2e8f0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px'
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: '14.5px', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {item.title}
          </div>
          <div style={{ fontSize: '12.5px', color: '#64748b' }}>
            {item.company || item.provider} · {item.salary || item.stipend || item.amount || item.fees}
          </div>
        </div>
        {item.officialUrl && (
          <a
            href={item.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary"
            style={{ padding: '7px 12px', fontSize: '12px' }}
          >
            {type === 'courses' ? 'Enroll' : 'Apply'} <ExternalLink size={12} />
          </a>
        )}
      </div>
    ))}

    {items.length === 0 && (
      <div style={{ padding: '20px', textAlign: 'center', fontSize: '13px', color: '#64748b' }}>
        No published {type} yet.
      </div>
    )}
  </div>
);

export default PublicWebsite;
