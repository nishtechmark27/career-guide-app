import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { BottomNav } from '../components/BottomNav';
import {
  IconSearch,
  IconTests,
  IconCareers,
  IconCourses,
  IconScholarships,
  IconJobs,
  IconInternships,
  IconBell
} from '../components/icons';
import { APTITUDE_TESTS } from '../data/mockData';

export const DashboardScreen = () => {
  const {
    user,
    navigate,
    unreadNotificationCount,
    setSelectedCareer,
    setSelectedOpportunity,
    setSelectedTest,
    setActiveOpportunityTab,
    recommendedCareers,
    courses,
    scholarships,
    jobs,
    internships
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchResults, setShowSearchResults] = useState(false);

  // Unified search across careers, courses, scholarships, jobs & internships
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results = [];

    recommendedCareers.forEach((c) => {
      const text = `${c.title} ${c.category} ${c.tagline} ${(c.overview?.keySkills || []).join(' ')}`.toLowerCase();
      if (text.includes(q)) {
        results.push({ type: 'Career', badge: `${c.matchPercent}% Match`, item: c, screen: 'career-details' });
      }
    });
    courses.forEach((c) => {
      if (`${c.title} ${c.provider} ${c.category}`.toLowerCase().includes(q)) {
        results.push({ type: 'Course', badge: c.fees || c.badge, item: c, screen: 'course-details' });
      }
    });
    scholarships.forEach((s) => {
      if (`${s.title} ${s.provider} ${s.category}`.toLowerCase().includes(q)) {
        results.push({ type: 'Scholarship', badge: s.amount, item: s, screen: 'scholarship-details' });
      }
    });
    jobs.forEach((j) => {
      if (`${j.title} ${j.company} ${j.location}`.toLowerCase().includes(q)) {
        results.push({ type: 'Job', badge: j.salary, item: j, screen: 'job-details' });
      }
    });
    internships.forEach((i) => {
      if (`${i.title} ${i.company} ${i.location}`.toLowerCase().includes(q)) {
        results.push({ type: 'Internship', badge: i.stipend, item: i, screen: 'job-details' });
      }
    });

    return results.slice(0, 8);
  }, [searchQuery, recommendedCareers, courses, scholarships, jobs, internships]);

  const topRecommended = recommendedCareers.slice(0, 2);

  const handleStartAssessment = () => {
    setSelectedTest(APTITUDE_TESTS[0]);
    navigate('aptitude-quiz', { test: APTITUDE_TESTS[0] });
  };

  const handleSelectCareer = (career) => {
    setSelectedCareer(career);
    navigate('career-details', { career });
  };

  const handleSelectResult = (entry) => {
    setShowSearchResults(false);
    setSearchQuery('');
    if (entry.screen === 'career-details') {
      handleSelectCareer(entry.item);
    } else {
      setSelectedOpportunity(entry.item);
      navigate(entry.screen, { opportunity: entry.item });
    }
  };

  return (
    <div style={{ position: 'relative', width: '100%', minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="figma-content page-enter" style={{ paddingBottom: '82px' }}>

        {/* Header: Greeting + Notification Bell with unread count */}
        <div style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          <h1 className="title-dashboard" style={{ flex: 1 }}>
            Good morning, {user?.name?.split(' ')[0] || 'Student'}
          </h1>
          <button
            id="dashboard-notif-bell"
            onClick={() => navigate('notifications')}
            className="notif-bell-btn"
            aria-label={`View notifications (${unreadNotificationCount} unread)`}
          >
            <IconBell size={18} color="var(--text-dark)" />
            {unreadNotificationCount > 0 && (
              <span className="notif-count-badge">
                {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
              </span>
            )}
          </button>
        </div>

        {/* Search across careers, courses & opportunities */}
        <div style={{ position: 'relative', width: '100%' }}>
          <div className="figma-search-bar">
            <IconSearch size={16} color="var(--text-muted)" />
            <input
              id="dashboard-search-input"
              type="text"
              className="figma-search-input"
              placeholder="Search careers, courses, jobs..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowSearchResults(e.target.value.trim().length > 0);
              }}
              onFocus={() => setShowSearchResults(searchQuery.trim().length > 0)}
            />
            {searchQuery && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setShowSearchResults(false);
                }}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '13px' }}
              >
                ✕
              </button>
            )}
          </div>

          {showSearchResults && (
            <div className="search-dropdown-panel">
              {searchResults.length > 0 ? (
                searchResults.map((res, idx) => (
                  <div
                    key={`${res.type}-${res.item.id}-${idx}`}
                    className="search-dropdown-item"
                    onClick={() => handleSelectResult(res)}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, color: 'var(--text-dark)', fontSize: '13px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {res.item.title}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        {res.type} · {res.item.provider || res.item.company || res.item.category}
                      </div>
                    </div>
                    <span className="chip-badge" style={{ height: '20px', fontSize: '10px', flexShrink: 0 }}>
                      {res.badge}
                    </span>
                  </div>
                ))
              ) : (
                <div style={{ padding: '14px', textAlign: 'center', fontSize: '13px', color: 'var(--text-muted)' }}>
                  No results matching "{searchQuery}"
                </div>
              )}
            </div>
          )}
        </div>

        {/* Assessment Hero */}
        <div className="assessment-hero">
          <div className="hero-title">Find your best-fit career</div>
          <div className="subtitle-hero">AI-matched assessment with personalized roadmaps.</div>
          <button
            id="hero-start-assessment"
            className="hero-btn-white"
            onClick={handleStartAssessment}
          >
            <span>Take assessment</span>
          </button>
        </div>

        {/* Quick access tiles (2 rows x 3 tiles) */}
        <div className="quick-access-grid">
          <div className="quick-access-row">
            <div id="tile-tests" className="quick-tile" onClick={() => navigate('tests')}>
              <div className="tile-ellipse"><IconTests size={16} color="var(--primary)" /></div>
              <span className="tile-label">Tests</span>
            </div>

            <div id="tile-careers" className="quick-tile" onClick={() => navigate('careers')}>
              <div className="tile-ellipse"><IconCareers size={16} color="var(--primary)" /></div>
              <span className="tile-label">Careers</span>
            </div>

            <div
              id="tile-courses"
              className="quick-tile"
              onClick={() => {
                setActiveOpportunityTab('courses');
                navigate('opportunities');
              }}
            >
              <div className="tile-ellipse"><IconCourses size={16} color="var(--primary)" /></div>
              <span className="tile-label">Courses</span>
            </div>
          </div>

          <div className="quick-access-row">
            <div
              id="tile-scholarships"
              className="quick-tile"
              onClick={() => {
                setActiveOpportunityTab('scholarships');
                navigate('opportunities');
              }}
            >
              <div className="tile-ellipse"><IconScholarships size={16} color="var(--primary)" /></div>
              <span className="tile-label">Scholarships</span>
            </div>

            <div
              id="tile-jobs"
              className="quick-tile"
              onClick={() => {
                setActiveOpportunityTab('jobs');
                navigate('opportunities');
              }}
            >
              <div className="tile-ellipse"><IconJobs size={16} color="var(--primary)" /></div>
              <span className="tile-label">Jobs</span>
            </div>

            <div
              id="tile-internships"
              className="quick-tile"
              onClick={() => {
                setActiveOpportunityTab('internships');
                navigate('opportunities');
              }}
            >
              <div className="tile-ellipse"><IconInternships size={16} color="var(--primary)" /></div>
              <span className="tile-label">Internships</span>
            </div>
          </div>
        </div>

        {/* AI Recommended for you */}
        <div className="title-section" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Recommended for you</span>
          <button
            onClick={() => navigate('careers')}
            style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
          >
            See all
          </button>
        </div>

        <div className="cards-horizontal-row">
          {topRecommended.map((career, idx) => (
            <div
              key={career.id}
              id={idx === 0 ? 'card-aiml-engineer' : `card-rec-${career.id}`}
              className="recommended-card"
              onClick={() => handleSelectCareer(career)}
            >
              <div className="card-title">{career.title}</div>
              <div className="card-subtitle">{career.matchPercent}% match</div>
              <div className="chip-badge" style={{ marginTop: 'auto' }}>
                <span>{career.demand}</span>
              </div>
            </div>
          ))}
        </div>

      </div>

      {/* Bottom nav */}
      <BottomNav />
    </div>
  );
};
