import React, { useState } from 'react';
import { ShieldCheck, ArrowLeft, Lock, Mail, KeyRound } from 'lucide-react';
import { portalService } from '../services/portalService';

export const AdminLogin = ({ onBackToWebsite, onLoginSuccess }) => {
  const [step, setStep] = useState('credentials'); // 'credentials' | 'otp'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await portalService.requestAdminOtp(email.trim(), password);
      if (res.success) {
        setStep('otp');
        setInfo(`A 6-digit verification code has been dispatched to ${email.trim()}.`);
      }
    } catch (err) {
      setError(err.message || 'Invalid administrator credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await portalService.verifyAdminOtp(email.trim(), otp.trim());
      onLoginSuccess(res.user);
    } catch (err) {
      setError(err.message || 'OTP verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setInfo('');
    try {
      await portalService.resendAdminOtp(email.trim());
      setInfo('A new 6-digit verification OTP has been dispatched.');
    } catch (err) {
      setError(err.message || 'Please wait before resending.');
    }
  };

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
      <div style={{ width: '100%', maxWidth: '440px' }}>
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

        <div className="light-card" style={{ padding: '34px 30px' }}>
          <div style={{
            width: '52px',
            height: '52px',
            borderRadius: '16px',
            background: 'linear-gradient(135deg, #2563eb, #7c3aed)',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '16px',
            boxShadow: '0 8px 20px rgba(37, 99, 235, 0.25)'
          }}>
            <ShieldCheck size={26} />
          </div>

          <h1 style={{ fontSize: '24px', fontWeight: 800, marginBottom: '6px' }}>
            {step === 'credentials' ? 'Administrator Portal Login' : 'Verify Admin OTP'}
          </h1>
          <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '22px' }}>
            {step === 'credentials'
              ? 'Authorized administrators only. Mandatory OTP verification is enforced.'
              : 'Enter the 6-digit security code sent to your administrator email.'}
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
            <form onSubmit={handleRequestOtp} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                  <Mail size={14} color="#2563eb" /> Administrator Email
                </label>
                <input
                  type="email"
                  required
                  className="input-field"
                  placeholder="admin@careerguide.com"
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
                  className="input-field"
                  placeholder="Enter administrator password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%', padding: '13px' }}>
                {loading ? 'Verifying Credentials...' : 'Continue with OTP Verification →'}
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
                {loading ? 'Verifying...' : 'Verify & Open Dashboard'}
              </button>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                <button type="button" onClick={handleResend} style={{ background: 'none', border: 'none', color: '#2563eb', fontWeight: 600, cursor: 'pointer' }}>
                  Resend OTP
                </button>
                <button type="button" onClick={() => { setStep('credentials'); setError(''); }} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}>
                  Change Email
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
