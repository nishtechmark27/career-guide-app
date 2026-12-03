import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { BottomNav } from '../components/BottomNav';
import { IconUser } from '../components/icons';

export const ProfileScreen = () => {
  const {
    user,
    setUser,
    logout,
    navigate,
    careers,
    courses,
    scholarships,
    jobs,
    internships,
    savedCareers,
    savedOpportunities,
    unreadNotificationCount,
    theme,
    toggleTheme,
    roadmapProgressPercent
  } = useApp();

  const [isEditing, setIsEditing] = useState(false);
  const [showSavedModal, setShowSavedModal] = useState(false);
  const [tempName, setTempName] = useState(user?.name || 'Student');
  const [tempEdu, setTempEdu] = useState(user?.educationLevel || 'Undergraduate (3rd Year)');
  const [tempTarget, setTempTarget] = useState(user?.targetCareer || 'AI/ML Engineer');

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const updates = {
      name: tempName.trim() || user?.name,
      educationLevel: tempEdu.trim(),
      targetCareer: tempTarget.trim()
    };
    setUser((prev) => ({
      ...prev,
      ...updates
    }));
    setIsEditing(false);
    await api.updateProfile(updates);
  };

  // Saved Careers & All Saved Opportunities (Courses, Scholarships, Jobs, Internships)
  const savedCareerObjects = careers.filter((c) => savedCareers.includes(c.id));
  const savedOppObjects = [
    ...courses.filter((c) => savedOpportunities.includes(c.id)).map((item) => ({ ...item, _screen: 'course-details' })),
    ...scholarships.filter((s) => savedOpportunities.includes(s.id)).map((item) => ({ ...item, _screen: 'scholarship-details' })),
    ...jobs.filter((j) => savedOpportunities.includes(j.id)).map((item) => ({ ...item, _screen: 'job-details' })),
    ...internships.filter((i) => savedOpportunities.includes(i.id)).map((item) => ({ ...item, _screen: 'job-details' }))
  ];

  return (
    <div style={{ position: 'relative', width: '100%', minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="figma-content page-enter" style={{ paddingBottom: '82px' }}>

        {/* Header Avatar and Info */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '6px',
          width: '100%',
          padding: '8px 0 12px'
        }}>
          <div className="profile-avatar-large">
            <IconUser size={34} color="var(--primary)" />
          </div>

          <h2 style={{
            fontWeight: 700,
            fontSize: '20px',
            lineHeight: '24px',
            color: 'var(--text-dark)',
            marginTop: '4px'
          }}>
            {user?.name || 'Student'}
          </h2>

          <div style={{
            fontWeight: 400,
            fontSize: '13px',
            lineHeight: '16px',
            color: 'var(--text-muted)'
          }}>
            {user?.email || 'student@email.com'}
          </div>

          <div className="chip-badge" style={{ marginTop: '4px' }}>
            <span>{user?.educationLevel || 'Undergraduate CS'}</span>
          </div>
        </div>

        {/* Action Rows */}
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '8px' }}>

          {/* Edit profile */}
          <div
            id="profile-row-edit"
            className="profile-action-row"
            onClick={() => {
              setTempName(user?.name || '');
              setTempEdu(user?.educationLevel || '');
              setTempTarget(user?.targetCareer || '');
              setIsEditing(true);
            }}
          >
            <span className="profile-row-label">Edit profile</span>
            <span className="profile-row-chevron">›</span>
          </div>

          {/* Saved bookmarks */}
          <div
            id="profile-row-saved"
            className="profile-action-row"
            onClick={() => setShowSavedModal(true)}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className="profile-row-label">Saved bookmarks</span>
              <span className="chip-badge" style={{ height: '20px', padding: '2px 8px', fontSize: '11px' }}>
                {savedCareerObjects.length + savedOppObjects.length}
              </span>
            </div>
            <span className="profile-row-chevron">›</span>
          </div>

          {/* Notifications */}
          <div
            id="profile-row-notifs"
            className="profile-action-row"
            onClick={() => navigate('notifications')}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className="profile-row-label">Notifications</span>
              {unreadNotificationCount > 0 && (
                <span className="chip-badge" style={{ height: '20px', padding: '2px 8px', fontSize: '11px' }}>
                  {unreadNotificationCount} unread
                </span>
              )}
            </div>
            <span className="profile-row-chevron">›</span>
          </div>

          {/* Roadmap Progress */}
          <div
            id="profile-row-roadmap"
            className="profile-action-row"
            onClick={() => navigate('roadmap')}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className="profile-row-label">Roadmap progress</span>
              <span style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: 600 }}>
                {roadmapProgressPercent}%
              </span>
            </div>
            <span className="profile-row-chevron">›</span>
          </div>

          {/* Theme Switch Row */}
          <div
            id="profile-row-theme"
            className="profile-action-row"
            onClick={toggleTheme}
          >
            <span className="profile-row-label">Theme appearance</span>
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--primary)' }}>
              {theme === 'light' ? '☀️ Light' : '🌙 Dark'}
            </span>
          </div>

          {/* Log Out Row */}
          <div
            id="profile-row-logout"
            className="profile-action-row"
            onClick={logout}
            style={{ marginTop: '8px' }}
          >
            <span className="profile-row-label" style={{ color: '#E53E3E' }}>Log out</span>
            <span className="profile-row-chevron" style={{ color: '#E53E3E' }}>›</span>
          </div>

        </div>

      </div>

      {/* Edit Profile Modal */}
      {isEditing && (
        <div className="modal-backdrop" onClick={() => setIsEditing(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle"></div>
            <h3 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-dark)' }}>Edit Profile</h3>

            <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="form-field-group">
                <label className="field-label">Full Name</label>
                <input
                  type="text"
                  className="form-input-box"
                  value={tempName}
                  onChange={(e) => setTempName(e.target.value)}
                  required
                />
              </div>

              <div className="form-field-group">
                <label className="field-label">Education / Stream</label>
                <input
                  type="text"
                  className="form-input-box"
                  value={tempEdu}
                  onChange={(e) => setTempEdu(e.target.value)}
                />
              </div>

              <div className="form-field-group">
                <label className="field-label">Target Career Goal</label>
                <input
                  type="text"
                  className="form-input-box"
                  value={tempTarget}
                  onChange={(e) => setTempTarget(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                <button type="submit" className="btn-primary">
                  Save Changes
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => setIsEditing(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Saved Careers & Opportunities Drawer */}
      {showSavedModal && (
        <div className="modal-backdrop" onClick={() => setShowSavedModal(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle"></div>
            <h3 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-dark)' }}>Saved Bookmarks</h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-dark)', marginTop: '4px' }}>
                Careers ({savedCareerObjects.length})
              </div>
              {savedCareerObjects.map((career) => (
                <div
                  key={career.id}
                  onClick={() => {
                    setShowSavedModal(false);
                    navigate('career-details', { career });
                  }}
                  className="figma-card-full"
                  style={{ padding: '10px 12px', gap: '2px' }}
                >
                  <div style={{ fontWeight: 600, fontSize: '14px', color: 'var(--text-dark)' }}>{career.title}</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{career.salaryRange} · {career.demand}</div>
                </div>
              ))}

              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-dark)', marginTop: '10px' }}>
                Saved Opportunities ({savedOppObjects.length})
              </div>
              {savedOppObjects.map((item) => (
                <div
                  key={item.id}
                  onClick={() => {
                    setShowSavedModal(false);
                    navigate(item._screen, { opportunity: item });
                  }}
                  className="figma-card-full"
                  style={{ padding: '10px 12px', gap: '2px' }}
                >
                  <div style={{ fontWeight: 600, fontSize: '14px', color: 'var(--text-dark)' }}>{item.title}</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{item.tagline || item.badge}</div>
                </div>
              ))}

              <button
                className="btn-ghost"
                onClick={() => setShowSavedModal(false)}
                style={{ marginTop: '12px' }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Nav */}
      <BottomNav />
    </div>
  );
};
