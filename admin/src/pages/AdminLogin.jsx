import React, { useEffect, useState } from 'react';
import {
  ShieldCheck, ArrowLeft, Lock, Mail, KeyRound, User, Phone, Briefcase, Building2, UserPlus, LogIn, CheckCircle2
} from 'lucide-react';
import { portalService } from '../services/portalService';

export const AdminLogin = ({ onBackToWebsite, onLoginSuccess, initialMode = 'login' }) => {
  const [mode, setMode] = useState(initialMode); // 'login' | 'register'
  const [step, setStep] = useState('credentials'); // 'credentials' | 'otp'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [regForm, setRegForm] = useState({
    name: '',
    designation: '',
    organization: '',
    phone: ''
  });
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    setMode(initialMode);
    setStep('credentials');
    setOtp('');
    setCooldown(0);
    setError('');
    setInfo('');
  }, [initialMode]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setStep('credentials');
    setOtp('');
    setCooldown(0);
    setError('');
    setInfo('');
  };

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const cleanEmail = email.trim();
      if (mode === 'register') {
        const res = await portalService.requestProfessionalAdminOtp({
          name: regForm.name.trim(),
          designation: regForm.designation.trim(),
          organization: regForm.organization.trim(),
          phone: regForm.phone.trim(),
          email: cleanEmail,
          password
        });
        if (res.success) {
          setStep('otp');
          setCooldown(res.cooldownSeconds || 30);
          setInfo(
            res.emailSent || import.meta.env.PROD
              ? `A 6-digit account activation OTP has been emailed to ${cleanEmail}. Expires in 5 minutes.`
              : `6-digit OTP generated for ${cleanEmail} (expires in 5 min). Check your email or local dev server console.`
          );
        }
      } else {
        const res = await portalService.requestAdminOtp(cleanEmail, password);
        if (res.success) {
          setStep('otp');
          setCooldown(res.cooldownSeconds || 30);
          setInfo(
            res.emailSent || import.meta.env.PROD
              ? `A 6-digit verification code has been emailed to ${cleanEmail}. Expires in 5 minutes.`
              : `6-digit OTP generated for ${cleanEmail} (expires in 5 min). Check your email or local dev server console.`
          );
        }
      }
    } catch (err) {
      setError(err.message || (mode === 'register' ? 'Unable to start professional admin registration.' : 'Invalid administrator credentials.'));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const cleanEmail = email.trim();
      const res =
        mode === 'register'
          ? await portalService.verifyProfessionalAdminOtp(cleanEmail, otp.trim())
          : await portalService.verifyAdminOtp(cleanEmail, otp.trim());
      onLoginSuccess(res.user);
    } catch (err) {
      setError(err.message || 'OTP verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    setError('');
    setInfo('');
    try {
      const res = await portalService.resendAdminOtp(email.trim(), mode === 'register' ? 'registration' : 'login');
      setCooldown(res?.cooldownSeconds || 30);
      setInfo('A new 6-digit verification OTP has been dispatched (previous codes invalidated).');
    } catch (err) {
      setError(err.message || 'Please wait before resending.');
    }
  };

  const handleDemoLogin = async () => {
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await portalService.demoAdminLogin();
      onLoginSuccess(res.user);
    } catch (err) {
      setError(err.message || 'Unable to start demo admin session.');
    } finally {
      setLoading(false);
    }
  };

  const isRegister = mode === 'register';

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(circle at 20% 20%, #e0f2fe 0%, transparent 45%), radial-gradient(circle at 80% 80%, #f3e8ff 0%, transparent 45%), #f8fbff',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px'
    }}>
      <div style={{ width: '100%', maxWidth: isRegister && step === 'credentials' ? '520px' : '450px' }}>
        <button
          type="button"
          onClick={onBackToWebsite}
          style={{
            background: 'none',
            border: 'none',
            color: '#2563eb',
            fontWeight: 600,
            fontSize: '14px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            cursor: 'pointer',
            marginBottom: '18px'
          }}
        >
          <ArrowLeft size={16} /> Back to Public Website
        </button>

        <div className="light-card" style={{ padding: '32px 28px' }}>
          {/* Mode Tabs: Login vs Create Professional Admin Account */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '8px',
            background: '#eff6ff',
            padding: '5px',
            borderRadius: '14px',
            border: '1px solid #dbeafe',
            marginBottom: '22px'
          }}>
            <button
              type="button"
              onClick={() => switchMode('login')}
              style={{
                padding: '10px 12px',
                borderRadius: '10px',
                border: 'none',
                fontWeight: 700,
                fontSize: '13.5px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                background: !isRegister ? '#ffffff' : 'transparent',
                color: !isRegister ? '#2563eb' : '#475569',
                boxShadow: !isRegister ? '0 2px 8px rgba(37, 99, 235, 0.12)' : 'none'
              }}
            >
              <LogIn size={15} /> Admin Login
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              style={{
                padding: '10px 12px',
                borderRadius: '10px',
                border: 'none',
                fontWeight: 700,
                fontSize: '13.5px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                background: isRegister ? '#ffffff' : 'transparent',
                color: isRegister ? '#7c3aed' : '#475569',
                boxShadow: isRegister ? '0 2px 8px rgba(124, 58, 237, 0.12)' : 'none'
              }}
            >
              <UserPlus size={15} /> Create Admin Account
            </button>
          </div>

          <div style={{
            width: '50px',
            height: '50px',
            borderRadius: '15px',
            background: isRegister
              ? 'linear-gradient(135deg, #7c3aed, #2563eb)'
              : 'linear-gradient(135deg, #2563eb, #0ea5e9)',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '14px',
            boxShadow: '0 8px 20px rgba(37, 99, 235, 0.22)'
          }}>
            {isRegister ? <UserPlus size={24} /> : <ShieldCheck size={25} />}
          </div>

          <h1 style={{ fontSize: '23px', fontWeight: 800, marginBottom: '6px' }}>
            {step === 'otp'
              ? (isRegister ? 'Verify & Activate Admin Account' : 'Verify Admin OTP')
              : (isRegister ? 'Create Professional Admin Account' : 'Administrator Portal Login')}
          </h1>
          <p style={{ fontSize: '13.5px', color: '#64748b', marginBottom: '20px', lineHeight: 1.55 }}>
            {step === 'otp'
              ? `Enter the 6-digit security code sent to ${email.trim()}.`
              : isRegister
                ? 'For authorized career counselors, placement officers, and academic portal administrators. Email OTP verification is mandatory.'
                : 'Authorized administrators only. Mandatory 6-digit email OTP verification is enforced on every login.'}
          </p>

          {error && (
            <div style={{ padding: '10px 14px', background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca', borderRadius: '10px', fontSize: '13.5px', marginBottom: '16px' }}>
              {error}
            </div>
          )}
          {info && (
            <div style={{ padding: '10px 14px', background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', borderRadius: '10px', fontSize: '13.5px', marginBottom: '16px' }}>
              {info}
            </div>
          )}

          {step === 'credentials' ? (
            <form onSubmit={handleRequestOtp} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {isRegister && (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', fontWeight: 600, marginBottom: '5px' }}>
                        <User size={13} color="#7c3aed" /> Full Name
                      </label>
                      <input
                        type="text"
                        required
                        className="input-field"
                        placeholder="Dr. Priya Nair"
                        value={regForm.name}
                        onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', fontWeight: 600, marginBottom: '5px' }}>
                        <Phone size={13} color="#7c3aed" /> Phone Number
                      </label>
                      <input
                        type="tel"
                        required
                        className="input-field"
                        placeholder="+91 9876543210"
                        value={regForm.phone}
                        onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', fontWeight: 600, marginBottom: '5px' }}>
                        <Briefcase size={13} color="#7c3aed" /> Professional Role
                      </label>
                      <input
                        type="text"
                        required
                        className="input-field"
                        placeholder="Career Counselor / TPO"
                        value={regForm.designation}
                        onChange={(e) => setRegForm({ ...regForm, designation: e.target.value })}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', fontWeight: 600, marginBottom: '5px' }}>
                        <Building2 size={13} color="#7c3aed" /> Organization / University
                      </label>
                      <input
                        type="text"
                        required
                        className="input-field"
                        placeholder="University Career Cell"
                        value={regForm.organization}
                        onChange={(e) => setRegForm({ ...regForm, organization: e.target.value })}
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                  <Mail size={14} color="#2563eb" /> {isRegister ? 'Professional Email' : 'Administrator Email'}
                </label>
                <input
                  type="email"
                  required
                  className="input-field"
                  placeholder={isRegister ? 'counselor@institution.edu' : 'admin@careerguide.com'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                  <Lock size={14} color="#2563eb" /> Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  className="input-field"
                  placeholder={isRegister ? 'Create a strong password (min 6 chars)' : 'Enter administrator password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%', padding: '13px', marginTop: '4px' }}>
                {loading
                  ? 'Sending Verification OTP...'
                  : isRegister
                    ? 'Create Professional Account & Send OTP →'
                    : 'Continue with OTP Verification →'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                  <KeyRound size={14} color="#7c3aed" /> 6-Digit Verification OTP
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  className="input-field"
                  style={{ textAlign: 'center', fontSize: '22px', fontWeight: 700, letterSpacing: '8px' }}
                  placeholder="000000"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                />
              </div>

              <button type="submit" className="btn btn-primary" disabled={loading || otp.length !== 6} style={{ width: '100%', padding: '13px' }}>
                {loading
                  ? 'Verifying...'
                  : isRegister
                    ? 'Verify OTP & Activate Admin Account'
                    : 'Verify & Open Dashboard'}
              </button>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px' }}>
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={cooldown > 0}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: cooldown > 0 ? '#94a3b8' : '#2563eb',
                    fontWeight: 600,
                    cursor: cooldown > 0 ? 'not-allowed' : 'pointer'
                  }}
                >
                  {cooldown > 0 ? `Resend OTP (${cooldown}s)` : 'Resend OTP'}
                </button>
                <span style={{ fontSize: '12px', color: '#64748b' }}>Valid 5 min • Max 5 tries</span>
                <button type="button" onClick={() => { setStep('credentials'); setOtp(''); setError(''); }} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}>
                  {isRegister ? 'Edit Details' : 'Change Email'}
                </button>
              </div>
            </form>
          )}

          {/* Quick Demo Access available across Login, Create Account & OTP steps */}
          <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }} />
              <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#94a3b8' }}>OR QUICK DEMO</span>
              <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }} />
            </div>

            <button
              type="button"
              className="btn btn-outline"
              disabled={loading}
              onClick={handleDemoLogin}
              style={{ width: '100%', padding: '11px', fontSize: '13.5px' }}
            >
              Demo Admin Login (admin@careerguide.com)
            </button>
          </div>
        </div>

        {/* Concise Admin Capabilities & Access Guide */}
        <div className="light-card" style={{ marginTop: '16px', padding: '20px 24px', background: '#ffffff' }}>
          <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#0f172a', marginBottom: '8px' }}>
            What Administrators Can Access &amp; Work On
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 14px', fontSize: '12.5px', color: '#475569' }}>
            {[
              'Publish / unpublish Jobs & Internships',
              'Curate Scholarships, Courses & Careers',
              'Edit Public Website CMS content live',
              'Manage Student accounts & applications',
              'Push Notifications & Android APK updates',
              'Audit security logs & portal settings'
            ].map((item) => (
              <div key={item} style={{ display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
                <CheckCircle2 size={14} color="#2563eb" style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
