import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { BottomNav } from '../components/BottomNav';
import { IconChevronLeft, IconBookmark, IconCheck } from '../components/icons';

export const ScholarshipDetailsScreen = () => {
  const { goBack, selectedOpportunity, savedOpportunities, toggleSaveOpportunity } = useApp();
  const [applied, setApplied] = useState(false);

  const sch = selectedOpportunity;
  if (!sch) return null;

  const isSaved = savedOpportunities.includes(sch.id);
  const officialUrl = sch.officialUrl || sch.externalUrl || 'https://scholarships.gov.in/';

  let portalHost = 'Official Portal';
  try {
    portalHost = new URL(officialUrl).hostname.replace(/^www\./, '');
  } catch {
    portalHost = 'Official Portal';
  }

  const handleApply = () => {
    setApplied(true);
    window.open(officialUrl, '_blank', 'noopener,noreferrer');
    api.createApplication({
      targetId: sch.id,
      targetTitle: sch.title,
      category: 'scholarship',
      entityName: sch.provider,
      status: 'Applied',
      officialPortalUrl: officialUrl
    });
  };

  return (
    <div style={{ position: 'relative', width: '100%', minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="figma-content page-enter" style={{ paddingBottom: '82px' }}>

        {/* Back to Scholarships */}
        <button id="sch-details-back" className="back-button-link" onClick={goBack}>
          <IconChevronLeft size={16} />
          <span>Scholarships</span>
        </button>

        {/* Title & Provider */}
        <h1 className="title-dashboard">{sch.title}</h1>
        <p className="subtitle-text" style={{ fontSize: '14px', lineHeight: '19px' }}>
          {sch.provider}
        </p>

        {/* Chips */}
        <div className="chip-row">
          <div className={`chip-badge ${sch.badgeType === 'warning' ? 'chip-warning' : ''}`}>
            <span>{sch.badge || 'Open'}</span>
          </div>
          <div className="chip-badge">
            <span>{sch.targetLevel || 'Undergraduate'}</span>
          </div>
          {sch.category && (
            <div className="chip-badge chip-outline">
              <span>{sch.category}</span>
            </div>
          )}
        </div>

        {/* Details Card */}
        <div className="figma-card-full" style={{ padding: '14px', gap: '10px', cursor: 'default' }}>
          <div className="detail-meta-grid">
            <div className="detail-meta-item">
              <span className="detail-meta-label">Award Amount</span>
              <span className="detail-meta-value">{sch.amount}</span>
            </div>
            <div className="detail-meta-item">
              <span className="detail-meta-label">Deadline</span>
              <span className="detail-meta-value">{sch.deadline || 'Open'}</span>
            </div>
          </div>

          <div className="divider-line" />

          <div className="card-title">Eligibility Criteria</div>
          <p className="card-subtitle" style={{ lineHeight: '19px' }}>
            {sch.eligibility}
          </p>

          <div className="card-title" style={{ marginTop: '4px' }}>Required Documents</div>
          <p className="card-subtitle" style={{ lineHeight: '19px' }}>
            {Array.isArray(sch.documents) ? sch.documents.join(', ') : sch.documents}
          </p>
        </div>

        {/* Verified Official Portal Callout */}
        <div className="verified-url-pill">
          <span>🔒 Official Application Portal: <strong>{portalHost}</strong></span>
        </div>

        {/* Button/Primary: Apply now */}
        <button
          id="btn-apply-scholarship"
          className="btn-primary"
          onClick={handleApply}
          style={{ marginTop: '4px' }}
        >
          <span>{applied ? `✓ Opened ${portalHost}` : `Apply now on ${portalHost} ↗`}</span>
        </button>

        {/* Button/Ghost: Save scholarship */}
        <button
          id="btn-save-scholarship"
          className="btn-ghost"
          onClick={() => toggleSaveOpportunity(sch.id)}
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          {isSaved ? <IconCheck size={16} /> : <IconBookmark size={16} />}
          <span>{isSaved ? 'Saved to bookmarks' : 'Save scholarship'}</span>
        </button>

      </div>

      {/* Bottom Nav */}
      <BottomNav />
    </div>
  );
};
