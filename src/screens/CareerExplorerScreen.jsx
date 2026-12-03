import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { BottomNav } from '../components/BottomNav';
import { IconSearch, IconBookmark } from '../components/icons';

export const CareerExplorerScreen = () => {
  const { navigate, setSelectedCareer, savedCareers, toggleSaveCareer, recommendedCareers } = useApp();
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('match');

  const categories = ['All', 'Tech', 'Health', 'Business', 'Design'];

  const filteredCareers = useMemo(() => {
    const terms = searchQuery.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const list = recommendedCareers.filter((career) => {
      const matchesCat = activeCategory === 'All' || career.category === activeCategory;
      if (!matchesCat) return false;
      if (!terms.length) return true;
      const searchable = [
        career.title,
        career.tagline,
        career.category,
        career.demand,
        career.salaryRange,
        career.overview?.description,
        ...(career.overview?.keySkills || [])
      ]
        .join(' ')
        .toLowerCase();
      return terms.every((t) => searchable.includes(t));
    });

    if (sortBy === 'title') {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    return [...list].sort((a, b) => (b.matchPercent || 0) - (a.matchPercent || 0));
  }, [recommendedCareers, activeCategory, searchQuery, sortBy]);

  const handleSelectCareer = (career) => {
    setSelectedCareer(career);
    navigate('career-details', { career });
  };

  return (
    <div style={{ position: 'relative', width: '100%', minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="figma-content page-enter" style={{ paddingBottom: '82px' }}>

        {/* Title & Subtitle */}
        <h1 className="title-dashboard">Explore careers</h1>
        <p className="subtitle-text">Personalized paths matched to your skills and aptitude.</p>

        {/* Search & Sort */}
        <div style={{ width: '100%', display: 'flex', gap: '8px', alignItems: 'center' }}>
          <div className="figma-search-bar" style={{ flex: 1 }}>
            <IconSearch size={16} color="var(--text-muted)" />
            <input
              id="career-search-input"
              type="text"
              className="figma-search-input"
              placeholder="Search careers, skills..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '13px' }}
                aria-label="Clear career search"
              >
                ✕
              </button>
            )}
          </div>

          <select
            aria-label="Sort careers"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="sort-select-compact"
          >
            <option value="match">Best Match</option>
            <option value="title">A–Z</option>
          </select>
        </div>

        {/* Filters */}
        <div className="filter-pills-row">
          {categories.map((cat) => (
            <button
              key={cat}
              id={`filter-${cat.toLowerCase()}`}
              className={`filter-pill ${activeCategory === cat ? 'active' : ''}`}
              onClick={() => setActiveCategory(cat)}
            >
              <span>{cat}</span>
            </button>
          ))}
        </div>

        {/* Career Cards List */}
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {filteredCareers.map((career) => {
            const isSaved = savedCareers.includes(career.id);
            return (
              <div
                key={career.id}
                id={`career-card-${career.id}`}
                className="figma-card-full"
                onClick={() => handleSelectCareer(career)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%' }}>
                  <div className="card-title">{career.title}</div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSaveCareer(career.id);
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      padding: '2px',
                      color: isSaved ? 'var(--primary)' : 'var(--text-muted)'
                    }}
                    title={isSaved ? 'Saved' : 'Save career'}
                  >
                    <IconBookmark size={16} fill={isSaved ? 'var(--primary)' : 'none'} />
                  </button>
                </div>

                <div className="card-subtitle">
                  {career.matchPercent}% match · {career.demand}
                </div>

                <div className="chip-row" style={{ marginTop: '4px' }}>
                  <div className="chip-badge">
                    <span>{career.chips?.[1] || career.demand}</span>
                  </div>
                  <div className="chip-badge chip-outline">
                    <span>{career.salaryRange}</span>
                  </div>
                </div>
              </div>
            );
          })}

          {filteredCareers.length === 0 && (
            <div className="empty-state-box">
              No careers found for "{searchQuery}" in {activeCategory}.
            </div>
          )}
        </div>

      </div>

      {/* Bottom Nav */}
      <BottomNav />
    </div>
  );
};
