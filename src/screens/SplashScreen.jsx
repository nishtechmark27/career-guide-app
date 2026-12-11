import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { IconCareers } from '../components/icons';
import { api } from '../services/api';

export const SplashScreen = () => {
  const { navigate, isAuthenticated, completeAuth } = useApp();
  const [demoLoading, setDemoLoading] = useState(false);

  // Auto transition after 2.5s or click button
  useEffect(() => {
    if (demoLoading) return undefined;
    const timer = setTimeout(() => {
      if (isAuthenticated) {
        navigate('dashboard');
      } else {
        navigate('login');
      }
    }, 2500);
    return () => clearTimeout(timer);
  }, [isAuthenticated, navigate, demoLoading]);

  const handleDemoStudent = async () => {
    if (demoLoading) return;
    setDemoLoading(true);
    try {
      const res = await api.demoLogin('student');
      completeAuth(res.user, res.token);
    } catch {
      navigate('login');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="splash-container">
      <div className="splash-logo-circle">
        <IconCareers size={52} color="#FFFFFF" />
      </div>

      <h1 style={{
        fontFamily: "'Inter', sans-serif",
        fontWeight: 700,
        fontSize: '28px',
        lineHeight: '34px',
        color: '#EEF1F7',
        marginTop: '12px'
      }}>
        Career Guide
      </h1>

      <p style={{
        fontFamily: "'Inter', sans-serif",
        fontWeight: 400,
        fontSize: '14px',
        lineHeight: '17px',
        color: '#EEF1F7',
        opacity: 0.9,
        marginBottom: '24px'
      }}>
        Find your path
      </p>

      <button
        id="splash-get-started"
        onClick={() => navigate(isAuthenticated ? 'dashboard' : 'login')}
        className="btn-primary"
        style={{
          background: '#FFFFFF',
          color: '#3A4DE0',
          maxWidth: '240px',
          boxShadow: '0 8px 24px rgba(0,0,0,0.18)'
        }}
      >
        <span>Get Started</span>
      </button>

      {!isAuthenticated && (
        <button
          id="splash-demo-login"
          type="button"
          disabled={demoLoading}
          onClick={handleDemoStudent}
          style={{
            marginTop: '12px',
            background: 'rgba(255,255,255,0.16)',
            color: '#FFFFFF',
            border: '1px solid rgba(255,255,255,0.45)',
            borderRadius: '999px',
            padding: '10px 20px',
            fontSize: '13px',
            fontWeight: 600,
            cursor: demoLoading ? 'not-allowed' : 'pointer'
          }}
        >
          {demoLoading ? 'Entering Demo...' : 'Demo Student Login'}
        </button>
      )}
    </div>
  );
};
