import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { OtpVerificationScreen } from './OtpVerificationScreen';

export const LoginScreen = () => {
  const { completeAuth, navigate } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showOtp, setShowOtp] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Please fill in both email and password.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Step 1: Validate credentials and request OTP
      const res = await api.requestLoginOtp(email.trim(), password);
      if (res.success) {
        setShowOtp(true);
      } else {
        setError(res.error || 'Failed to request login OTP.');
      }
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoStudentLogin = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await api.demoLogin('student');
      if (res.success && res.user) {
        completeAuth(res.user, res.token);
      } else {
        setError(res.error || 'Demo login failed.');
      }
    } catch (err) {
      setError(err.message || 'Unable to start demo session.');
    } finally {
      setLoading(false);
    }
  };

  // If OTP request succeeded, render the mandatory OTP verification screen
  if (showOtp) {
    return (
      <OtpVerificationScreen
        email={email.trim()}
        purpose="login"
        onSuccess={(user, token) => {
          completeAuth(user, token);
        }}
        onBackOrChangeEmail={() => {
          setShowOtp(false);
          setError('');
        }}
      />
    );
  }

  return (
    <div className="figma-content auth-content" style={{ maxWidth: '420px', margin: '0 auto' }}>
      <h1 className="title-large">Welcome back</h1>
      <p className="subtitle-text">Log in with your credentials. A secure 6-digit OTP will be sent to your email.</p>

      {error && (
        <div style={{
          width: '100%',
          padding: '10px 14px',
          background: '#FEE2E2',
          borderLeft: '4px solid #EF4444',
          color: '#B91C1C',
          borderRadius: '8px',
          fontSize: '13px',
          lineHeight: 1.4,
          marginBottom: '14px'
        }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {/* Field/Email */}
        <div className="form-field-group">
          <label className="field-label" htmlFor="login-email">Email</label>
          <input
            id="login-email"
            type="email"
            className="form-input-box"
            placeholder="Enter registered email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        {/* Field/Password */}
        <div className="form-field-group">
          <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
            <label className="field-label" htmlFor="login-password">Password</label>
            <button
              type="button"
              onClick={() => navigate('forgot-password')}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--primary)',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Forgot?
            </button>
          </div>
          <input
            id="login-password"
            type="password"
            className="form-input-box"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        {/* Security Notice */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          fontSize: '12px',
          color: 'var(--text-muted)',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-color)',
          padding: '8px 12px',
          borderRadius: '8px'
        }}>
          <span>🔒 Two-Factor OTP verification is required for every login attempt.</span>
        </div>

        {/* Button/Primary */}
        <button
          id="login-submit"
          type="submit"
          className="btn-primary"
          disabled={loading}
          style={{ marginTop: '8px', height: '46px', opacity: loading ? 0.7 : 1 }}
        >
          <span>{loading ? 'Sending OTP Code...' : 'Continue with OTP →'}</span>
        </button>

        <button
          id="demo-student-login"
          type="button"
          onClick={handleDemoStudentLogin}
          disabled={loading}
          style={{
            height: '42px',
            borderRadius: '10px',
            border: '1.5px solid #bfdbfe',
            background: '#eff6ff',
            color: '#1d4ed8',
            fontWeight: 600,
            fontSize: '13.5px',
            cursor: loading ? 'not-allowed' : 'pointer'
          }}
        >
          Demo Student Login (student@email.com)
        </button>

        {/* New here? Create an account */}
        <button
          id="goto-register"
          type="button"
          onClick={() => navigate('register')}
          className="form-link-center"
        >
          New here? Create an account
        </button>
      </form>
    </div>
  );
};

export default LoginScreen;
