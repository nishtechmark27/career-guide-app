import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { OtpVerificationScreen } from './OtpVerificationScreen';

export const RegisterScreen = () => {
  const { completeAuth, navigate } = useApp();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showOtp, setShowOtp] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !phone.trim() || !password.trim()) {
      setError('Please fill in all fields (name, email, phone, and password).');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Step 1: Request registration OTP. Account is NOT created yet.
      const res = await api.requestRegisterOtp({
        name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password
      });

      if (res.success) {
        setShowOtp(true);
      } else {
        setError(res.error || 'Failed to send verification OTP.');
      }
    } catch (err) {
      setError(err.message || 'Registration failed. Please check your details.');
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

  // If OTP has been dispatched, display mandatory OTP Verification
  if (showOtp) {
    return (
      <OtpVerificationScreen
        email={email.trim()}
        purpose="registration"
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
      <h1 className="title-large">Create account</h1>
      <p className="subtitle-text">Fill in your details. A 6-digit OTP will be sent to activate your account.</p>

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
        {/* Field/Full name */}
        <div className="form-field-group">
          <label className="field-label" htmlFor="register-name">Full name</label>
          <input
            id="register-name"
            type="text"
            className="form-input-box"
            placeholder="e.g. Rahul Sharma"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
        </div>

        {/* Field/Email */}
        <div className="form-field-group">
          <label className="field-label" htmlFor="register-email">Email Address</label>
          <input
            id="register-email"
            type="email"
            className="form-input-box"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        {/* Field/Phone Number */}
        <div className="form-field-group">
          <label className="field-label" htmlFor="register-phone">Phone Number</label>
          <input
            id="register-phone"
            type="tel"
            className="form-input-box"
            placeholder="+91 98765 43210"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
        </div>

        {/* Field/Password */}
        <div className="form-field-group">
          <label className="field-label" htmlFor="register-password">Password</label>
          <input
            id="register-password"
            type="password"
            className="form-input-box"
            placeholder="At least 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        {/* Notice */}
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
          <span>✉️ A 6-digit verification code will be sent to your email to activate your account.</span>
        </div>

        {/* Button/Primary */}
        <button
          id="register-submit"
          type="submit"
          className="btn-primary"
          disabled={loading}
          style={{ marginTop: '8px', height: '46px', opacity: loading ? 0.7 : 1 }}
        >
          <span>{loading ? 'Sending Verification OTP...' : 'Send OTP & Create Account →'}</span>
        </button>

        <button
          id="register-demo-student-login"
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

        {/* Already registered? Log in */}
        <button
          id="goto-login"
          type="button"
          onClick={() => navigate('login')}
          className="form-link-center"
        >
          Already registered? Log in
        </button>
      </form>
    </div>
  );
};

export default RegisterScreen;
