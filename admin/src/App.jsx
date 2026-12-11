import React, { useCallback, useEffect, useState } from 'react';
import PublicWebsite from './pages/PublicWebsite';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import { portalService, DEFAULT_WEBSITE_CONTENT, DEFAULT_APP_VERSION } from './services/portalService';

const EMPTY_CATALOG = {
  jobs: [],
  internships: [],
  scholarships: [],
  courses: [],
  careers: [],
  notifications: [],
  websiteContent: DEFAULT_WEBSITE_CONTENT,
  currentAppVersion: DEFAULT_APP_VERSION,
  appVersions: [DEFAULT_APP_VERSION],
  supabaseConnected: false
};

function readStoredAdminUser() {
  try {
    const token = localStorage.getItem('cg_admin_token');
    const rawUser = localStorage.getItem('cg_admin_user');
    if (!token || !rawUser) return null;
    const parsed = JSON.parse(rawUser);
    return parsed?.email ? parsed : null;
  } catch {
    return null;
  }
}

function getInitialView(hasSession) {
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  if (path.startsWith('/admin') || hash.startsWith('#admin') || hash.startsWith('#/admin')) {
    return hasSession ? 'admin' : 'login';
  }
  return 'website';
}

function getInitialLoginMode() {
  const hash = window.location.hash.toLowerCase();
  return hash === '#admin-register' ? 'register' : 'login';
}

export default function App() {
  const [adminUser, setAdminUser] = useState(() => readStoredAdminUser());
  const [view, setView] = useState(() => getInitialView(Boolean(readStoredAdminUser())));
  const [loginMode, setLoginMode] = useState(() => getInitialLoginMode());
  const [catalog, setCatalog] = useState(EMPTY_CATALOG);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const loadCatalog = useCallback(async (includeUnpublished = false) => {
    try {
      const data = await portalService.fetchPublicCatalog({ includeUnpublished });
      setCatalog((prev) => ({
        ...prev,
        ...data,
        websiteContent: data.websiteContent
          ? { ...DEFAULT_WEBSITE_CONTENT, ...data.websiteContent }
          : prev.websiteContent || DEFAULT_WEBSITE_CONTENT,
        currentAppVersion: data.currentAppVersion || prev.currentAppVersion || DEFAULT_APP_VERSION
      }));
    } catch (err) {
      console.error('Failed to load portal catalog:', err);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    const includeUnpublished = view === 'admin' && Boolean(adminUser);
    loadCatalog(includeUnpublished);

    const unsubscribe = portalService.subscribeRealtime(() => {
      loadCatalog(includeUnpublished);
    });

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [view, adminUser, loadCatalog]);

  useEffect(() => {
    const onHashOrPop = () => {
      const path = window.location.pathname.toLowerCase();
      const hash = window.location.hash.toLowerCase();
      const wantsAdmin = path.startsWith('/admin') || hash.startsWith('#admin') || hash.startsWith('#/admin');
      if (wantsAdmin) {
        setLoginMode(hash === '#admin-register' || hash === '#/admin-register' ? 'register' : 'login');
        setView(adminUser ? 'admin' : 'login');
      } else if (view !== 'website' && (!hash || hash === '#home')) {
        setView('website');
      }
    };
    window.addEventListener('hashchange', onHashOrPop);
    window.addEventListener('popstate', onHashOrPop);
    return () => {
      window.removeEventListener('hashchange', onHashOrPop);
      window.removeEventListener('popstate', onHashOrPop);
    };
  }, [adminUser, view]);

  const navigateTo = (nextView, mode = 'login') => {
    if (nextView === 'login') {
      setLoginMode(mode === 'register' ? 'register' : 'login');
    }
    setView(nextView);
    if (nextView === 'admin' || nextView === 'login') {
      const targetHash = nextView === 'login' && mode === 'register' ? '#admin-register' : '#admin';
      if (window.location.hash !== targetHash) {
        window.history.replaceState(null, '', targetHash);
      }
    } else if (window.location.hash.startsWith('#admin') || window.location.hash === '#/admin') {
      window.history.replaceState(null, '', '#home');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoginSuccess = (user) => {
    setAdminUser(user);
    setView('admin');
    window.history.replaceState(null, '', '#admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    await portalService.signOutAdmin();
    setAdminUser(null);
    setView('website');
    window.history.replaceState(null, '', '#home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (view === 'login') {
    return (
      <AdminLogin
        initialMode={loginMode}
        onBackToWebsite={() => navigateTo('website')}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  if (view === 'admin') {
    if (!adminUser) {
      return (
        <AdminLogin
          initialMode={loginMode}
          onBackToWebsite={() => navigateTo('website')}
          onLoginSuccess={handleLoginSuccess}
        />
      );
    }
    return (
      <AdminDashboard
        adminUser={adminUser}
        catalog={catalog}
        loadingCatalog={loadingCatalog}
        onRefreshCatalog={() => loadCatalog(true)}
        onOpenWebsite={() => navigateTo('website')}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <PublicWebsite
      catalog={catalog}
      loadingCatalog={loadingCatalog}
      isAdminLoggedIn={Boolean(adminUser)}
      onNavigateLogin={(mode = 'login') => navigateTo('login', mode)}
      onOpenAdmin={() => navigateTo(adminUser ? 'admin' : 'login')}
      onDemoAdminLogin={async () => {
        const res = await portalService.demoAdminLogin();
        handleLoginSuccess(res.user);
      }}
    />
  );
}
