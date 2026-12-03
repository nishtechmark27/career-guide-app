import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { BottomNav } from '../components/BottomNav';
import { IconChevronLeft } from '../components/icons';

export const NotificationsScreen = () => {
  const {
    goBack,
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    navigate,
    setSelectedOpportunity,
    courses,
    scholarships,
    jobs,
    internships
  } = useApp();

  const [filterTab, setFilterTab] = useState('all'); // 'all' | 'unread'

  const visibleNotifications =
    filterTab === 'unread' ? notifications.filter((n) => !n.read) : notifications;

  const handleNotificationClick = (notif) => {
    markNotificationRead(notif.id);
    if (notif.actionType === 'scholarship') {
      const sch = scholarships.find((s) => s.id === notif.targetId) || scholarships[0];
      setSelectedOpportunity(sch);
      navigate('scholarship-details', { opportunity: sch });
    } else if (notif.actionType === 'course') {
      const course = courses.find((c) => c.id === notif.targetId) || courses[0];
      setSelectedOpportunity(course);
      navigate('course-details', { opportunity: course });
    } else if (notif.actionType === 'internship') {
      const intern = internships.find((i) => i.id === notif.targetId) || internships[0];
      setSelectedOpportunity(intern);
      navigate('job-details', { opportunity: intern });
    } else if (notif.actionType === 'job') {
      const job = jobs.find((j) => j.id === notif.targetId) || jobs[0];
      setSelectedOpportunity(job);
      navigate('job-details', { opportunity: job });
    } else if (notif.actionType === 'test-result') {
      navigate('test-result');
    }
  };

  return (
    <div style={{ position: 'relative', width: '100%', minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="figma-content page-enter" style={{ paddingBottom: '82px' }}>

        {/* Back Link */}
        <button id="notif-back" className="back-button-link" onClick={goBack}>
          <IconChevronLeft size={16} />
          <span>Back</span>
        </button>

        {/* Title, Unread Count Badge & Action */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h1 className="title-dashboard" style={{ width: 'auto' }}>Notifications</h1>
            {unreadNotificationCount > 0 && (
              <span className="chip-badge" style={{ height: '22px', fontSize: '11px' }}>
                {unreadNotificationCount} unread
              </span>
            )}
          </div>
          {unreadNotificationCount > 0 && (
            <button
              id="btn-mark-all-read"
              onClick={markAllNotificationsRead}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--primary)',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Mark all read
            </button>
          )}
        </div>

        <p className="subtitle-text">Deadlines, matches, and opportunity updates.</p>

        {/* Filter Pills: All / Unread */}
        <div className="filter-pills-row">
          <button
            type="button"
            className={`filter-pill ${filterTab === 'all' ? 'active' : ''}`}
            onClick={() => setFilterTab('all')}
          >
            All ({notifications.length})
          </button>
          <button
            type="button"
            className={`filter-pill ${filterTab === 'unread' ? 'active' : ''}`}
            onClick={() => setFilterTab('unread')}
          >
            Unread ({unreadNotificationCount})
          </button>
        </div>

        {/* Notifications List */}
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {visibleNotifications.map((notif) => {
            const isWarning = notif.badgeType === 'warning';
            return (
              <div
                key={notif.id}
                id={`notif-${notif.id}`}
                className="figma-card-full"
                onClick={() => handleNotificationClick(notif)}
                style={{
                  borderLeft: notif.read ? '3px solid transparent' : '4px solid var(--primary)',
                  opacity: notif.read ? 0.8 : 1
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%', gap: '8px' }}>
                  <div className="card-title">{notif.title}</div>
                  {!notif.read && (
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--primary)', flexShrink: 0, marginTop: '5px' }} />
                  )}
                </div>

                <div className="card-subtitle">{notif.subtitle}</div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', marginTop: '4px' }}>
                  {notif.badge ? (
                    <div className={`chip-badge ${isWarning ? 'chip-warning' : ''}`}>
                      <span>{notif.badge}</span>
                    </div>
                  ) : <span />}
                  {notif.timestamp && (
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      {notif.timestamp}
                    </span>
                  )}
                </div>
              </div>
            );
          })}

          {visibleNotifications.length === 0 && (
            <div className="empty-state-box">
              You’re all caught up! No unread notifications.
            </div>
          )}
        </div>

      </div>

      {/* Bottom Nav */}
      <BottomNav />
    </div>
  );
};
