import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { BottomNav } from '../components/BottomNav';
import { IconChevronLeft, IconBookmark, IconCheck } from '../components/icons';

export const JobDetailsScreen = () => {
  const { goBack, selectedOpportunity, savedOpportunities, toggleSaveOpportunity } = useApp();
  const [applied, setApplied] = useState(false);

  const job = selectedOpportunity;
  if (!job) return null;

  const isInternship = job.type === 'Internship' || Boolean(job.stipend);
  const isSaved = savedOpportunities.includes(job.id);
  const officialUrl = job.officialUrl || job.externalUrl || 'https://internship.aicte-india.org/';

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
      targetId: job.id,
      targetTitle: job.title,
      category: isInternship ? 'internship' : 'job',
      entityName: job.company,
      status: 'Applied',
      officialPortalUrl: officialUrl
    });
  };

  return (
    <div style={{ position: 'relative', width: '100%', minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="figma-content page-enter" style={{ paddingBottom: '82px' }}>

        {/* Back */}
        <button id="job-details-back" className="back-button-link" onClick={goBack}>
          <IconChevronLeft size={16} />
          <span>{isInternship ? 'Internships' : 'Jobs'}</span>
        </button>

        {/* Title & Company */}
        <h1 className="title-dashboard">{job.title}</h1>
        <p className="subtitle-text" style={{ fontSize: '14px', lineHeight: '19px' }}>
          {job.company} · {job.location}
        </p>

        {/* Chips */}
        <div className="chip-row">
          <div className="chip-badge">
            <span>{job.sector || job.type || 'Full-Time'}</span>
          </div>
          <div className="chip-badge">
            <span>{job.salary || job.stipend || 'Competitive'}</span>
          </div>
          {job.workType && (
            <div className="chip-badge chip-outline">
              <span>{job.workType}</span>
            </div>
          )}
          {job.duration && (
            <div className="chip-badge chip-outline">
              <span>⏱ {job.duration}</span>
            </div>
          )}
        </div>

        {/* Details Card */}
        <div className="figma-card-full" style={{ padding: '14px', gap: '10px', cursor: 'default' }}>
          <div className="detail-meta-grid">
            <div className="detail-meta-item">
              <span className="detail-meta-label">{isInternship ? 'Stipend' : 'Compensation'}</span>
              <span className="detail-meta-value">{job.stipend || job.salary || 'Competitive'}</span>
            </div>
            <div className="detail-meta-item">
              <span className="detail-meta-label">Deadline</span>
              <span className="detail-meta-value">{job.deadline || 'Rolling'}</span>
            </div>
          </div>

          <div className="divider-line" />

          <div className="card-title">Role Overview</div>
          <p className="card-subtitle" style={{ lineHeight: '19px' }}>
            {job.roleOverview}
          </p>

          <div className="card-title" style={{ marginTop: '4px' }}>Requirements & Eligibility</div>
          <p className="card-subtitle" style={{ lineHeight: '19px' }}>
            {job.requirements || job.eligibility}
          </p>

          {job.eligibility && job.requirements && (
            <>
              <div className="card-title" style={{ marginTop: '4px' }}>Eligibility</div>
              <p className="card-subtitle" style={{ lineHeight: '19px' }}>
                {job.eligibility}
              </p>
            </>
          )}
        </div>

        {/* Verified Official Portal Callout */}
        <div className="verified-url-pill">
          <span>🔒 Official Career Portal: <strong>{portalHost}</strong></span>
        </div>

        {/* Button/Primary: Apply now */}
        <button
          id="btn-apply-job"
          className="btn-primary"
          onClick={handleApply}
          style={{ marginTop: '4px' }}
        >
          <span>{applied ? `✓ Opened ${portalHost}` : `Apply now on ${portalHost} ↗`}</span>
        </button>

        {/* Button/Ghost: Save */}
        <button
          id="btn-save-job"
          className="btn-ghost"
          onClick={() => toggleSaveOpportunity(job.id)}
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          {isSaved ? <IconCheck size={16} /> : <IconBookmark size={16} />}
          <span>{isSaved ? 'Saved to bookmarks' : (isInternship ? 'Save internship' : 'Save job')}</span>
        </button>

      </div>

      {/* Bottom Nav */}
      <BottomNav />
    </div>
  );
};
