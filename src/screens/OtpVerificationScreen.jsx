import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';

export const OtpVerificationScreen = ({
  email: propEmail,
  purpose: propPurpose,
  onSuccess,
  onBackOrChangeEmail
} = {}) => {
  const { pendingAuth, setPendingAuth, completeAuth, setUser, setIsAuthenticated, navigate } = useApp();
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(30);
  const [demoLoading, setDemoLoading] = useState(false);
  const inputRefs = useRef([]);

  const handleDemoStudentLogin = async () => {
    setError('');
    setSuccessMsg('');
    setDemoLoading(true);
    try {
      const res = await api.demoLogin('student');
      if (setPendingAuth) setPendingAuth(null);
      if (onSuccess) {
        onSuccess(res.user, res.token);
      } else if (completeAuth) {
        completeAuth(res.user, res.token);
      } else {
        if (res.user) setUser(res.user);
        setIsAuthenticated(true);
        navigate('dashboard');
      }
    } catch (err) {
      setError(err.message || 'Unable to start demo student session.');
    } finally {
      setDemoLoading(false);
    }
  };

  const email = (propEmail || pendingAuth?.email || '').trim().toLowerCase();
  const purpose = propPurpose || pendingAuth?.purpose || 'login'; // 'login' or 'registration'

  // Focus the first input on mount
  useEffect(() => {
    if (inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, []);

  // Cooldown countdown timer
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  // Handle single digit input, mobile OTP autofill, and auto-advance
  const handleDigitChange = (index, value) => {
    const cleaned = value.replace(/\D/g, '');

    // Support browser/mobile SMS/email OTP autofill of multiple digits
    if (cleaned.length > 1) {
      const split = cleaned.slice(0, 6).split('');
      const newDigits = ['', '', '', '', '', ''];
      split.forEach((c, i) => {
        newDigits[i] = c;
      });
      setDigits(newDigits);
      inputRefs.current[Math.min(split.length - 1, 5)]?.focus();
      setError('');
      return;
    }

    const newDigits = [...digits];
    newDigits[index] = cleaned;
    setDigits(newDigits);
    setError('');

    // Auto-focus next input
    if (cleaned && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  // Handle Backspace and arrow navigation
  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  // Handle Paste of full 6-digit code
  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').trim();
    if (/^\d{6}$/.test(pasted)) {
      const split = pasted.split('');
      setDigits(split);
      inputRefs.current[5]?.focus();
      setError('');
    }
  };

  // Verify OTP submission
  const handleVerify = async (e) => {
    e?.preventDefault();
    const otp = digits.join('');
    if (otp.length !== 6) {
      setError('Please enter all 6 digits of your verification code.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      let result;
      if (purpose === 'registration') {
        result = await api.verifyRegisterOtp(email, otp);
      } else {
        result = await api.verifyLoginOtp(email, otp);
      }

      setSuccessMsg(purpose === 'registration' 
        ? 'Account successfully activated! Welcome aboard.' 
        : 'OTP verified! Signing you in...');

      // Store authenticated session
      if (setPendingAuth) setPendingAuth(null);

      // Short delay to show success state before dashboard navigation
      setTimeout(() => {
        if (onSuccess) {
          onSuccess(result.user, result.token);
        } else if (completeAuth) {
          completeAuth(result.user, result.token);
        } else {
          if (result.user) setUser(result.user);
          setIsAuthenticated(true);
          navigate('dashboard');
        }
      }, 700);
    } catch (err) {
      setError(err.message || 'Invalid or expired OTP. Please check the code.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Resend OTP handler with cooldown
  const handleResend = async () => {
    if (cooldown > 0 || isSubmitting) return;

    setError('');
    setSuccessMsg('');
    setIsSubmitting(true);

    try {
      const res = await api.resendOtp(email, purpose);
      setSuccessMsg('A fresh 6-digit code has been sent to your email.');
      setCooldown(res.cooldownSeconds || 30);
      setDigits(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } catch (err) {
      setError(err.message || 'Failed to resend code. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="figma-content auth-content" style={{ padding: '24px 20px' }}>
      {/* Back / Change Email Action */}
      <button
        type="button"
        onClick={() => {
          if (onBackOrChangeEmail) {
            onBackOrChangeEmail();
          } else {
            navigate(purpose === 'registration' ? 'register' : 'login');
          }
        }}
        style={{
          alignSelf: 'flex-start',
          background: 'none',
          border: 'none',
          color: 'var(--primary)',
          fontSize: '13px',
          fontWeight: 600,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          marginBottom: '12px'
        }}
      >
        ← {purpose === 'registration' ? 'Change registration details' : 'Back to login'}
      </button>

      {/* Header */}
      <div style={{ textAlign: 'center', width: '100%', marginBottom: '20px' }}>
        <div style={{
          width: '54px',
          height: '54px',
          margin: '0 auto 12px',
          borderRadius: '50%',
          background: '#EEF2FF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '24px'
        }}>
          🛡️
        </div>
        <h1 className="title-large" style={{ fontSize: '22px', marginBottom: '6px' }}>
          {purpose === 'registration' ? 'Verify your email' : 'Two-Factor Verification'}
        </h1>
        <p className="subtitle-text" style={{ fontSize: '13px', lineHeight: 1.5 }}>
          Enter the 6-digit code sent to<br />
          <strong style={{ color: '#1E293B' }}>{email}</strong>
        </p>
      </div>

      {/* Alerts */}
      {error && (
        <div style={{
          width: '100%',
          padding: '10px 14px',
          background: '#FFEAEA',
          color: '#D32F2F',
          borderRadius: '10px',
          fontSize: '13px',
          lineHeight: 1.4,
          marginBottom: '16px',
          border: '1px solid #FFCDD2'
        }}>
          ⚠️ {error}
        </div>
      )}

      {successMsg && (
        <div style={{
          width: '100%',
          padding: '10px 14px',
          background: '#E8F5E9',
          color: '#2E7D32',
          borderRadius: '10px',
          fontSize: '13px',
          lineHeight: 1.4,
          marginBottom: '16px',
          border: '1px solid #C8E6C9'
        }}>
          ✅ {successMsg}
        </div>
      )}

      {/* 6-Digit OTP Input Boxes */}
      <form onSubmit={handleVerify} style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div
          onPaste={handlePaste}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: '8px',
            width: '100%'
          }}
        >
          {digits.map((digit, idx) => (
            <input
              key={idx}
              ref={(el) => (inputRefs.current[idx] = el)}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleDigitChange(idx, e.target.value)}
              onKeyDown={(e) => handleKeyDown(idx, e)}
              style={{
                width: '44px',
                height: '52px',
                fontSize: '22px',
                fontWeight: '700',
                textAlign: 'center',
                borderRadius: '10px',
                border: digit ? '2px solid var(--primary)' : '1.5px solid var(--border-color)',
                background: digit ? 'var(--primary-subtle)' : 'var(--bg-surface)',
                color: 'var(--text-dark)',
                outline: 'none',
                transition: 'all 0.15s ease'
              }}
            />
          ))}
        </div>

        <div style={{ textAlign: 'center', fontSize: '12px', color: '#64748B' }}>
          ⏱️ Code expires in <strong>5 minutes</strong>
        </div>

        {/* Verify Button */}
        <button
          type="submit"
          className="btn-primary"
          disabled={isSubmitting || digits.join('').length !== 6}
          style={{
            width: '100%',
            height: '46px',
            opacity: digits.join('').length === 6 ? 1 : 0.65,
            cursor: digits.join('').length === 6 ? 'pointer' : 'not-allowed'
          }}
        >
          <span>{isSubmitting ? 'Verifying Code...' : 'Verify & Continue'}</span>
        </button>

        {/* Resend Cooldown Section */}
        <div style={{ textAlign: 'center', marginTop: '6px' }}>
          {cooldown > 0 ? (
            <span style={{ fontSize: '13px', color: '#64748B' }}>
              Resend code in <strong>{cooldown}s</strong>
            </span>
          ) : (
            <button
              type="button"
              onClick={handleResend}
              disabled={isSubmitting}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--primary)',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                textDecoration: 'underline'
              }}
            >
              Didn't receive the code? Resend OTP
            </button>
          )}
        </div>

        <button
          id="otp-demo-student-login"
          type="button"
          onClick={handleDemoStudentLogin}
          disabled={isSubmitting || demoLoading}
          className="form-link-center"
          style={{
            marginTop: '4px',
            padding: '10px 12px',
            borderRadius: '10px',
            border: '1px solid #C7D2FE',
            background: '#F5F7FF',
            color: '#4338CA',
            fontWeight: 600,
            fontSize: '12.5px'
          }}
        >
          {demoLoading ? 'Signing in...' : 'Demo Student Login (student@email.com)'}
        </button>
      </form>
    </div>
  );
};
