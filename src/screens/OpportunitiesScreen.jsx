import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { BottomNav } from '../components/BottomNav';
import { IconBookmark, IconSearch } from '../components/icons';

const extractNumericValue = (str = '') => {
  const nums = String(str).replace(/,/g, '').match(/\d+(\.\d+)?/g);
  return nums ? Math.max(...nums.map(Number)) : 0;
};

const matchesQueryScored = (item, query) => {
  const clean = query.trim().toLowerCase();
  if (!clean) return { matched: true, score: 1 };
  const terms = clean.split(/\s+/).filter(Boolean);
  const title = (item.title || '').toLowerCase();
  const org = (item.provider || item.company || '').toLowerCase();
  const body = [
    item.tagline,
    item.category,
    item.location,
    item.sector,
    item.workType,
    item.level,
    item.pricingType,
    item.fees,
    item.salary,
    item.stipend,
    item.eligibility,
    item.requirements,
    item.about,
    ...(item.chips || [])
  ]
    .join(' ')
    .toLowerCase();

  const fullText = `${title} ${org} ${body}`;
  if (!terms.every((t) => fullText.includes(t))) return { matched: false, score: 0 };

  let score = 0;
  terms.forEach((t) => {
    if (title.includes(t)) score += 5;
    if (org.includes(t)) score += 3;
    if (body.includes(t)) score += 1;
  });
  return { matched: true, score };
};

export const OpportunitiesScreen = () => {
  const {
    activeOpportunityTab,
    setActiveOpportunityTab,
    setSelectedOpportunity,
    navigate,
    savedOpportunities,
    toggleSaveOpportunity,
    courses,
    scholarships,
    jobs,
    internships
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [sortBy, setSortBy] = useState('relevance');

  const tabs = [
    { id: 'courses', label: 'Courses', subtitle: 'Courses picked for your roadmap.' },
    { id: 'scholarships', label: 'Scholarships', subtitle: 'Funding you may qualify for.' },
    { id: 'jobs', label: 'Jobs', subtitle: 'Entry-level roles that match you.' },
    { id: 'internships', label: 'Internships', subtitle: 'Build experience while you study.' }
  ];

  const filterOptionsByTab = {
    courses: ['All', 'Free', 'Paid', 'Beginner'],
    scholarships: ['All', 'Government', 'Private', 'Closing Soon'],
    jobs: ['All', 'Remote', 'Hybrid', 'On-site'],
    internships: ['All', 'Government', 'Private', 'Remote', 'On-site']
  };

  const currentTabInfo = tabs.find((t) => t.id === activeOpportunityTab) || tabs[0];
  const currentFilters = filterOptionsByTab[activeOpportunityTab] || ['All'];

  const handleTabSwitch = (tabId) => {
    setActiveOpportunityTab(tabId);
    setActiveFilter('All');
    setSortBy('relevance');
  };

  const handleSelectOpportunity = (item, type) => {
    setSelectedOpportunity(item);
    if (type === 'courses') navigate('course-details', { opportunity: item });
    else if (type === 'scholarships') navigate('scholarship-details', { opportunity: item });
    else navigate('job-details', { opportunity: item });
  };

  const rawList = useMemo(() => {
    if (activeOpportunityTab === 'courses') return courses;
    if (activeOpportunityTab === 'scholarships') return scholarships;
    if (activeOpportunityTab === 'jobs') return jobs;
    return internships;
  }, [activeOpportunityTab, courses, scholarships, jobs, internships]);

  const filteredItems = useMemo(() => {
    const scored = [];
    for (const item of rawList) {
      // Tab filter check
      if (activeFilter !== 'All') {
        const f = activeFilter.toLowerCase();
        const combined = [
          item.pricingType,
          item.fees,
          item.level,
          item.category,
          item.sector,
          item.workType,
          item.location,
          item.badge
        ]
          .join(' ')
          .toLowerCase();

        if (activeFilter === 'Closing Soon') {
          if ((item.daysRemaining ?? 999) > 15) continue;
        } else if (activeFilter === 'Paid') {
          if ((item.pricingType || '').toLowerCase() === 'free') continue;
        } else if (!combined.includes(f)) {
          continue;
        }
      }

      const { matched, score } = matchesQueryScored(item, searchQuery);
      if (matched) scored.push({ item, score });
    }

    scored.sort((a, b) => {
      if (sortBy === 'title') {
        return (a.item.title || '').localeCompare(b.item.title || '');
      }
      if (sortBy === 'deadline') {
        return (a.item.daysRemaining ?? 999) - (b.item.daysRemaining ?? 999);
      }
      if (sortBy === 'value') {
        if (activeOpportunityTab === 'courses') return (b.item.rating || 0) - (a.item.rating || 0);
        const valA = extractNumericValue(a.item.stipend || a.item.salary || a.item.amount);
        const valB = extractNumericValue(b.item.stipend || b.item.salary || b.item.amount);
        return valB - valA;
      }
      return b.score - a.score;
    });

    return scored.map((entry) => entry.item);
  }, [rawList, activeFilter, searchQuery, sortBy, activeOpportunityTab]);

  return (
    <div style={{ position: 'relative', width: '100%', minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="figma-content page-enter" style={{ paddingBottom: '82px' }}>

        {/* Title & Subtitle */}
        <h1 className="title-dashboard">Opportunities</h1>
        <p className="subtitle-text">{currentTabInfo.subtitle}</p>

        {/* 4 Segmented Tabs */}
        <div className="segment-tabs-container">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              id={`tab-opp-${tab.id}`}
              className={`segment-tab-item ${activeOpportunityTab === tab.id ? 'active' : ''}`}
              onClick={() => handleTabSwitch(tab.id)}
            >
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Search & Sort Controls */}
        <div style={{ width: '100%', display: 'flex', gap: '8px', alignItems: 'center' }}>
          <div className="figma-search-bar" style={{ flex: 1 }}>
            <IconSearch size={16} color="var(--text-muted)" />
            <input
              id="opportunities-search-input"
              type="text"
              className="figma-search-input"
              placeholder={`Search ${currentTabInfo.label.toLowerCase()}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '13px' }}
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          <select
            id="opportunities-sort-select"
            aria-label="Sort opportunities"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="sort-select-compact"
          >
            <option value="relevance">Relevance</option>
            <option value="value">{activeOpportunityTab === 'courses' ? 'Top Rated' : 'Highest Pay'}</option>
            {activeOpportunityTab === 'scholarships' && <option value="deadline">Deadline</option>}
            <option value="title">A–Z</option>
          </select>
        </div>

        {/* Filter Pills */}
        <div className="filter-pills-row">
          {currentFilters.map((filterName) => (
            <button
              key={filterName}
              type="button"
              className={`filter-pill ${activeFilter === filterName ? 'active' : ''}`}
              onClick={() => setActiveFilter(filterName)}
            >
              <span>{filterName}</span>
            </button>
          ))}
        </div>

        {/* Count Summary */}
        <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500 }}>
          Showing {filteredItems.length} verified {currentTabInfo.label.toLowerCase()}
        </div>

        {/* Filtered Opportunity Cards */}
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {filteredItems.map((item) => {
            const isSaved = savedOpportunities.includes(item.id);
            const isWarn = item.badgeType === 'warning';
            const metaLine = item.tagline || [item.provider || item.company, item.location || item.duration, item.amount || item.stipend || item.salary].filter(Boolean).join(' · ');

            return (
              <div
                key={item.id}
                id={`card-${activeOpportunityTab}-${item.id}`}
                className="figma-card-full"
                onClick={() => handleSelectOpportunity(item, activeOpportunityTab)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%', gap: '8px' }}>
                  <div className="card-title">{item.title}</div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSaveOpportunity(item.id);
                    }}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: isSaved ? 'var(--primary)' : 'var(--text-muted)', flexShrink: 0 }}
                    aria-label={isSaved ? 'Remove bookmark' : 'Bookmark opportunity'}
                  >
                    <IconBookmark size={15} fill={isSaved ? 'var(--primary)' : 'none'} />
                  </button>
                </div>
                <div className="card-subtitle">{metaLine}</div>
                <div className="chip-row" style={{ marginTop: '4px' }}>
                  {item.badge && (
                    <div className={`chip-badge ${isWarn ? 'chip-warning' : ''}`}>
                      <span>{item.badge}</span>
                    </div>
                  )}
                  {(item.fees || item.stipend || item.salary || item.amount) && (
                    <div className="chip-badge chip-outline">
                      <span>{item.fees || item.stipend || item.salary || item.amount}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {filteredItems.length === 0 && (
            <div className="empty-state-box">
              <div style={{ fontWeight: 600, color: 'var(--text-dark)', marginBottom: '4px' }}>
                No matching {currentTabInfo.label.toLowerCase()}
              </div>
              <div>Try clearing filters or searching by skill, company, or provider.</div>
              <button
                type="button"
                className="btn-ghost"
                style={{ marginTop: '12px', height: '36px', fontSize: '13px' }}
                onClick={() => {
                  setSearchQuery('');
                  setActiveFilter('All');
                  setSortBy('relevance');
                }}
              >
                Reset Search & Filters
              </button>
            </div>
          )}
        </div>

      </div>

      {/* Bottom Nav */}
      <BottomNav />
    </div>
  );
};
