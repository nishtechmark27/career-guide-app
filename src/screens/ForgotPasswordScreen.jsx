import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { supabase } from '../utils/supabase';
import { api } from '../services/api';

export const ForgotPasswordScreen = () => {
  const { navigate, completeAuth } = useApp();
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState('');

  const handleDemoStudentLogin = async () => {
    setError('');
    setDemoLoading(true);
    try {
      const res = await api.demoLogin('student');
      completeAuth(res.user, res.token);
    } catch (err) {
      setError(err?.message || 'Unable to start demo student session.');
    } finally {
      setDemoLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail) return;
    setLoading(true);
    setError('');
    try {
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined
      });
      if (resetErr) {
        setError(resetErr.message || 'Unable to send password reset email.');
      } else {
        setSubmitted(true);
      }
    } catch (err) {
      setError(err?.message || 'Unable to send password reset email right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="figma-content auth-content">
      <h1 className="title-large">Reset password</h1>
      <p className="subtitle-text">We’ll email you a link to reset it.</p>

      {error && (
        <div style={{
          width: '100%',
          padding: '10px 12px',
          background: '#fef2f2',
          color: '#dc2626',
          border: '1px solid #fecaca',
          borderRadius: '10px',
          fontSize: '12.5px',
          fontWeight: 500
        }}>
          {error}
        </div>
      )}

      {submitted ? (
        <div style={{
          width: '100%',
          padding: '16px',
          background: 'var(--primary-subtle)',
          borderRadius: '12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          marginTop: '12px'
        }}>
          <p style={{ fontSize: '14px', color: 'var(--primary)', fontWeight: 600 }}>
            ✓ Password reset link sent!
          </p>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            We sent instructions to <strong>{email}</strong>. Check your inbox and follow the link to create a new password.
          </p>
          <button
            type="button"
            onClick={() => navigate('login')}
            className="btn-primary"
            style={{ height: '38px', fontSize: '13px' }}
          >
            Back to log in
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Field/Email */}
          <div className="form-field-group">
            <label className="field-label" htmlFor="reset-email">Email</label>
            <input
              id="reset-email"
              type="email"
              className="form-input-box"
              placeholder="Enter email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          {/* Button/Primary */}
          <button id="reset-submit" type="submit" className="btn-primary" disabled={loading} style={{ marginTop: '8px' }}>
            <span>{loading ? 'Sending...' : 'Reset password'}</span>
          </button>

          {/* Back to log in */}
          <button
            id="goto-login-from-reset"
            type="button"
            onClick={() => navigate('login')}
            className="form-link-center"
          >
            Back to log in
          </button>

          <button
            id="reset-demo-student-login"
            type="button"
            disabled={loading || demoLoading}
            onClick={handleDemoStudentLogin}
            className="form-link-center"
            style={{
              padding: '10px 12px',
              borderRadius: '10px',
              border: '1px solid #C7D2FE',
              background: '#F5F7FF',
              color: '#4338CA',
              fontWeight: 600,
              fontSize: '13px'
            }}
          >
            {demoLoading ? 'Signing in...' : 'Demo Student Login (student@email.com)'}
          </button>
        </form>
      )}
    </div>
  );
};
