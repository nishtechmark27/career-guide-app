import React, { useState, useMemo } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Compass, Briefcase, GraduationCap, Award, BookOpen, Bell, Sparkles, Brain,
  Download, Smartphone, CheckCircle2, ArrowRight, ExternalLink, Search, Mail,
  Phone, MapPin, ShieldCheck, FileText, X, Menu, Send, Check
} from 'lucide-react';
import { portalService } from '../services/portalService';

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
    websiteContent: cms,
    jobs = [],
    internships = [],
    scholarships = [],
    courses = [],
    currentAppVersion
  } = catalog;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [viewAllType, setViewAllType] = useState(null); // 'jobs' | 'internships' | 'scholarships' | 'courses'
  const [modalSearch, setModalSearch] = useState('');
  const [legalModal, setLegalModal] = useState(null); // 'privacy' | 'terms'

  // Contact form state
  const [contactForm, setContactForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [contactStatus, setContactStatus] = useState({ sending: false, success: '', error: '' });

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setContactStatus({ sending: true, success: '', error: '' });
    try {
      await portalService.submitContactMessage(contactForm);
      setContactStatus({ sending: false, success: 'Thank you! Your message has been sent to the Career Guidance team.', error: '' });
      setContactForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      setContactStatus({ sending: false, success: '', error: err.message || 'Failed to send message.' });
    }
  };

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
            <a href="#download" className="nav-link-item">Download App</a>
            <a href="#contact" className="nav-link-item">Contact</a>
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {isAdminLoggedIn ? (
              <button className="btn btn-primary" onClick={onOpenAdmin}>
                Admin Dashboard
              </button>
            ) : (
              <>
                <button className="btn btn-outline" onClick={onNavigateLogin}>
                  Login
                </button>
                <a href="#how-it-works" className="btn btn-primary">
                  Get Started
                </a>
              </>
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
            <a href="#download" onClick={() => setMobileMenuOpen(false)}>Download App</a>
            <a href="#contact" onClick={() => setMobileMenuOpen(false)}>Contact</a>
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

      {/* G. Download Application Section */}
      <section id="download" className="section-block">
        <div className="container">
          <div className="download-showcase">
            <div>
              <span className="pill-tag pill-purple">
                <Smartphone size={14} /> Official Android App
              </span>
              <h2 className="section-title" style={{ marginTop: '14px' }}>
                Your Career Journey, One App Away.
              </h2>
              <p style={{ fontSize: '16px', color: '#334155', marginBottom: '22px' }}>
                Get access to career guidance, scholarships, internships and opportunities directly from your mobile device.
              </p>

              {/* Version & App Info Pills */}
              <div className="grid-2" style={{ gap: '12px', marginBottom: '24px' }}>
                <div style={{ background: '#ffffff', padding: '12px 14px', borderRadius: '14px', border: '1px solid #dbeafe' }}>
                  <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>VERSION</div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>{currentAppVersion?.version || 'v1.0.19'}</div>
                </div>
                <div style={{ background: '#ffffff', padding: '12px 14px', borderRadius: '14px', border: '1px solid #dbeafe' }}>
                  <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>UPDATED</div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>{currentAppVersion?.release_date || '2026-12-01'}</div>
                </div>
                <div style={{ background: '#ffffff', padding: '12px 14px', borderRadius: '14px', border: '1px solid #dbeafe' }}>
                  <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>APP SIZE</div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>{currentAppVersion?.file_size || '4.23 MB'}</div>
                </div>
                <div style={{ background: '#ffffff', padding: '12px 14px', borderRadius: '14px', border: '1px solid #dbeafe' }}>
                  <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>MINIMUM ANDROID</div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>{currentAppVersion?.min_android_version || 'Android 7.0+'}</div>
                </div>
              </div>

              {/* Action Download Button */}
              {apkEnabled ? (
                <a
                  href={apkUrl}
                  download={`CareerGuide-${currentAppVersion?.version || 'latest'}.apk`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary"
                  style={{ padding: '15px 28px', fontSize: '15px' }}
                >
                  <Download size={18} /> Download Android App ({currentAppVersion?.version})
                </a>
              ) : (
                <div className="pill-tag pill-amber" style={{ padding: '12px 18px', fontSize: '13px' }}>
                  Downloads are temporarily paused by administrator. Check back shortly.
                </div>
              )}

              {/* Install Instructions */}
              <div style={{ marginTop: '20px', background: 'rgba(255,255,255,0.75)', padding: '14px 16px', borderRadius: '14px', border: '1px solid #dbeafe' }}>
                <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '6px', color: '#1e3a8a' }}>
                  Quick Installation Guide
                </div>
                <ol style={{ paddingLeft: '18px', fontSize: '13px', color: '#475569', lineHeight: 1.7 }}>
                  <li>Tap <strong>Download Android App</strong> or scan the QR code with your phone camera.</li>
                  <li>Open the downloaded <code>CareerGuide.apk</code> file from your notifications or Downloads folder.</li>
                  <li>If prompted, select <strong>Allow from this source</strong> in Android Settings.</li>
                  <li>Tap <strong>Install</strong> and verify your student account via Email OTP.</li>
                </ol>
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
                  <QRCodeSVG value={apkUrl} size={146} bgColor="#ffffff" fgColor="#0f172a" level="M" />
                ) : (
                  <div style={{ width: '146px', height: '146px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fbff', color: '#64748b', fontSize: '12px' }}>
                    Publishing Pending
                  </div>
                )}
                <div style={{ fontSize: '13px', fontWeight: 700, marginTop: '12px', color: '#0f172a' }}>Scan to Download APK</div>
                <div style={{ fontSize: '11.5px', color: '#64748b' }}>Points directly to {currentAppVersion?.version}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="section-block section-soft-bg">
        <div className="container">
          <div className="grid-2" style={{ alignItems: 'start' }}>
            <div>
              <span className="pill-tag">Get In Touch</span>
              <h2 className="section-title">Contact Support &amp; Inquiries</h2>
              <p style={{ color: '#475569', fontSize: '15px', marginBottom: '24px' }}>
                Have a question about an opportunity, scholarship verification, or institutional partnership? Reach out directly.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div className="light-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: '#eff6ff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Mail size={18} />
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 600 }}>Email</div>
                    <div style={{ fontSize: '14px', fontWeight: 600 }}>{cms.contact_email}</div>
                  </div>
                </div>

                <div className="light-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: '#f5f3ff', color: '#7c3aed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Phone size={18} />
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 600 }}>Helpline</div>
                    <div style={{ fontSize: '14px', fontWeight: 600 }}>{cms.contact_phone}</div>
                  </div>
                </div>

                <div className="light-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: '#ecfeff', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <MapPin size={18} />
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 600 }}>Campus Office</div>
                    <div style={{ fontSize: '14px', fontWeight: 600 }}>{cms.contact_address}</div>
                  </div>
                </div>
              </div>
            </div>

            <form className="light-card" onSubmit={handleContactSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <h3 style={{ fontSize: '19px', fontWeight: 700 }}>Send Us a Message</h3>

              {contactStatus.success && (
                <div style={{ padding: '10px 14px', borderRadius: '10px', background: '#ecfdf5', color: '#065f46', fontSize: '13.5px', border: '1px solid #a7f3d0' }}>
                  ✓ {contactStatus.success}
                </div>
              )}
              {contactStatus.error && (
                <div style={{ padding: '10px 14px', borderRadius: '10px', background: '#fef2f2', color: '#b91c1c', fontSize: '13.5px', border: '1px solid #fecaca' }}>
                  {contactStatus.error}
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '5px' }}>Full Name</label>
                <input
                  type="text"
                  required
                  className="input-field"
                  placeholder="Enter your name"
                  value={contactForm.name}
                  onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '5px' }}>Email Address</label>
                <input
                  type="email"
                  required
                  className="input-field"
                  placeholder="you@example.com"
                  value={contactForm.email}
                  onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '5px' }}>Subject</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Scholarship inquiry, feedback..."
                  value={contactForm.subject}
                  onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '5px' }}>Message</label>
                <textarea
                  rows={4}
                  required
                  className="input-field"
                  placeholder="How can we help you?"
                  value={contactForm.message}
                  onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={contactStatus.sending}>
                <Send size={16} /> {contactStatus.sending ? 'Sending...' : 'Submit Message'}
              </button>
            </form>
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
                <button type="button" onClick={onNavigateLogin} style={{ background: 'none', border: 'none', color: '#2563eb', cursor: 'pointer', fontSize: '13.5px', fontWeight: 600 }}>
                  Administrator Login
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
            <span>{cms.contact_email}</span>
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
