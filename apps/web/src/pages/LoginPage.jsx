import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Layers,
  Eye,
  EyeOff,
  LogIn,
  UserPlus,
  KeyRound,
  CheckCircle2,
  ShieldCheck,
  TrendingUp,
  FileSpreadsheet
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export function LoginPage() {
  const { login, register, googleLogin, getGoogleConfig, forgotPassword, resetPassword } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot' | 'reset'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [orgName, setOrgName] = useState('');
  const [businessType, setBusinessType] = useState('Grocery / Kirana');
  const [businessPhone, setBusinessPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pincode, setPincode] = useState('');
  const [gstin, setGstin] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [googleConfig, setGoogleConfig] = useState({ enabled: false, clientId: null });

  useEffect(() => {
    let mounted = true;
    getGoogleConfig().then((cfg) => {
      if (mounted) setGoogleConfig(cfg);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
        navigate('/');
      } else if (mode === 'register') {
        await register({
          email,
          password,
          firstName,
          lastName,
          orgName,
          businessPhone,
          gstin,
          businessAddress: {
            address,
            city,
            state,
            pincode,
            business_type: businessType
          }
        });
        navigate('/');
      } else if (mode === 'forgot') {
        const res = await forgotPassword(email);
        setInfo(res?.message || 'If an account exists with this email address, password reset instructions have been sent.');
      } else if (mode === 'reset') {
        const res = await resetPassword(resetToken, newPassword);
        setInfo(res?.message || 'Password reset successful. You can now sign in.');
        setMode('login');
      }
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setInfo('');
    if (!googleConfig?.enabled || !googleConfig?.clientId) {
      setError('Google Sign-In requires GOOGLE_CLIENT_ID in .env (see docs/setup/google-oauth.md).');
      return;
    }

    if (!window.google?.accounts?.id) {
      await new Promise((resolve, reject) => {
        const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
        if (existing) return resolve();
        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        script.onload = resolve;
        script.onerror = () => reject(new Error('Failed to load Google Identity Services'));
        document.head.appendChild(script);
      }).catch((err) => {
        setError(err.message);
      });
    }

    if (!window.google?.accounts?.id) return;

    window.google.accounts.id.initialize({
      client_id: googleConfig.clientId,
      callback: async (response) => {
        if (!response?.credential) {
          setError('Google Sign-In did not return an identity token');
          return;
        }
        setLoading(true);
        try {
          await googleLogin(response.credential);
          navigate('/');
        } catch (err) {
          setError(err.message || 'Google Sign-In failed');
        } finally {
          setLoading(false);
        }
      }
    });
    window.google.accounts.id.prompt();
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#111827] flex flex-col lg:flex-row">
      {/* Left Editorial Brand Showcase */}
      <div className="hidden lg:flex lg:w-[46%] bg-[#0D5C46] text-white p-12 flex-col justify-between relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center">
              <Layers className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-heading font-bold text-xl tracking-tight">Vyapaar NextGEN</div>
              <div className="text-xs text-emerald-100/80">Sovereign Financial Operations</div>
            </div>
          </div>

          <div className="mt-16 max-w-md space-y-5">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[11px] font-semibold tracking-wider uppercase text-emerald-100">
              Built for Indian B2B Enterprises
            </span>
            <h2 className="font-heading text-4xl font-extrabold leading-[1.15] tracking-tight">
              Precision receivables, billing &amp; cash recovery in one ledger.
            </h2>
            <p className="text-sm text-emerald-100/85 leading-relaxed">
              Manage GST tax invoices, transactional payment allocations, bank reconciliation, and explainable Cash Recovery Copilot workflows with strict multi-tenant isolation.
            </p>
          </div>
        </div>

        <div className="relative z-10 grid grid-cols-1 gap-3 max-w-md pt-8 border-t border-white/15">
          <div className="flex items-center gap-3 text-xs text-emerald-50">
            <ShieldCheck className="w-4 h-4 text-emerald-200 shrink-0" />
            <span>Organization-scoped RBAC &amp; immutable audit trail</span>
          </div>
          <div className="flex items-center gap-3 text-xs text-emerald-50">
            <FileSpreadsheet className="w-4 h-4 text-emerald-200 shrink-0" />
            <span>Fixed-point INR arithmetic &amp; real-time MySQL persistence</span>
          </div>
          <div className="flex items-center gap-3 text-xs text-emerald-50">
            <TrendingUp className="w-4 h-4 text-emerald-200 shrink-0" />
            <span>Deterministic Cash Recovery Copilot &amp; 7/30/60-day forecasting</span>
          </div>
        </div>
      </div>

      {/* Right Authentication Panel */}
      <div className="flex-1 flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          {/* Mobile Brand Header */}
          <div className="flex lg:hidden items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-[#0D5C46] text-white flex items-center justify-center shadow-sm">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-heading text-xl font-bold text-[#111827]">
                Vyapaar <span className="text-[#0D5C46]">NextGEN</span>
              </h1>
              <p className="text-xs text-[#6B7280]">Enterprise Financial Operations</p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5E4DF] bg-white p-6 sm:p-8 shadow-sm">
            <div className="mb-6">
              <h1 className="font-heading text-2xl font-bold text-[#111827]">
                {mode === 'login'
                  ? 'Welcome back'
                  : mode === 'register'
                    ? 'Create your workspace'
                    : mode === 'forgot'
                      ? 'Reset your password'
                      : 'Set a new password'}
              </h1>
              <p className="text-xs text-[#6B7280] mt-1">
                {mode === 'login'
                  ? 'Sign in to access your organization ledger and receivables.'
                  : mode === 'register'
                    ? 'Provision your account and business organization in seconds.'
                    : 'Recover access to your Vyapaar NextGEN account.'}
              </p>
            </div>

            {(mode === 'login' || mode === 'register') && (
              <div className="flex gap-1.5 mb-6 p-1 rounded-xl bg-[#F3F2EE] border border-[#E5E4DF]">
                <button
                  type="button"
                  onClick={() => { setMode('login'); setError(''); setInfo(''); }}
                  className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                    mode === 'login'
                      ? 'bg-white text-[#111827] shadow-xs border border-[#E5E4DF]'
                      : 'text-[#6B7280] hover:text-[#111827]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('register'); setError(''); setInfo(''); }}
                  className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                    mode === 'register'
                      ? 'bg-white text-[#111827] shadow-xs border border-[#E5E4DF]'
                      : 'text-[#6B7280] hover:text-[#111827]'
                  }`}
                >
                  Create Account
                </button>
              </div>
            )}

            {error && (
              <div role="alert" className="mb-4 rounded-xl border border-[#FECDD3] bg-[#FFF1F2] px-3.5 py-2.5 text-xs font-medium text-[#9F1239]">
                {error}
              </div>
            )}

            {info && (
              <div role="status" className="mb-4 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-3.5 py-2.5 text-xs font-medium text-[#065F46] flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{info}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#374151] mb-1.5">First Name</label>
                      <input
                        type="text"
                        required
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Kavya"
                        className="w-full rounded-xl border border-[#D1D0CA] bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder-[#9CA3AF] focus:border-[#0D5C46] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#374151] mb-1.5">Last Name</label>
                      <input
                        type="text"
                        required
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Hegde"
                        className="w-full rounded-xl border border-[#D1D0CA] bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder-[#9CA3AF] focus:border-[#0D5C46] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1.5">Shop / Business Name</label>
                    <input
                      type="text"
                      required
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      placeholder="Sri Lakshmi Provision Stores"
                      className="w-full rounded-xl border border-[#D1D0CA] bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder-[#9CA3AF] focus:border-[#0D5C46] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#374151] mb-1.5">Business Type</label>
                      <select
                        value={businessType}
                        onChange={(e) => setBusinessType(e.target.value)}
                        className="w-full rounded-xl border border-[#D1D0CA] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#0D5C46] focus:outline-none"
                      >
                        <option value="Grocery / Kirana">Grocery / Kirana</option>
                        <option value="General Store">General Store</option>
                        <option value="Wholesale & Distribution">Wholesale & Distribution</option>
                        <option value="Medical / Pharmacy">Medical / Pharmacy</option>
                        <option value="Hardware & Electrical">Hardware & Electrical</option>
                        <option value="Other Retail">Other Retail</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#374151] mb-1.5">Shop Phone</label>
                      <input
                        type="tel"
                        value={businessPhone}
                        onChange={(e) => setBusinessPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full rounded-xl border border-[#D1D0CA] bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder-[#9CA3AF] focus:border-[#0D5C46] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#374151] mb-1.5">City</label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Bengaluru"
                        className="w-full rounded-xl border border-[#D1D0CA] bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder-[#9CA3AF] focus:border-[#0D5C46] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#374151] mb-1.5">State</label>
                      <input
                        type="text"
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        placeholder="Karnataka"
                        className="w-full rounded-xl border border-[#D1D0CA] bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder-[#9CA3AF] focus:border-[#0D5C46] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#374151] mb-1.5">Pincode</label>
                      <input
                        type="text"
                        value={pincode}
                        onChange={(e) => setPincode(e.target.value)}
                        placeholder="560001"
                        className="w-full rounded-xl border border-[#D1D0CA] bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder-[#9CA3AF] focus:border-[#0D5C46] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#374151] mb-1.5">GSTIN (Optional)</label>
                      <input
                        type="text"
                        value={gstin}
                        onChange={(e) => setGstin(e.target.value)}
                        placeholder="29ABCDE1234F1Z5"
                        className="w-full rounded-xl border border-[#D1D0CA] bg-white px-3.5 py-2.5 text-sm font-mono uppercase text-[#111827] placeholder-[#9CA3AF] focus:border-[#0D5C46] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1.5">Shop Address (Optional)</label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="12 MG Road, Indiranagar"
                      className="w-full rounded-xl border border-[#D1D0CA] bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder-[#9CA3AF] focus:border-[#0D5C46] focus:outline-none"
                    />
                  </div>
                </>
              )}

              {mode !== 'reset' && (
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1.5">Work Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.in"
                    className="w-full rounded-xl border border-[#D1D0CA] bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder-[#9CA3AF] focus:border-[#0D5C46] focus:outline-none"
                  />
                </div>
              )}

              {(mode === 'login' || mode === 'register') && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-[#374151]">Password</label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => { setMode('forgot'); setError(''); setInfo(''); }}
                        className="text-xs font-medium text-[#0D5C46] hover:underline"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full rounded-xl border border-[#D1D0CA] bg-white px-3.5 py-2.5 pr-10 text-sm text-[#111827] placeholder-[#9CA3AF] focus:border-[#0D5C46] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#111827]"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              {mode === 'reset' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1.5">Reset Token</label>
                    <input
                      type="text"
                      required
                      value={resetToken}
                      onChange={(e) => setResetToken(e.target.value)}
                      placeholder="Paste reset token"
                      className="w-full rounded-xl border border-[#D1D0CA] bg-white px-3.5 py-2.5 text-sm font-mono text-[#111827] placeholder-[#9CA3AF] focus:border-[#0D5C46] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1.5">New Password</label>
                    <input
                      type="password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 8 chars, upper/lower/number/symbol"
                      className="w-full rounded-xl border border-[#D1D0CA] bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder-[#9CA3AF] focus:border-[#0D5C46] focus:outline-none"
                    />
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D5C46] hover:bg-[#094534] text-white font-semibold py-2.5 text-sm transition-colors disabled:opacity-60 shadow-xs"
              >
                {mode === 'login' && <LogIn className="w-4 h-4" />}
                {mode === 'register' && <UserPlus className="w-4 h-4" />}
                {(mode === 'forgot' || mode === 'reset') && <KeyRound className="w-4 h-4" />}
                <span>
                  {loading
                    ? 'Processing...'
                    : mode === 'login'
                      ? 'Sign In'
                      : mode === 'register'
                        ? 'Create Account & Organization'
                        : mode === 'forgot'
                          ? 'Send Reset Instructions'
                          : 'Reset Password'}
                </span>
              </button>
            </form>

            {(mode === 'login' || mode === 'register') && (
              <div className="mt-5">
                <div className="relative my-4 flex items-center">
                  <div className="flex-grow border-t border-[#E5E4DF]" />
                  <span className="mx-3 text-[11px] font-medium uppercase tracking-wider text-[#6B7280]">or</span>
                  <div className="flex-grow border-t border-[#E5E4DF]" />
                </div>
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl border border-[#D1D0CA] bg-[#FAF9F6] hover:bg-[#F3F2EE] text-[#111827] font-semibold py-2.5 text-sm transition-colors disabled:opacity-60"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                  <span>Continue with Google</span>
                </button>
                {!googleConfig.enabled && (
                  <p className="mt-2 text-[11px] text-center text-[#6B7280]">
                    Google OAuth awaits <code className="text-[#111827]">GOOGLE_CLIENT_ID</code> configuration.
                  </p>
                )}
              </div>
            )}

            {(mode === 'forgot' || mode === 'reset') && (
              <div className="mt-5 pt-4 border-t border-[#E5E4DF] flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => { setMode('login'); setError(''); setInfo(''); }}
                  className="font-medium text-[#4B5563] hover:text-[#111827]"
                >
                  Back to Sign In
                </button>
                {mode === 'forgot' && (
                  <button
                    type="button"
                    onClick={() => { setMode('reset'); setError(''); setInfo(''); }}
                    className="font-semibold text-[#0D5C46] hover:underline"
                  >
                    Have a reset token?
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
