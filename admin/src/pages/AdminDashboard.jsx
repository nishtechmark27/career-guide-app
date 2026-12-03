import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  LayoutDashboard, Globe, Briefcase, GraduationCap, Award, BookOpen, Compass,
  Bell, Users, ClipboardList, Download, Mail, Settings, LogOut, Plus, Pencil,
  Trash2, Eye, EyeOff, UploadCloud, RefreshCw, ExternalLink, Search, X, Check
} from 'lucide-react';
import { portalService, DEFAULT_WEBSITE_CONTENT } from '../services/portalService';

const SIDEBAR_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'website', label: 'Website Management', icon: Globe },
  { id: 'jobs', label: 'Jobs Management', icon: Briefcase },
  { id: 'internships', label: 'Internship Management', icon: GraduationCap },
  { id: 'scholarships', label: 'Scholarship Management', icon: Award },
  { id: 'courses', label: 'Courses Management', icon: BookOpen },
  { id: 'careers', label: 'Career Management', icon: Compass },
  { id: 'notifications', label: 'Notifications Management', icon: Bell },
  { id: 'students', label: 'Student Management', icon: Users },
  { id: 'applications', label: 'Application Management', icon: ClipboardList },
  { id: 'downloads', label: 'Download Management', icon: Download },
  { id: 'messages', label: 'Contact Messages', icon: Mail },
  { id: 'settings', label: 'Settings', icon: Settings }
];

export const AdminDashboard = ({
  adminUser,
  catalog,
  onRefreshCatalog,
  onOpenWebsite,
  onLogout
}) => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [overview, setOverview] = useState({
    stats: null,
    users: [],
    applications: [],
    logs: [],
    contactMessages: []
  });
  const [toast, setToast] = useState('');
  const [errorBanner, setErrorBanner] = useState('');
  const [modalEntity, setModalEntity] = useState(null); // { type, item, isEdit }
  const [deleteTarget, setDeleteTarget] = useState(null); // { type, id, title }
  const [studentQuery, setStudentQuery] = useState('');
  const [studentFilter, setStudentFilter] = useState('All');

  // Website CMS editable state
  const [cmsDraft, setCmsDraft] = useState(catalog.websiteContent || DEFAULT_WEBSITE_CONTENT);
  useEffect(() => {
    setCmsDraft(catalog.websiteContent || DEFAULT_WEBSITE_CONTENT);
  }, [catalog.websiteContent]);

  // App Download Management state
  const [apkForm, setApkForm] = useState({
    version: catalog.currentAppVersion?.version || 'v1.0.19',
    apk_url: catalog.currentAppVersion?.apk_url || '',
    ios_url: catalog.currentAppVersion?.ios_url || '',
    file_size: catalog.currentAppVersion?.file_size || '4.23 MB',
    min_android_version: catalog.currentAppVersion?.min_android_version || 'Android 7.0 (API 24)+',
    release_date: catalog.currentAppVersion?.release_date || '2026-12-01',
    release_notes: catalog.currentAppVersion?.release_notes || '',
    is_download_enabled: catalog.currentAppVersion?.is_download_enabled !== false
  });
  const [apkUploading, setApkUploading] = useState(false);
  const [qrNonce, setQrNonce] = useState(0);

  useEffect(() => {
    if (catalog.currentAppVersion) {
      setApkForm({
        version: catalog.currentAppVersion.version || 'v1.0.19',
        apk_url: catalog.currentAppVersion.apk_url || '',
        ios_url: catalog.currentAppVersion.ios_url || '',
        file_size: catalog.currentAppVersion.file_size || '4.23 MB',
        min_android_version: catalog.currentAppVersion.min_android_version || 'Android 7.0 (API 24)+',
        release_date: catalog.currentAppVersion.release_date || '2026-12-01',
        release_notes: catalog.currentAppVersion.release_notes || '',
        is_download_enabled: catalog.currentAppVersion.is_download_enabled !== false
      });
    }
  }, [catalog.currentAppVersion]);

  const showNotice = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadOverview = async () => {
    try {
      const data = await portalService.fetchAdminOverview();
      setOverview(data);
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  useEffect(() => {
    loadOverview();
  }, [activeTab]);

  // Unified save handler for Jobs, Internships, Scholarships, Courses, Careers, Notifications
  const handleSaveModal = async (formValues) => {
    try {
      setErrorBanner('');
      await portalService.saveEntity(modalEntity.type, formValues, modalEntity.isEdit);
      setModalEntity(null);
      await onRefreshCatalog();
      await loadOverview();
      showNotice(`${modalEntity.type.toUpperCase()} saved and synchronized live!`);
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  const handleTogglePublish = async (type, item) => {
    try {
      await portalService.saveEntity(type, { ...item, isPublished: item.isPublished === false }, true);
      await onRefreshCatalog();
      await loadOverview();
      showNotice(item.isPublished === false ? 'Listing published to website & mobile app.' : 'Listing unpublished.');
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await portalService.deleteEntity(deleteTarget.type, deleteTarget.id);
      setDeleteTarget(null);
      await onRefreshCatalog();
      await loadOverview();
      showNotice(`Deleted "${deleteTarget.title}" cleanly.`);
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  const handleSaveWebsiteCms = async (e) => {
    e.preventDefault();
    try {
      await portalService.updateWebsiteContent(cmsDraft);
      await onRefreshCatalog();
      await loadOverview();
      showNotice('Website content saved and published live!');
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  const handleApkFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setApkUploading(true);
    setErrorBanner('');
    try {
      const { apkUrl, storagePath } = await portalService.uploadApkToSupabase(file, apkForm.version);
      const sizeMb = `${(file.size / (1024 * 1024)).toFixed(2)} MB`;
      setApkForm((prev) => ({
        ...prev,
        apk_url: apkUrl,
        storage_path: storagePath,
        file_size: sizeMb
      }));
      showNotice('APK uploaded to Supabase Storage! Click Publish Version to make it live.');
    } catch (err) {
      setErrorBanner(err.message);
    } finally {
      setApkUploading(false);
    }
  };

  const handlePublishApk = async (e) => {
    e.preventDefault();
    try {
      await portalService.publishAppVersion({
        ...apkForm,
        is_current: true
      });
      await onRefreshCatalog();
      await loadOverview();
      setQrNonce((n) => n + 1);
      showNotice(`Published Android App ${apkForm.version} and updated QR Code!`);
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  const handleToggleDownloadButton = async () => {
    if (!catalog.currentAppVersion?.id) return;
    try {
      const next = !apkForm.is_download_enabled;
      await portalService.updateAppVersion(catalog.currentAppVersion.id, { is_download_enabled: next });
      setApkForm((prev) => ({ ...prev, is_download_enabled: next }));
      await onRefreshCatalog();
      showNotice(next ? 'Download button enabled on website.' : 'Download button disabled on website.');
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  const totalActiveOpps =
    catalog.jobs.filter((i) => i.isPublished !== false).length +
    catalog.internships.filter((i) => i.isPublished !== false).length +
    catalog.scholarships.filter((i) => i.isPublished !== false).length +
    catalog.courses.filter((i) => i.isPublished !== false).length;

  const studentUsers = overview.users.filter((u) => u.role !== 'admin');
  const filteredStudents = studentUsers.filter((s) => {
    const matchesQ = `${s.name} ${s.email} ${s.college || ''} ${s.educationLevel || ''}`
      .toLowerCase()
      .includes(studentQuery.toLowerCase());
    if (!matchesQ) return false;
    if (studentFilter === 'Active') return s.isActive !== false;
    if (studentFilter === 'Suspended') return s.isActive === false;
    return true;
  });

  return (
    <div className="admin-shell">
      {/* Modern Light Sidebar */}
      <aside className="admin-sidebar">
        <div className="brand-logo" style={{ padding: '6px 10px 20px', borderBottom: '1px solid #f1f5f9', marginBottom: '14px' }}>
          <div className="brand-icon-box" style={{ width: '36px', height: '36px' }}>
            <GraduationCap size={19} />
          </div>
          <div>
            <div style={{ fontSize: '15px', fontWeight: 800 }}>Career Guidance</div>
            <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 500 }}>Admin Console</div>
          </div>
        </div>

        <div style={{ flex: 1 }}>
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`admin-nav-btn ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => setActiveTab(item.id)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '12px', marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <button type="button" className="admin-nav-btn" onClick={onOpenWebsite}>
            <ExternalLink size={17} />
            <span>View Public Website</span>
          </button>
          <button type="button" className="admin-nav-btn" onClick={onLogout} style={{ color: '#dc2626' }}>
            <LogOut size={17} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="admin-main">
        {/* Top Bar */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
          <div>
            <h1 style={{ fontSize: '24px', fontWeight: 800 }}>
              {SIDEBAR_ITEMS.find((s) => s.id === activeTab)?.label || 'Admin Dashboard'}
            </h1>
            <p style={{ fontSize: '13.5px', color: '#64748b' }}>
              Signed in as <strong>{adminUser?.email}</strong> · Real-time Supabase + Mobile App Sync Active
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span className={`pill-tag ${catalog.supabaseConnected ? 'pill-green' : 'pill-amber'}`}>
              {catalog.supabaseConnected ? '● Supabase Connected' : '● Backend API Sync'}
            </span>
          </div>
        </div>

        {/* Toast & Error Alerts */}
        {toast && (
          <div style={{ padding: '12px 16px', borderRadius: '12px', background: '#ecfdf5', color: '#065f46', border: '1px solid #a7f3d0', marginBottom: '18px', fontSize: '14px', fontWeight: 600 }}>
            ✓ {toast}
          </div>
        )}
        {errorBanner && (
          <div style={{ padding: '12px 16px', borderRadius: '12px', background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca', marginBottom: '18px', fontSize: '14px', display: 'flex', justifyContent: 'space-between' }}>
            <span>{errorBanner}</span>
            <button type="button" onClick={() => setErrorBanner('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#b91c1c' }}><X size={16} /></button>
          </div>
        )}

        {/* 1. DASHBOARD OVERVIEW */}
        {activeTab === 'dashboard' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div className="grid-3">
              <StatCard label="Registered Students" value={studentUsers.length} color="#2563eb" sub="Verified student accounts" />
              <StatCard label="Active Opportunities" value={totalActiveOpps} color="#7c3aed" sub="Published across Web & Mobile" />
              <StatCard label="Total Jobs" value={catalog.jobs.length} color="#0284c7" sub="Graduate & fresher roles" />
              <StatCard label="Total Internships" value={catalog.internships.length} color="#4f46e5" sub="Govt & corporate roles" />
              <StatCard label="Total Scholarships" value={catalog.scholarships.length} color="#059669" sub="Active funding grants" />
              <StatCard label="Total Courses" value={catalog.courses.length} color="#0ea5e9" sub="Free & certified programs" />
            </div>

            {/* Clean Light SVG Bar Chart + Recent Admin Activities */}
            <div className="grid-2">
              <div className="light-card">
                <h3 style={{ fontSize: '17px', fontWeight: 700, marginBottom: '16px' }}>Portal Distribution Overview</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {[
                    { label: 'Jobs', val: catalog.jobs.length, color: '#2563eb' },
                    { label: 'Internships', val: catalog.internships.length, color: '#7c3aed' },
                    { label: 'Scholarships', val: catalog.scholarships.length, color: '#0ea5e9' },
                    { label: 'Courses', val: catalog.courses.length, color: '#059669' },
                    { label: 'Careers', val: catalog.careers.length, color: '#f59e0b' }
                  ].map((row) => {
                    const maxVal = Math.max(8, catalog.jobs.length, catalog.internships.length, catalog.scholarships.length, catalog.courses.length, catalog.careers.length);
                    const pct = Math.round((row.val / maxVal) * 100);
                    return (
                      <div key={row.label}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>
                          <span>{row.label}</span>
                          <span style={{ color: row.color }}>{row.val}</span>
                        </div>
                        <div style={{ width: '100%', height: '10px', background: '#eff6ff', borderRadius: '99px', overflow: 'hidden' }}>
                          <div style={{ width: `${pct}%`, height: '100%', background: row.color, borderRadius: '99px', transition: 'width 0.4s ease' }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="light-card">
                <h3 style={{ fontSize: '17px', fontWeight: 700, marginBottom: '14px' }}>Recent Administrator Activities</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '260px', overflowY: 'auto' }}>
                  {overview.logs.slice(0, 8).map((log) => (
                    <div key={log.id} style={{ padding: '10px 12px', borderRadius: '12px', background: '#f8fbff', border: '1px solid #e2e8f0', fontSize: '13px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                        <span style={{ color: '#2563eb' }}>{log.action} · {log.entity_type}</span>
                        <span style={{ fontSize: '11px', color: '#64748b' }}>
                          {new Date(log.created_at).toLocaleString()}
                        </span>
                      </div>
                      <div style={{ color: '#334155', marginTop: '2px' }}>{log.details}</div>
                    </div>
                  ))}
                  {overview.logs.length === 0 && (
                    <div style={{ color: '#64748b', fontSize: '13px', padding: '16px 0' }}>
                      Administrator updates and CRUD events will appear here automatically.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. WEBSITE MANAGEMENT */}
        {activeTab === 'website' && (
          <form className="light-card" onSubmit={handleSaveWebsiteCms} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 700 }}>Public Website Content Management</h3>

            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '5px' }}>Top Announcement Banner</label>
              <input className="input-field" value={cmsDraft.announcement_banner || ''} onChange={(e) => setCmsDraft({ ...cmsDraft, announcement_banner: e.target.value })} />
            </div>

            <div className="grid-2">
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '5px' }}>Homepage Hero Heading</label>
                <input className="input-field" value={cmsDraft.hero_heading || ''} onChange={(e) => setCmsDraft({ ...cmsDraft, hero_heading: e.target.value })} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '5px' }}>Footer Tagline</label>
                <input className="input-field" value={cmsDraft.footer_tagline || ''} onChange={(e) => setCmsDraft({ ...cmsDraft, footer_tagline: e.target.value })} />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '5px' }}>Homepage Hero Description</label>
              <textarea rows={2} className="input-field" value={cmsDraft.hero_description || ''} onChange={(e) => setCmsDraft({ ...cmsDraft, hero_description: e.target.value })} />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '5px' }}>About Us Introduction</label>
              <textarea rows={2} className="input-field" value={cmsDraft.about_intro || ''} onChange={(e) => setCmsDraft({ ...cmsDraft, about_intro: e.target.value })} />
            </div>

            <div className="grid-2">
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '5px' }}>Platform Mission</label>
                <textarea rows={2} className="input-field" value={cmsDraft.about_mission || ''} onChange={(e) => setCmsDraft({ ...cmsDraft, about_mission: e.target.value })} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '5px' }}>Platform Vision</label>
                <textarea rows={2} className="input-field" value={cmsDraft.about_vision || ''} onChange={(e) => setCmsDraft({ ...cmsDraft, about_vision: e.target.value })} />
              </div>
            </div>

            <div className="grid-3">
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '5px' }}>Contact Email</label>
                <input className="input-field" value={cmsDraft.contact_email || ''} onChange={(e) => setCmsDraft({ ...cmsDraft, contact_email: e.target.value })} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '5px' }}>Contact Phone</label>
                <input className="input-field" value={cmsDraft.contact_phone || ''} onChange={(e) => setCmsDraft({ ...cmsDraft, contact_phone: e.target.value })} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '5px' }}>Campus Address</label>
                <input className="input-field" value={cmsDraft.contact_address || ''} onChange={(e) => setCmsDraft({ ...cmsDraft, contact_address: e.target.value })} />
              </div>
            </div>

            <div className="grid-2">
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '5px' }}>GitHub URL</label>
                <input className="input-field" value={cmsDraft.social_links?.github || ''} onChange={(e) => setCmsDraft({ ...cmsDraft, social_links: { ...(cmsDraft.social_links || {}), github: e.target.value } })} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '5px' }}>LinkedIn URL</label>
                <input className="input-field" value={cmsDraft.social_links?.linkedin || ''} onChange={(e) => setCmsDraft({ ...cmsDraft, social_links: { ...(cmsDraft.social_links || {}), linkedin: e.target.value } })} />
              </div>
            </div>

            <div>
              <button type="submit" className="btn btn-primary">
                <Check size={16} /> Save &amp; Publish Website Content
              </button>
            </div>
          </form>
        )}

        {/* 3-7. JOBS, INTERNSHIPS, SCHOLARSHIPS, COURSES, CAREERS MANAGEMENT */}
        {['jobs', 'internships', 'scholarships', 'courses', 'careers'].includes(activeTab) && (
          <EntityManagerSection
            entityKey={activeTab}
            items={catalog[activeTab] || []}
            onAdd={() => {
              const typeSingular = activeTab.slice(0, -1);
              setModalEntity({ type: typeSingular, item: {}, isEdit: false });
            }}
            onEdit={(item) => {
              const typeSingular = activeTab.slice(0, -1);
              setModalEntity({ type: typeSingular, item, isEdit: true });
            }}
            onTogglePublish={(item) => handleTogglePublish(activeTab.slice(0, -1), item)}
            onDelete={(item) => setDeleteTarget({ type: activeTab.slice(0, -1), id: item.id, title: item.title })}
          />
        )}

        {/* 8. NOTIFICATIONS MANAGEMENT */}
        {activeTab === 'notifications' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <p style={{ fontSize: '14px', color: '#64748b' }}>Announcements pushed here appear directly inside the Mobile App notification center.</p>
              <button type="button" className="btn btn-primary" onClick={() => setModalEntity({ type: 'notification', item: { badge: 'Announcement', badgeType: 'default', isPublished: true }, isEdit: false })}>
                <Plus size={16} /> Create Announcement
              </button>
            </div>

            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Message</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {catalog.notifications.map((n) => (
                    <tr key={n.id}>
                      <td style={{ fontWeight: 700 }}>{n.title}</td>
                      <td style={{ color: '#475569' }}>{n.subtitle || n.message}</td>
                      <td><span className={`pill-tag ${n.badgeType === 'warning' ? 'pill-amber' : ''}`}>{n.badge || 'Update'}</span></td>
                      <td>
                        <span className={`pill-tag ${n.isPublished !== false ? 'pill-green' : 'pill-amber'}`}>
                          {n.isPublished !== false ? 'Published' : 'Hidden'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button type="button" className="btn btn-outline" style={{ padding: '6px 10px' }} onClick={() => setModalEntity({ type: 'notification', item: n, isEdit: true })} title="Edit">
                            <Pencil size={14} />
                          </button>
                          <button type="button" className="btn btn-outline" style={{ padding: '6px 10px' }} onClick={() => handleTogglePublish('notification', n)} title="Publish / Unpublish">
                            {n.isPublished !== false ? <EyeOff size={14} /> : <Eye size={14} />}
                          </button>
                          <button type="button" className="btn btn-danger-soft" style={{ padding: '6px 10px' }} onClick={() => setDeleteTarget({ type: 'notification', id: n.id, title: n.title })} title="Delete">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 9. STUDENT MANAGEMENT */}
        {activeTab === 'students' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
              <div style={{ position: 'relative', flex: '1 1 280px' }}>
                <Search size={16} color="#64748b" style={{ position: 'absolute', left: '14px', top: '13px' }} />
                <input className="input-field" style={{ paddingLeft: '40px' }} placeholder="Search students by name, email, or college..." value={studentQuery} onChange={(e) => setStudentQuery(e.target.value)} />
              </div>
              <select className="input-field" style={{ width: '160px' }} value={studentFilter} onChange={(e) => setStudentFilter(e.target.value)}>
                <option value="All">All Status</option>
                <option value="Active">Active Only</option>
                <option value="Suspended">Suspended</option>
              </select>
            </div>

            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Email</th>
                    <th>Education &amp; College</th>
                    <th>Joined</th>
                    <th>Status</th>
                    <th>Manage</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((s) => (
                    <tr key={s.id}>
                      <td style={{ fontWeight: 700 }}>{s.name}</td>
                      <td>{s.email}</td>
                      <td>
                        <div>{s.educationLevel || 'Undergraduate'}</div>
                        <div style={{ fontSize: '12px', color: '#64748b' }}>{s.college || 'University'}</div>
                      </td>
                      <td>{s.joinDate || '2026'}</td>
                      <td>
                        <span className={`pill-tag ${s.isActive !== false ? 'pill-green' : 'pill-amber'}`}>
                          {s.isActive !== false ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-outline"
                          style={{ padding: '6px 12px', fontSize: '12px' }}
                          onClick={async () => {
                            await portalService.toggleStudentStatus(s.id, s.isActive === false);
                            await loadOverview();
                            showNotice('Updated student account status.');
                          }}
                        >
                          {s.isActive !== false ? 'Suspend' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredStudents.length === 0 && (
                    <tr><td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: '24px' }}>No matching students found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 10. APPLICATION MANAGEMENT */}
        {activeTab === 'applications' && (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Opportunity</th>
                  <th>Category</th>
                  <th>Organization</th>
                  <th>Applied Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {overview.applications.map((app) => (
                  <tr key={app.id}>
                    <td style={{ fontWeight: 700 }}>{app.targetTitle || app.title}</td>
                    <td><span className="pill-tag">{app.category}</span></td>
                    <td>{app.entityName}</td>
                    <td>{app.appliedDate}</td>
                    <td>
                      <select
                        className="input-field"
                        style={{ padding: '6px 10px', fontSize: '13px', width: '140px' }}
                        value={app.status || 'Applied'}
                        onChange={async (e) => {
                          await portalService.updateApplicationStatus(app.id, e.target.value);
                          await loadOverview();
                          showNotice('Application status updated.');
                        }}
                      >
                        <option value="Applied">Applied</option>
                        <option value="In Review">In Review</option>
                        <option value="Accepted">Accepted</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    </td>
                  </tr>
                ))}
                {overview.applications.length === 0 && (
                  <tr><td colSpan={5} style={{ textAlign: 'center', color: '#64748b', padding: '24px' }}>No student applications tracked yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* 11. APPLICATION DOWNLOAD MANAGEMENT (APK + SUPABASE STORAGE + QR) */}
        {activeTab === 'downloads' && (
          <div className="grid-2" style={{ alignItems: 'start' }}>
            <form className="light-card" onSubmit={handlePublishApk} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontSize: '18px', fontWeight: 700 }}>APK Release &amp; Storage Upload</h3>
                <button type="button" className={`btn ${apkForm.is_download_enabled ? 'btn-outline' : 'btn-danger-soft'}`} style={{ padding: '6px 12px', fontSize: '12px' }} onClick={handleToggleDownloadButton}>
                  {apkForm.is_download_enabled ? 'Download Enabled' : 'Download Disabled'}
                </button>
              </div>

              <div style={{ background: '#f8fbff', border: '1.5px dashed #93c5fd', borderRadius: '14px', padding: '16px', textAlign: 'center' }}>
                <UploadCloud size={26} color="#2563eb" style={{ marginBottom: '6px' }} />
                <div style={{ fontSize: '13.5px', fontWeight: 600, marginBottom: '8px' }}>Upload Android APK to Supabase Storage (`apks` bucket)</div>
                <input type="file" accept=".apk" onChange={handleApkFileSelect} disabled={apkUploading} />
                {apkUploading && <div style={{ fontSize: '12px', color: '#2563eb', marginTop: '6px' }}>Uploading APK to Supabase Storage...</div>}
              </div>

              <div className="grid-2" style={{ gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>App Version</label>
                  <input className="input-field" required value={apkForm.version} onChange={(e) => setApkForm({ ...apkForm, version: e.target.value })} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>File Size</label>
                  <input className="input-field" required value={apkForm.file_size} onChange={(e) => setApkForm({ ...apkForm, file_size: e.target.value })} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Min Android Version</label>
                  <input className="input-field" required value={apkForm.min_android_version} onChange={(e) => setApkForm({ ...apkForm, min_android_version: e.target.value })} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Release Date</label>
                  <input type="date" className="input-field" required value={apkForm.release_date} onChange={(e) => setApkForm({ ...apkForm, release_date: e.target.value })} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Published APK Download URL</label>
                <input className="input-field" required value={apkForm.apk_url} onChange={(e) => setApkForm({ ...apkForm, apk_url: e.target.value })} />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>iOS Download URL (Optional — defaults to CareerGuide-iOS.mobileconfig)</label>
                <input className="input-field" placeholder="Optional TestFlight, App Store, or .ipa link" value={apkForm.ios_url || ''} onChange={(e) => setApkForm({ ...apkForm, ios_url: e.target.value })} />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Release Notes</label>
                <textarea rows={2} className="input-field" value={apkForm.release_notes} onChange={(e) => setApkForm({ ...apkForm, release_notes: e.target.value })} />
              </div>

              <button type="submit" className="btn btn-primary">
                <Check size={16} /> Publish Version to Website
              </button>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="light-card" style={{ textAlign: 'center' }}>
                <h3 style={{ fontSize: '17px', fontWeight: 700, marginBottom: '14px' }}>Live Download QR Code</h3>
                <div style={{ display: 'inline-block', padding: '16px', background: '#ffffff', borderRadius: '16px', border: '1px solid #dbeafe' }}>
                  {apkForm.apk_url ? (
                    <QRCodeSVG key={qrNonce} value={apkForm.apk_url} size={170} bgColor="#ffffff" fgColor="#0f172a" />
                  ) : null}
                </div>
                <div style={{ fontSize: '12px', color: '#64748b', marginTop: '10px', wordBreak: 'break-all' }}>{apkForm.apk_url}</div>
                <button type="button" className="btn btn-outline" style={{ marginTop: '12px' }} onClick={() => { setQrNonce((n) => n + 1); showNotice('QR Code refreshed.'); }}>
                  <RefreshCw size={15} /> Refresh QR Code
                </button>
              </div>

              <div className="light-card">
                <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '10px' }}>Version History</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {(catalog.appVersions || []).map((v) => (
                    <div key={v.id} style={{ padding: '10px 12px', borderRadius: '12px', background: '#f8fbff', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '14px' }}>{v.version} {v.is_current && <span className="pill-tag pill-green" style={{ marginLeft: '6px' }}>Live</span>}</div>
                        <div style={{ fontSize: '12px', color: '#64748b' }}>{v.release_date} · {v.file_size}</div>
                      </div>
                      <a href={v.apk_url} target="_blank" rel="noopener noreferrer" style={{ color: '#2563eb', fontSize: '12px', fontWeight: 600 }}>Test Link ↗</a>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 12. CONTACT MESSAGES */}
        {activeTab === 'messages' && (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Sender</th>
                  <th>Subject &amp; Message</th>
                  <th>Received</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {overview.contactMessages.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{m.name}</div>
                      <div style={{ fontSize: '12px', color: '#64748b' }}>{m.email}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{m.subject}</div>
                      <div style={{ fontSize: '13px', color: '#475569' }}>{m.message}</div>
                    </td>
                    <td style={{ fontSize: '12px', color: '#64748b' }}>{new Date(m.created_at).toLocaleDateString()}</td>
                    <td>
                      <select
                        className="input-field"
                        style={{ padding: '6px 10px', width: '125px', fontSize: '13px' }}
                        value={m.status || 'Unread'}
                        onChange={async (e) => {
                          await portalService.updateContactStatus(m.id, e.target.value);
                          await loadOverview();
                        }}
                      >
                        <option value="Unread">Unread</option>
                        <option value="Reviewed">Reviewed</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-danger-soft"
                        style={{ padding: '6px 10px' }}
                        onClick={async () => {
                          await portalService.deleteContactMessage(m.id);
                          await loadOverview();
                          showNotice('Contact inquiry deleted.');
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
                {overview.contactMessages.length === 0 && (
                  <tr><td colSpan={5} style={{ textAlign: 'center', color: '#64748b', padding: '24px' }}>No contact messages yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* 13. SETTINGS */}
        {activeTab === 'settings' && (
          <div className="light-card" style={{ maxWidth: '680px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 700 }}>Ecosystem &amp; Database Configuration</h3>
            <div style={{ padding: '14px', borderRadius: '14px', background: '#f8fbff', border: '1px solid #dbeafe', fontSize: '13.5px' }}>
              <div><strong>Supabase Project URL:</strong> https://udfgeqomkfaoonizykbe.supabase.co</div>
              <div style={{ marginTop: '6px' }}><strong>Storage Bucket:</strong> <code>apks</code> (Public Read, Admin Write)</div>
              <div style={{ marginTop: '6px' }}><strong>Realtime Synchronization:</strong> Enabled across Public Website, Admin Dashboard &amp; Android App</div>
              <div style={{ marginTop: '6px' }}><strong>Admin Authentication:</strong> Role-based access + Mandatory 6-digit Email OTP</div>
              <div style={{ marginTop: '6px' }}><strong>Professional Onboarding:</strong> Verified counselors/officers can register at <code>#admin-register</code> with mandatory 6-digit Email OTP verification.</div>
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button type="button" className="btn btn-primary" onClick={onOpenWebsite}>
                Open Public Website
              </button>
              <button type="button" className="btn btn-outline" onClick={onRefreshCatalog}>
                <RefreshCw size={15} /> Force Sync All Data
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Add / Edit Modal */}
      {modalEntity && (
        <EntityModal
          entityType={modalEntity.type}
          initialData={modalEntity.item}
          isEdit={modalEntity.isEdit}
          onClose={() => setModalEntity(null)}
          onSave={handleSaveModal}
        />
      )}

      {/* Confirm Delete Modal */}
      {deleteTarget && (
        <div className="modal-overlay" onClick={() => setDeleteTarget(null)}>
          <div className="modal-card" style={{ maxWidth: '420px' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '19px', fontWeight: 700, marginBottom: '8px' }}>Confirm Deletion</h3>
            <p style={{ fontSize: '14px', color: '#475569', marginBottom: '20px' }}>
              Are you sure you want to delete <strong>{deleteTarget.title}</strong>? This immediately removes it from the Public Website and Mobile Application.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button type="button" className="btn btn-outline" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button type="button" className="btn btn-danger-soft" onClick={handleConfirmDelete}>Delete Permanently</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const StatCard = ({ label, value, color, sub }) => (
  <div className="light-card" style={{ padding: '20px' }}>
    <div style={{ fontSize: '13px', color: '#64748b', fontWeight: 600 }}>{label}</div>
    <div style={{ fontSize: '32px', fontWeight: 800, color, margin: '6px 0 4px' }}>{value}</div>
    <div style={{ fontSize: '12px', color: '#64748b' }}>{sub}</div>
  </div>
);

const EntityManagerSection = ({ entityKey, items, onAdd, onEdit, onTogglePublish, onDelete }) => {
  const [query, setQuery] = useState('');
  const filtered = items.filter((item) =>
    `${item.title} ${item.company || item.provider || ''} ${item.location || item.category || ''}`
      .toLowerCase()
      .includes(query.toLowerCase())
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '12px' }}>
        <div style={{ position: 'relative', flex: '1 1 280px', maxWidth: '420px' }}>
          <Search size={16} color="#64748b" style={{ position: 'absolute', left: '14px', top: '13px' }} />
          <input className="input-field" style={{ paddingLeft: '40px' }} placeholder={`Search ${entityKey}...`} value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <button type="button" className="btn btn-primary" onClick={onAdd}>
          <Plus size={16} /> Add New {entityKey.slice(0, -1)}
        </button>
      </div>

      <div className="table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Organization / Category</th>
              <th>Pay / Fees / Salary</th>
              <th>Deadline</th>
              <th>Visibility</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => (
              <tr key={item.id}>
                <td style={{ fontWeight: 700 }}>{item.title}</td>
                <td>{item.company || item.provider || item.category}</td>
                <td>{item.salary || item.stipend || item.amount || item.fees || item.salaryRange || 'Verified'}</td>
                <td>{item.deadline || item.duration || item.demand || 'Open'}</td>
                <td>
                  <span className={`pill-tag ${item.isPublished !== false ? 'pill-green' : 'pill-amber'}`}>
                    {item.isPublished !== false ? 'Published' : 'Unpublished'}
                  </span>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button type="button" className="btn btn-outline" style={{ padding: '6px 10px' }} onClick={() => onEdit(item)} title="Edit">
                      <Pencil size={14} />
                    </button>
                    <button type="button" className="btn btn-outline" style={{ padding: '6px 10px' }} onClick={() => onTogglePublish(item)} title="Publish / Unpublish">
                      {item.isPublished !== false ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                    <button type="button" className="btn btn-danger-soft" style={{ padding: '6px 10px' }} onClick={() => onDelete(item)} title="Delete">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: '24px' }}>No {entityKey} found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const EntityModal = ({ entityType, initialData, isEdit, onClose, onSave }) => {
  const [form, setForm] = useState({
    ...initialData,
    title: initialData.title || '',
    company: initialData.company || '',
    provider: initialData.provider || '',
    location: initialData.location || 'Pan-India',
    salary: initialData.salary || '',
    stipend: initialData.stipend || '',
    amount: initialData.amount || '',
    fees: initialData.fees || '',
    duration: initialData.duration || '',
    deadline: initialData.deadline || 'Open',
    category: initialData.category || 'Tech',
    eligibility: initialData.eligibility || '',
    requirements: initialData.requirements || '',
    roleOverview: initialData.roleOverview || initialData.about || '',
    officialUrl: initialData.officialUrl || initialData.official_url || '',
    badge: initialData.badge || (entityType === 'notification' ? 'Announcement' : 'Verified'),
    subtitle: initialData.subtitle || '',
    salaryRange: initialData.salaryRange || '',
    demand: initialData.demand || 'High demand',
    tagline: initialData.tagline || '',
    isPublished: initialData.isPublished !== false
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = { ...form };
    if (entityType === 'course') {
      payload.about = form.roleOverview;
      payload.externalUrl = form.officialUrl;
    } else if (entityType !== 'career' && entityType !== 'notification') {
      payload.externalUrl = form.officialUrl;
    }
    if (entityType === 'career' && !payload.overview) {
      payload.overview = {
        description: form.roleOverview || form.tagline,
        keySkills: ['Problem Solving', 'Communication'],
        education: 'Relevant undergraduate degree or portfolio',
        roadmapId: payload.id || 'ai-ml-engineer'
      };
      payload.chips = [form.salaryRange || 'Competitive', form.demand || 'High demand'];
    }
    onSave(payload);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '19px', fontWeight: 800, textTransform: 'capitalize' }}>
            {isEdit ? `Edit ${entityType}` : `Add New ${entityType}`}
          </h3>
          <button type="button" onClick={onClose} style={{ background: '#eff6ff', border: 'none', borderRadius: '10px', padding: '8px', cursor: 'pointer', color: '#2563eb' }}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Title *</label>
            <input className="input-field" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>

          {entityType === 'notification' ? (
            <>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Message *</label>
                <textarea rows={3} className="input-field" required value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Category Badge</label>
                <select className="input-field" value={form.badge} onChange={(e) => setForm({ ...form, badge: e.target.value, badgeType: e.target.value === 'Urgent' ? 'warning' : 'default' })}>
                  <option value="Announcement">Announcement</option>
                  <option value="Urgent">Urgent</option>
                  <option value="Scholarship">Scholarship</option>
                  <option value="Job">Job</option>
                  <option value="Internship">Internship</option>
                  <option value="Course">Course</option>
                </select>
              </div>
            </>
          ) : (
            <>
              <div className="grid-2" style={{ gap: '12px' }}>
                {(entityType === 'job' || entityType === 'internship') && (
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Company / Organization *</label>
                    <input className="input-field" required value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
                  </div>
                )}
                {(entityType === 'scholarship' || entityType === 'course') && (
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Provider / Institution *</label>
                    <input className="input-field" required value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value })} />
                  </div>
                )}
                {entityType === 'career' && (
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Category</label>
                    <select className="input-field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                      <option value="Tech">Tech</option>
                      <option value="Health">Health</option>
                      <option value="Business">Business</option>
                      <option value="Design">Design</option>
                    </select>
                  </div>
                )}
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>
                    {entityType === 'job' ? 'Salary' : entityType === 'internship' ? 'Stipend' : entityType === 'scholarship' ? 'Award Amount' : entityType === 'course' ? 'Fees' : 'Salary Range'}
                  </label>
                  <input
                    className="input-field"
                    value={entityType === 'job' ? form.salary : entityType === 'internship' ? form.stipend : entityType === 'scholarship' ? form.amount : entityType === 'course' ? form.fees : form.salaryRange}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (entityType === 'job') setForm({ ...form, salary: val });
                      else if (entityType === 'internship') setForm({ ...form, stipend: val });
                      else if (entityType === 'scholarship') setForm({ ...form, amount: val });
                      else if (entityType === 'course') setForm({ ...form, fees: val });
                      else setForm({ ...form, salaryRange: val });
                    }}
                  />
                </div>
              </div>

              {entityType !== 'career' && (
                <>
                  <div className="grid-2" style={{ gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>
                        {entityType === 'course' ? 'Duration' : 'Location / Category'}
                      </label>
                      <input
                        className="input-field"
                        value={entityType === 'course' ? form.duration : form.location}
                        onChange={(e) => entityType === 'course' ? setForm({ ...form, duration: e.target.value }) : setForm({ ...form, location: e.target.value })}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Deadline</label>
                      <input className="input-field" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Verified Official Application / Enrollment URL *</label>
                    <input
                      type="url"
                      required
                      className="input-field"
                      placeholder="https://..."
                      value={form.officialUrl}
                      onChange={(e) => setForm({ ...form, officialUrl: e.target.value })}
                    />
                  </div>
                </>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Eligibility / Requirements</label>
                <textarea rows={2} className="input-field" value={form.eligibility || form.requirements} onChange={(e) => setForm({ ...form, eligibility: e.target.value, requirements: e.target.value })} />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Description / Overview</label>
                <textarea rows={2} className="input-field" value={form.roleOverview || form.tagline} onChange={(e) => setForm({ ...form, roleOverview: e.target.value, tagline: e.target.value })} />
              </div>
            </>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
            <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">{isEdit ? 'Save Changes' : 'Create & Publish'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AdminDashboard;
