import React from 'react';
import { useApp } from '../context/AppContext';
import { BottomNav } from '../components/BottomNav';

export const TestResultScreen = () => {
  const { navigate, setSelectedCareer, quizResult, careers, recommendedCareers } = useApp();

  const results =
    quizResult && quizResult.length > 0
      ? quizResult
      : recommendedCareers.slice(0, 3).map((c) => ({
          careerTitle: c.title,
          matchPercent: c.matchPercent,
          careerId: c.id,
          summary: c.matchReason
        }));

  const topMatch = results[0] || { careerTitle: 'AI/ML Engineer', matchPercent: 92, careerId: 'ai-ml-engineer' };

  const handleExploreTopMatch = () => {
    const topCareer =
      careers.find((c) => c.id === topMatch.careerId || c.title === topMatch.careerTitle) || careers[0];
    setSelectedCareer(topCareer);
    navigate('career-details', { career: topCareer });
  };

  return (
    <div style={{ position: 'relative', width: '100%', minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="figma-content page-enter" style={{ paddingBottom: '82px' }}>

        <h1 className="title-dashboard">Your AI match results</h1>
        <p className="subtitle-text">Personalized recommendations based on your assessment and profile.</p>

        {/* Matches Card */}
        <div
          className="figma-card-full"
          style={{ padding: '16px', gap: '16px', marginTop: '6px', cursor: 'default' }}
        >
          {results.map((res, idx) => (
            <div
              key={res.careerId || idx}
              style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '6px', cursor: 'pointer' }}
              onClick={() => {
                const target = careers.find((c) => c.id === res.careerId) || careers[0];
                setSelectedCareer(target);
                navigate('career-details', { career: target });
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-dark)' }}>
                  {idx === 0 ? '🏆 ' : ''}{res.careerTitle}
                </span>
                <span className="chip-badge" style={{ height: '22px', fontSize: '11px' }}>
                  {res.matchPercent}% Match
                </span>
              </div>

              <div className="progress-track" style={{ height: '8px' }}>
                <div
                  className="progress-fill"
                  style={{ width: `${res.matchPercent}%` }}
                />
              </div>

              {res.summary && (
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: '16px' }}>
                  {res.summary}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Dynamic Explore Top Match */}
        <button
          id="btn-explore-top-result"
          className="btn-primary"
          onClick={handleExploreTopMatch}
          style={{ marginTop: '12px' }}
        >
          <span>Explore {topMatch.careerTitle}</span>
        </button>

        {/* Retake test */}
        <button
          id="btn-retake-test"
          className="btn-ghost"
          onClick={() => navigate('tests')}
        >
          <span>Browse other tests</span>
        </button>

      </div>

      <BottomNav />
    </div>
  );
};
