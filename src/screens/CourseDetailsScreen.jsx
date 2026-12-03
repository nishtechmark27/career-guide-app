import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { BottomNav } from '../components/BottomNav';
import { IconChevronLeft, IconBookmark, IconCheck } from '../components/icons';

export const CourseDetailsScreen = () => {
  const { goBack, selectedOpportunity, savedOpportunities, toggleSaveOpportunity } = useApp();
  const [enrolled, setEnrolled] = useState(false);

  const course = selectedOpportunity;
  if (!course) return null;

  const isSaved = savedOpportunities.includes(course.id);
  const officialUrl = course.officialUrl || course.externalUrl || 'https://www.coursera.org';

  let portalHost = 'Official Portal';
  try {
    portalHost = new URL(officialUrl).hostname.replace(/^www\./, '');
  } catch {
    portalHost = 'Official Portal';
  }

  const handleEnroll = () => {
    setEnrolled(true);
    window.open(officialUrl, '_blank', 'noopener,noreferrer');
    api.createApplication({
      targetId: course.id,
      targetTitle: course.title,
      category: 'course',
      entityName: course.provider,
      status: 'Enrolled',
      officialPortalUrl: officialUrl
    });
  };

  return (
    <div style={{ position: 'relative', width: '100%', minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="figma-content page-enter" style={{ paddingBottom: '82px' }}>

        {/* Back to Courses */}
        <button id="course-details-back" className="back-button-link" onClick={goBack}>
          <IconChevronLeft size={16} />
          <span>Courses</span>
        </button>

        {/* Title & Subtitle */}
        <h1 className="title-dashboard">{course.title}</h1>
        <p className="subtitle-text" style={{ fontSize: '14px', lineHeight: '19px' }}>
          {course.provider}{course.instructor ? ` · ${course.instructor}` : ''}
        </p>

        {/* Chips */}
        <div className="chip-row">
          <div className="chip-badge">
            <span>{course.pricingType || course.badge || 'Free'}</span>
          </div>
          <div className="chip-badge">
            <span>{course.level || 'All Levels'}</span>
          </div>
          {course.duration && (
            <div className="chip-badge chip-outline">
              <span>⏱ {course.duration}</span>
            </div>
          )}
          <div className="chip-badge chip-outline">
            <span>⭐ {course.rating || '4.8'}</span>
          </div>
        </div>

        {/* Key Meta Card */}
        <div className="figma-card-full" style={{ padding: '14px', gap: '10px', cursor: 'default' }}>
          <div className="detail-meta-grid">
            <div className="detail-meta-item">
              <span className="detail-meta-label">Fees</span>
              <span className="detail-meta-value">{course.fees || 'Free to Audit'}</span>
            </div>
            <div className="detail-meta-item">
              <span className="detail-meta-label">Learners</span>
              <span className="detail-meta-value">{course.enrolledCount || '100,000+'}</span>
            </div>
          </div>

          <div className="divider-line" />

          <div className="card-title">About this course</div>
          <p className="card-subtitle" style={{ lineHeight: '19px' }}>
            {course.about}
          </p>

          <div className="card-title" style={{ marginTop: '4px' }}>What you’ll learn</div>
          {Array.isArray(course.youLearn) ? (
            <ul style={{ paddingLeft: '18px', fontSize: '13px', color: 'var(--text-muted)', lineHeight: '20px' }}>
              {course.youLearn.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="card-subtitle" style={{ lineHeight: '19px' }}>
              {course.youLearn}
            </p>
          )}

          {course.eligibility && (
            <>
              <div className="card-title" style={{ marginTop: '4px' }}>Eligibility</div>
              <p className="card-subtitle" style={{ lineHeight: '19px' }}>
                {course.eligibility}
              </p>
            </>
          )}
        </div>

        {/* Verified Official Portal Callout */}
        <div className="verified-url-pill">
          <span>🔒 Official Enrollment Portal: <strong>{portalHost}</strong></span>
        </div>

        {/* Button/Primary: Enroll now */}
        <button
          id="btn-enroll-course"
          className="btn-primary"
          onClick={handleEnroll}
          style={{ marginTop: '4px' }}
        >
          <span>{enrolled ? `✓ Opened ${portalHost}` : `Enroll now on ${portalHost} ↗`}</span>
        </button>

        {/* Button/Ghost: Save course */}
        <button
          id="btn-save-course"
          className="btn-ghost"
          onClick={() => toggleSaveOpportunity(course.id)}
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          {isSaved ? <IconCheck size={16} /> : <IconBookmark size={16} />}
          <span>{isSaved ? 'Saved to bookmarks' : 'Save course'}</span>
        </button>

      </div>

      {/* Bottom Nav */}
      <BottomNav />
    </div>
  );
};
