import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  CheckCircle,
  X,
} from 'lucide-react';

export const SignInPage: React.FC = () => {
  const { login, resetPasswordForEmail, showToast } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Forgot Password modal state
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetMessage, setResetMessage] = useState('');
  const [resetError, setResetError] = useState('');

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail) {
      setResetError('Please enter your administrator email address.');
      return;
    }
    setResetLoading(true);
    setResetError('');
    setResetMessage('');
    try {
      const res = await resetPasswordForEmail(resetEmail);
      setResetLoading(false);
      if (res.success) {
        setResetMessage('A password recovery email has been dispatched by Supabase Auth.');
        showToast('Password recovery email dispatched.', 'success');
      } else {
        setResetError(res.error || 'Failed to dispatch reset email.');
      }
    } catch (err: unknown) {
      setResetLoading(false);
      setResetError(err instanceof Error ? err.message : 'Error requesting password reset.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please provide both official email address and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await login(email, password);
      setLoading(false);

      if (res.success) {
        showToast('Welcome back, DudeX Founder!', 'success');
        navigate('/');
      } else {
        setError(res.error || 'Invalid credentials');
      }
    } catch (err: unknown) {
      setLoading(false);
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-[#F8F5F1] dark:bg-[#17100C] transition-colors">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-3">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white dark:bg-[#EDE3D9] border border-dudex-border dark:border-[#463226] shadow-elevated mx-auto flex items-center justify-center p-2 transition-transform hover:scale-105">
            <img
              src="/logo.png"
              alt="DudeX Innovations"
              className="w-full h-full object-contain"
            />
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-dudex-primary dark:text-[#EDE3D9] tracking-tight">
              DudeX <span className="font-light text-dudex-secondary dark:text-[#D4A373]">Innovations</span>
            </h1>
            <p className="text-xs uppercase font-bold tracking-widest text-dudex-secondary dark:text-[#BAA79B] mt-0.5">
              Company Hub
            </p>
          </div>

          <p className="text-xs text-dudex-muted dark:text-[#BAA79B] max-w-xs mx-auto leading-relaxed">
            Sign in to manage company domains, multi-tenant business emails, technical accounts & client product renewals.
          </p>
        </div>

        {/* Sign In Card */}
        <div className="card-dudex bg-white dark:bg-[#231914] p-6 sm:p-8 rounded-2xl border border-dudex-border dark:border-[#3D2D24] shadow-elevated space-y-5">
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-400 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {/* Email Field */}
            <div className="space-y-1.5">
              <label className="font-semibold text-dudex-text dark:text-[#EDE3D9] block">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-dudex-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter the official mailid"
                  className="input-dudex w-full !pl-10 pr-3 py-2.5 font-medium"
                  required
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-dudex-text dark:text-[#EDE3D9]">
                  Password
                </label>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-dudex-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="input-dudex w-full !pl-10 !pr-10 py-2.5 font-mono"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-gray-400 hover:text-dudex-primary dark:hover:text-[#EDE3D9] p-1 absolute right-2.5 top-1/2 -translate-y-1/2"
                  title={showPassword ? 'Password is visible' : 'Password is hidden'}
                >
                  {showPassword ? <Eye className="w-4 h-4 text-dudex-secondary" /> : <EyeOff className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me & Forgot Password */}
            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-dudex-muted dark:text-[#BAA79B]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded text-dudex-primary focus:ring-dudex-secondary cursor-pointer"
                />
                <span>Remember this workstation</span>
              </label>

              <button
                type="button"
                onClick={() => {
                  setResetEmail(email || '');
                  setResetError('');
                  setResetMessage('');
                  setIsResetModalOpen(true);
                }}
                className="text-xs text-dudex-secondary dark:text-[#D4A373] hover:underline font-medium"
              >
                Forgot password?
              </button>
            </div>

            {/* Sign In Button */}
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-2.5 text-sm font-semibold rounded-lg shadow-sm mt-2 transition-all"
            >
              {loading ? (
                <span>Authenticating...</span>
              ) : (
                <>
                  <span>Sign In to Company Hub</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Security Notice */}
          <div className="pt-4 border-t border-dudex-border dark:border-[#3D2D24] flex items-center justify-center gap-2 text-[11px] text-dudex-muted dark:text-[#BAA79B]">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Authorized DudeX Innovations Internal Governance</span>
          </div>
        </div>

        {/* Footer info */}
        <div className="text-center text-[11px] text-dudex-muted dark:text-[#BAA79B]">
          © {new Date().getFullYear()} DudeX Innovations Private Limited. All rights reserved.
        </div>
      </div>

      {/* Forgot Password Recovery Modal */}
      {isResetModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#231914] rounded-2xl max-w-sm w-full p-6 shadow-elevated border border-dudex-border dark:border-[#3D2D24] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-dudex-border dark:border-[#3D2D24]">
              <h3 className="font-bold text-sm text-dudex-primary dark:text-[#EDE3D9]">
                Reset Administrator Password
              </h3>
              <button
                type="button"
                onClick={() => setIsResetModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-dudex-muted dark:text-[#BAA79B] leading-relaxed">
              Enter your official administrator email address. Supabase Auth will send you a secure password reset link.
            </p>

            {resetError && (
              <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{resetError}</span>
              </div>
            )}

            {resetMessage && (
              <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-400 text-xs flex items-center gap-2">
                <CheckCircle className="w-4 h-4 shrink-0" />
                <span>{resetMessage}</span>
              </div>
            )}

            <form onSubmit={handleResetPassword} className="space-y-3">
              <div>
                <label className="font-semibold text-xs text-dudex-text dark:text-[#EDE3D9] block mb-1">
                  Administrator Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-dudex-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="founderdx@gmail.com"
                    className="input-dudex w-full !pl-9 pr-3 py-2 text-xs"
                    required
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsResetModalOpen(false)}
                  className="btn-secondary text-xs py-2 px-3"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resetLoading}
                  className="btn-primary text-xs py-2 px-4"
                >
                  {resetLoading ? 'Sending...' : 'Send Reset Link'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

