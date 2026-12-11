import React, { createContext, useContext, useState, useEffect, useMemo, useRef, useCallback } from 'react';
import confetti from 'canvas-confetti';
import { api } from '../services/api';
import { supabase } from '../utils/supabase';
import {
  INITIAL_USER,
  CAREERS_DATA,
  ROADMAPS,
  APTITUDE_TESTS,
  COURSES_DATA,
  SCHOLARSHIPS_DATA,
  JOBS_DATA,
  INTERNSHIPS_DATA,
  INITIAL_NOTIFICATIONS
} from '../data/mockData';

const AppContext = createContext(null);

/**
 * Compute personalized AI career recommendations using student profile & aptitude traits
 */
const scoreCareersForUser = (careersList, user, traitTotals = {}) => {
  const userTokens = [
    ...(Array.isArray(user?.skills) ? user.skills : []),
    ...(Array.isArray(user?.interests) ? user.interests : []),
    user?.targetCareer || '',
    user?.stream || '',
    user?.educationLevel || ''
  ]
    .join(' ')
    .toLowerCase();

  return careersList
    .map((career) => {
      const traitScore = (traitTotals[career.id] || 0) * 6;
      const keySkills = career.overview?.keySkills || [];
      const skillMatches = keySkills.filter((sk) =>
        userTokens.includes(sk.toLowerCase().split(/[ /\-]+/)[0])
      );
      const targetMatch =
        user?.targetCareer && career.title.toLowerCase().includes(user.targetCareer.toLowerCase()) ? 8 : 0;
      const categoryMatch = userTokens.includes((career.category || '').toLowerCase()) ? 5 : 0;

      const base = Math.max(58, Math.min(76, Math.round((career.matchPercent || 72) * 0.78)));
      const matchPercent = Math.min(
        98,
        Math.max(58, base + traitScore + skillMatches.length * 4 + targetMatch + categoryMatch)
      );

      let matchReason = `${career.demand} · ${career.salaryRange}`;
      if (skillMatches.length > 0) {
        matchReason = `Matches your skills: ${skillMatches.slice(0, 2).join(', ')}`;
      } else if (traitScore > 0) {
        matchReason = `Aligned with your assessment strengths in ${career.category}`;
      }

      return {
        ...career,
        matchPercent,
        matchReason
      };
    })
    .sort((a, b) => b.matchPercent - a.matchPercent);
};

export const AppProvider = ({ children }) => {
  // Theme & Viewport Frame State
  const [theme, setTheme] = useState(() => localStorage.getItem('cg_theme') || 'light');
  const [viewMode, setViewMode] = useState(() => localStorage.getItem('cg_view_mode') || 'phone');

  // Auth State
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('cg_user');
    return saved ? JSON.parse(saved) : INITIAL_USER;
  });
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return localStorage.getItem('cg_auth') === 'true' && Boolean(localStorage.getItem('cg_token'));
  });
  const [pendingAuth, setPendingAuth] = useState(null);

  // Navigation Stack
  const initialScreen =
    localStorage.getItem('cg_auth') === 'true' && localStorage.getItem('cg_token')
      ? 'dashboard'
      : 'splash';
  const [currentScreen, setCurrentScreen] = useState(initialScreen);
  const [historyStack, setHistoryStack] = useState([initialScreen]);
  const currentScreenRef = useRef(initialScreen);
  const historyStackRef = useRef([initialScreen]);
  const isAuthenticatedRef = useRef(isAuthenticated);
  const ignoreNextPopRef = useRef(false);

  useEffect(() => {
    currentScreenRef.current = currentScreen;
  }, [currentScreen]);

  useEffect(() => {
    historyStackRef.current = historyStack;
  }, [historyStack]);

  useEffect(() => {
    isAuthenticatedRef.current = isAuthenticated;
  }, [isAuthenticated]);

  // Live Catalog State (Backend-synced with verified mockData fallback)
  const [careers, setCareers] = useState(CAREERS_DATA);
  const [courses, setCourses] = useState(COURSES_DATA);
  const [scholarships, setScholarships] = useState(SCHOLARSHIPS_DATA);
  const [jobs, setJobs] = useState(JOBS_DATA);
  const [internships, setInternships] = useState(INTERNSHIPS_DATA);

  // Selected Entities
  const [selectedCareer, setSelectedCareer] = useState(CAREERS_DATA[0]);
  const [activeOpportunityTab, setActiveOpportunityTab] = useState('courses');
  const [selectedOpportunity, setSelectedOpportunity] = useState(COURSES_DATA[0]);
  const [selectedTest, setSelectedTest] = useState(APTITUDE_TESTS[0]);

  // Multi-career Roadmap State (with user-toggled progression)
  const [roadmapsMap, setRoadmapsMap] = useState(() => {
    const saved = localStorage.getItem('cg_roadmaps_map');
    if (saved) return JSON.parse(saved);
    const initial = {};
    Object.keys(ROADMAPS).forEach((k) => {
      initial[k] = ROADMAPS[k].steps;
    });
    return initial;
  });

  // Saved Bookmarks
  const [savedCareers, setSavedCareers] = useState(() => {
    const saved = localStorage.getItem('cg_saved_careers');
    return saved ? JSON.parse(saved) : ['ai-ml-engineer'];
  });
  const [savedOpportunities, setSavedOpportunities] = useState(() => {
    const saved = localStorage.getItem('cg_saved_opps');
    return saved ? JSON.parse(saved) : ['course-ml-specialization', 'aicte-pragati'];
  });

  // Notifications State
  const [notifications, setNotifications] = useState(() => {
    const saved = localStorage.getItem('cg_notifications');
    return saved ? JSON.parse(saved) : INITIAL_NOTIFICATIONS;
  });

  // Quiz Engine & AI Trait Totals State
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [traitTotals, setTraitTotals] = useState(() => {
    const saved = localStorage.getItem('cg_trait_totals');
    return saved ? JSON.parse(saved) : {};
  });
  const [quizResult, setQuizResult] = useState(() => {
    const saved = localStorage.getItem('cg_quiz_result');
    return saved ? JSON.parse(saved) : null;
  });

  // Global Search State
  const [searchQuery, setSearchQuery] = useState('');

  // Sync live backend catalog & notifications when online + listen to Supabase Realtime
  useEffect(() => {
    let active = true;
    const syncPortalData = async () => {
      const [cRes, coRes, sRes, jRes, iRes, nRes] = await Promise.all([
        api.getCareers(),
        api.getCourses(),
        api.getScholarships(),
        api.getJobs(),
        api.getInternships(),
        api.getNotifications()
      ]);
      if (!active) return;
      if (cRes?.success && Array.isArray(cRes.careers)) setCareers(cRes.careers);
      if (coRes?.success && Array.isArray(coRes.courses)) setCourses(coRes.courses);
      if (sRes?.success && Array.isArray(sRes.scholarships)) setScholarships(sRes.scholarships);
      if (jRes?.success && Array.isArray(jRes.jobs)) setJobs(jRes.jobs);
      if (iRes?.success && Array.isArray(iRes.internships)) setInternships(iRes.internships);
      if (nRes?.success && Array.isArray(nRes.notifications)) setNotifications(nRes.notifications);
    };
    syncPortalData();

    const intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') syncPortalData();
    }, 20000);
    window.addEventListener('focus', syncPortalData);

    let channel = null;
    if (import.meta.env.VITE_ENABLE_SUPABASE_REALTIME === 'true') {
      channel = supabase
        .channel('mobile-live-sync')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'careers' }, syncPortalData)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'courses' }, syncPortalData)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'scholarships' }, syncPortalData)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'internships' }, syncPortalData)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'placements' }, syncPortalData)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, syncPortalData)
        .subscribe((status) => {
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            supabase.removeChannel(channel);
          }
        });
    }

    return () => {
      active = false;
      clearInterval(intervalId);
      window.removeEventListener('focus', syncPortalData);
      if (channel) supabase.removeChannel(channel);
    };
  }, [isAuthenticated]);

  // Persist Theme & View Mode
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('cg_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('cg_view_mode', viewMode);
  }, [viewMode]);

  // Persist Auth
  useEffect(() => {
    localStorage.setItem('cg_user', JSON.stringify(user));
    localStorage.setItem('cg_auth', isAuthenticated ? 'true' : 'false');
  }, [user, isAuthenticated]);

  // Persist Roadmaps
  useEffect(() => {
    localStorage.setItem('cg_roadmaps_map', JSON.stringify(roadmapsMap));
  }, [roadmapsMap]);

  // Persist Bookmarks
  useEffect(() => {
    localStorage.setItem('cg_saved_careers', JSON.stringify(savedCareers));
  }, [savedCareers]);

  useEffect(() => {
    localStorage.setItem('cg_saved_opps', JSON.stringify(savedOpportunities));
  }, [savedOpportunities]);

  // Persist Notifications & AI traits
  useEffect(() => {
    localStorage.setItem('cg_notifications', JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    localStorage.setItem('cg_trait_totals', JSON.stringify(traitTotals));
  }, [traitTotals]);

  useEffect(() => {
    if (quizResult) localStorage.setItem('cg_quiz_result', JSON.stringify(quizResult));
  }, [quizResult]);

  // Navigation Handlers
  const navigate = useCallback((screenName, payload = null) => {
    const publicScreens = ['splash', 'login', 'register', 'forgot-password', 'otp-verify'];
    let targetScreen = screenName;
    if (!isAuthenticatedRef.current && !publicScreens.includes(screenName)) {
      targetScreen = 'login';
    }

    if (payload?.career) setSelectedCareer(payload.career);
    if (payload?.opportunity) setSelectedOpportunity(payload.opportunity);
    if (payload?.opportunityTab) setActiveOpportunityTab(payload.opportunityTab);
    if (payload?.test) {
      setSelectedTest(payload.test);
      setQuizIndex(0);
      setQuizAnswers({});
    }

    const prevStack = historyStackRef.current;
    const prevScreen = currentScreenRef.current;
    if (targetScreen === prevScreen) return;

    // Never keep SplashScreen in back history once navigating to Login/Dashboard
    let nextStack;
    if (prevScreen === 'splash') {
      nextStack = [targetScreen];
      if (typeof window !== 'undefined' && window.history?.replaceState) {
        window.history.replaceState({ screen: targetScreen }, '', window.location.href);
      }
    } else {
      nextStack = [...prevStack, targetScreen];
      if (typeof window !== 'undefined' && window.history?.pushState) {
        window.history.pushState({ screen: targetScreen }, '', window.location.href);
      }
    }

    historyStackRef.current = nextStack;
    currentScreenRef.current = targetScreen;
    setHistoryStack(nextStack);
    setCurrentScreen(targetScreen);
  }, []);

  const stepBackInternal = useCallback((fromBrowserPop = false) => {
    const prevStack = historyStackRef.current;
    const rootScreens = ['dashboard', 'login', 'splash'];

    if (prevStack.length > 1) {
      const nextStack = prevStack.slice(0, -1);
      const previous = nextStack[nextStack.length - 1];
      historyStackRef.current = nextStack;
      currentScreenRef.current = previous;
      setHistoryStack(nextStack);
      setCurrentScreen(previous);
      if (!fromBrowserPop && typeof window !== 'undefined' && window.history?.length > 1) {
        ignoreNextPopRef.current = true;
        window.history.back();
        setTimeout(() => {
          ignoreNextPopRef.current = false;
        }, 120);
      }
      return true;
    }

    const curr = currentScreenRef.current;
    if (!rootScreens.includes(curr)) {
      const fallback = isAuthenticatedRef.current ? 'dashboard' : 'login';
      historyStackRef.current = [fallback];
      currentScreenRef.current = fallback;
      setHistoryStack([fallback]);
      setCurrentScreen(fallback);
      if (typeof window !== 'undefined' && window.history?.replaceState) {
        window.history.replaceState({ screen: fallback }, '', window.location.href);
      }
      return true;
    }

    return false;
  }, []);

  const goBack = useCallback(() => {
    stepBackInternal(false);
  }, [stepBackInternal]);

  // Support Android gesture navigation (MainActivity -> __cgHandleGestureBack) and browser popstate
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    if (window.history?.replaceState) {
      window.history.replaceState({ screen: currentScreenRef.current }, '', window.location.href);
    }

    window.__cgHandleGestureBack = () => stepBackInternal(false);

    const onPopState = () => {
      if (ignoreNextPopRef.current) {
        ignoreNextPopRef.current = false;
        return;
      }
      const handled = stepBackInternal(true);
      if (!handled && isAuthenticatedRef.current) {
        currentScreenRef.current = 'dashboard';
        historyStackRef.current = ['dashboard'];
        setCurrentScreen('dashboard');
        setHistoryStack(['dashboard']);
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      delete window.__cgHandleGestureBack;
    };
  }, [stepBackInternal]);

  // Auth Operations
  const completeAuth = (userData, token) => {
    if (token) localStorage.setItem('cg_token', token);
    localStorage.setItem('cg_auth', 'true');
    if (userData) {
      localStorage.setItem('cg_user', JSON.stringify(userData));
      setUser(userData);
    }
    isAuthenticatedRef.current = true;
    setIsAuthenticated(true);
    historyStackRef.current = ['dashboard'];
    currentScreenRef.current = 'dashboard';
    setHistoryStack(['dashboard']);
    setCurrentScreen('dashboard');
    if (typeof window !== 'undefined' && window.history?.replaceState) {
      window.history.replaceState({ screen: 'dashboard' }, '', window.location.href);
    }
  };

  const logout = () => {
    localStorage.removeItem('cg_token');
    localStorage.removeItem('cg_auth');
    localStorage.removeItem('cg_user');
    localStorage.removeItem('cg_mobile_auth_mode');
    supabase.auth.signOut().catch(() => null);
    setUser(INITIAL_USER);
    isAuthenticatedRef.current = false;
    setIsAuthenticated(false);
    historyStackRef.current = ['login'];
    currentScreenRef.current = 'login';
    setHistoryStack(['login']);
    setCurrentScreen('login');
    if (typeof window !== 'undefined' && window.history?.replaceState) {
      window.history.replaceState({ screen: 'login' }, '', window.location.href);
    }
  };

  // Bookmark Toggles
  const toggleSaveCareer = (careerId) => {
    setSavedCareers((prev) =>
      prev.includes(careerId) ? prev.filter((id) => id !== careerId) : [...prev, careerId]
    );
    api.toggleBookmarkCareer(careerId);
  };

  const toggleSaveOpportunity = (oppId) => {
    setSavedOpportunities((prev) =>
      prev.includes(oppId) ? prev.filter((id) => id !== oppId) : [...prev, oppId]
    );
    api.toggleBookmarkOpportunity(oppId);
  };

  // Current career roadmap steps
  const activeCareerId = selectedCareer?.overview?.roadmapId || selectedCareer?.id || 'ai-ml-engineer';
  const roadmapSteps =
    roadmapsMap[activeCareerId] || ROADMAPS[activeCareerId]?.steps || ROADMAPS['ai-ml-engineer'].steps;

  const toggleStepDone = (stepId) => {
    setRoadmapsMap((prev) => {
      const currentList = prev[activeCareerId] || ROADMAPS[activeCareerId]?.steps || ROADMAPS['ai-ml-engineer'].steps;
      const updated = currentList.map((step) => {
        if (step.id === stepId) {
          const nextStatus = step.status === 'done' ? 'pending' : 'done';
          return { ...step, status: nextStatus };
        }
        return step;
      });
      return { ...prev, [activeCareerId]: updated };
    });
  };

  // Quiz Answer Selection & Real AI Recommendation Scoring
  const selectQuizAnswer = (questionId, optionIndex) => {
    setQuizAnswers((prev) => ({
      ...prev,
      [questionId]: optionIndex
    }));
  };

  const submitQuiz = async () => {
    const questions = selectedTest?.questions || [];
    const computedTraits = {};

    questions.forEach((q) => {
      const selectedIdx = quizAnswers[q.id];
      if (selectedIdx !== undefined && q.options?.[selectedIdx]?.traits) {
        Object.entries(q.options[selectedIdx].traits).forEach(([careerKey, pts]) => {
          computedTraits[careerKey] = (computedTraits[careerKey] || 0) + pts;
        });
      }
    });

    setTraitTotals(computedTraits);
    const ranked = scoreCareersForUser(careers, user, computedTraits).slice(0, 3);
    const formattedResults = ranked.map((c) => ({
      careerTitle: c.title,
      matchPercent: c.matchPercent,
      careerId: c.id,
      summary: c.matchReason
    }));

    setQuizResult(formattedResults);

    // Sync with backend aptitude evaluation if online
    api.evaluateAptitude(quizAnswers, computedTraits).then((res) => {
      if (res?.results?.length) {
        setQuizResult(res.results);
      }
    });

    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 }
      });
    } catch {
      // safe fallback
    }

    navigate('test-result');
  };

  // Dynamically computed personalized AI career recommendations
  const recommendedCareers = useMemo(
    () => scoreCareersForUser(careers, user, traitTotals),
    [careers, user, traitTotals]
  );

  // Notification Operations
  const markNotificationRead = (notifId) => {
    setNotifications((prev) => prev.map((n) => (n.id === notifId ? { ...n, read: true } : n)));
    api.markNotificationRead(notifId);
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    api.markAllNotificationsRead();
  };

  const unreadNotificationCount = notifications.filter((n) => !n.read).length;

  // Roadmap Calculated Progress
  const completedStepsCount = roadmapSteps.filter((s) => s.status === 'done').length;
  const roadmapProgressPercent = roadmapSteps.length
    ? Math.round((completedStepsCount / roadmapSteps.length) * 100)
    : 0;

  return (
    <AppContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme: () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light')),
        viewMode,
        setViewMode,
        toggleViewMode: () => setViewMode((prev) => (prev === 'phone' ? 'fluid' : 'phone')),
        user,
        setUser,
        isAuthenticated,
        pendingAuth,
        setPendingAuth,
        completeAuth,
        logout,
        currentScreen,
        setCurrentScreen,
        navigate,
        goBack,
        careers,
        courses,
        scholarships,
        jobs,
        internships,
        recommendedCareers,
        selectedCareer,
        setSelectedCareer,
        activeOpportunityTab,
        setActiveOpportunityTab,
        selectedOpportunity,
        setSelectedOpportunity,
        selectedTest,
        setSelectedTest,
        roadmapSteps,
        toggleStepDone,
        completedStepsCount,
        roadmapProgressPercent,
        savedCareers,
        toggleSaveCareer,
        savedOpportunities,
        toggleSaveOpportunity,
        notifications,
        markNotificationRead,
        markAllNotificationsRead,
        unreadNotificationCount,
        quizIndex,
        setQuizIndex,
        quizAnswers,
        selectQuizAnswer,
        submitQuiz,
        quizResult,
        searchQuery,
        setSearchQuery
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
};
