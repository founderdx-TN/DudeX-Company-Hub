import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  User,
  Shield,
  KeyRound,
  Mail,
  Eye,
  EyeOff,
  Copy,
  Check,
  Send,
  Bell,
  Sparkles,
  Lock,
  LogOut,
  Save,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import {
  getEmailDispatchConfig,
  saveEmailDispatchConfig,
  requestDesktopNotificationPermission,
  sendDesktopNotification,
  dispatchRealEmail,
  EmailDispatchConfig,
} from '../services/emailService';
import { dbGetEmailDispatchConfig, dbSaveEmailDispatchConfig } from '../services/supabaseService';

export const ProfilePage: React.FC = () => {
  const {
    currentUser,
    getCredentials,
    changePassword,
    changeEmail,
    logout,
    showToast,
  } = useApp();

  const navigate = useNavigate();

  // Active Credentials State
  const [credentials, setCredentials] = useState(getCredentials());
  const [showCurrentActivePassword, setShowCurrentActivePassword] = useState(false);
  const [copiedPass, setCopiedPass] = useState(false);

  // Email Update State
  const [isEditingEmail, setIsEditingEmail] = useState(false);
  const [newEmailInput, setNewEmailInput] = useState(credentials.email);

  // Change Password Form State
  const [currentPassInput, setCurrentPassInput] = useState('');
  const [newPassInput, setNewPassInput] = useState('');
  const [confirmPassInput, setConfirmPassInput] = useState('');
  const [showCurrentInput, setShowCurrentInput] = useState(false);
  const [showNewInput, setShowNewInput] = useState(false);
  const [showConfirmInput, setShowConfirmInput] = useState(false);
  const [passError, setPassError] = useState('');
  const [passSuccess, setPassSuccess] = useState('');

  // Email Dispatch Config State
  const [emailConfig, setEmailConfig] = useState<EmailDispatchConfig>(() => getEmailDispatchConfig());
  const [testEmailLoading, setTestEmailLoading] = useState(false);
  const [testEmailResult, setTestEmailResult] = useState<{ success: boolean; message: string } | null>(null);
  const [desktopPermGranted, setDesktopPermGranted] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setDesktopPermGranted(Notification.permission === 'granted');
    }
    dbGetEmailDispatchConfig().then((cloudConfig) => {
      if (cloudConfig) {
        setEmailConfig((prev) => ({ ...prev, ...cloudConfig }));
        saveEmailDispatchConfig({ ...emailConfig, ...cloudConfig });
      }
    });
  }, []);

  const handleCopyPassword = () => {
    navigator.clipboard.writeText(credentials.password);
    setCopiedPass(true);
    showToast('Password copied to clipboard!', 'info');
    setTimeout(() => setCopiedPass(false), 2000);
  };

  const handleSaveEmail = (e: React.FormEvent) => {
    e.preventDefault();
    const res = changeEmail(newEmailInput);
    if (res.success) {
      setCredentials(getCredentials());
      setIsEditingEmail(false);
    } else {
      showToast(res.error || 'Failed to update email', 'error');
    }
  };

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError('');
    setPassSuccess('');

    if (!currentPassInput || !newPassInput || !confirmPassInput) {
      setPassError('Please fill out all password fields.');
      return;
    }

    if (newPassInput !== confirmPassInput) {
      setPassError('New password and confirm password do not match.');
      return;
    }

    if (newPassInput.length < 6) {
      setPassError('New password must be at least 6 characters.');
      return;
    }

    try {
      const res = await changePassword(currentPassInput, newPassInput);
      if (res.success) {
        const fresh = getCredentials();
        setCredentials(fresh);
        setPassSuccess('Password successfully updated! Current Active Password is now updated.');
        setCurrentPassInput('');
        setNewPassInput('');
        setConfirmPassInput('');
      } else {
        setPassError(res.error || 'Failed to update password');
      }
    } catch (err: unknown) {
      setPassError(err instanceof Error ? err.message : 'Failed to update password');
    }
  };

  const handleSaveEmailConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    saveEmailDispatchConfig(emailConfig);
    await dbSaveEmailDispatchConfig(emailConfig);
    showToast('Email dispatch settings saved successfully in Supabase and Hub!', 'success');
  };

  const handleEnableDesktopNotifications = async () => {
    const granted = await requestDesktopNotificationPermission();
    setDesktopPermGranted(granted);
    if (granted) {
      sendDesktopNotification(
        'DudeX Innovations Alerts Enabled',
        'You will now receive instant desktop notifications when subscription renewals arrive.'
      );
      showToast('Desktop notifications successfully enabled!', 'success');
    } else {
      showToast('Notification permission was dismissed or denied in your browser.', 'warning');
    }
  };

  const handleSendTestEmail = async () => {
    setTestEmailLoading(true);
    setTestEmailResult(null);

    const testSubject = `[TEST] DudeX Renewal Engine Verification Notice`;
    const testHtml = `
      <div style="font-family: sans-serif; padding: 20px; border: 1px solid #C8B29E; border-radius: 8px;">
        <h2 style="color: #5B3828;">DudeX Innovations — Real Email Verification</h2>
        <p>This is a test notification from your <strong>DudeX Innovations Company Hub</strong> automated reminder engine.</p>
        <p>Target Inbox: <strong>${credentials.email}</strong></p>
        <p>Timestamp: <strong>${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST</strong></p>
        <hr style="border: 0; border-top: 1px solid #EDE3D9; margin: 15px 0;" />
        <p style="font-size: 12px; color: #7B6858;">If you received this message, your automated email dispatch is active and delivering without fail.</p>
      </div>
    `;
    const testText = `DudeX Innovations — Real Email Verification\nTarget: ${credentials.email}\nStatus: Delivered.`;

    try {
      const res = await dispatchRealEmail({
        recipients: [credentials.email],
        subject: testSubject,
        htmlContent: testHtml,
        plainText: testText,
      });

      setTestEmailResult(res);
      if (res.success) {
        showToast(res.message, 'success');
      } else {
        showToast(res.message, 'error');
      }
    } catch (err: any) {
      setTestEmailResult({ success: false, message: err.message });
      showToast(`Dispatch failed: ${err.message}`, 'error');
    } finally {
      setTestEmailLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    showToast('Signed out of DudeX Innovations Company Hub.', 'info');
    navigate('/signin');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-150 text-xs">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-dudex-border dark:border-[#3D2D24]">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-dudex-primary dark:text-[#EDE3D9]">
            Administrator Profile &amp; Governance
          </h1>
          <p className="text-xs text-dudex-muted dark:text-[#BAA79B] mt-0.5">
            Manage your official DudeX Innovations administrator identity, sign-in password, and automated email dispatch settings.
          </p>
        </div>

        <button
          onClick={handleLogout}
          className="btn-secondary text-xs py-2 px-3.5 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center gap-1.5 self-start sm:self-auto"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Grid of Sections */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column: Profile Card */}
        <div className="space-y-6 md:col-span-1">
          <div className="card-dudex bg-white dark:bg-[#231914] p-5 rounded-xl border border-dudex-border dark:border-[#3D2D24] shadow-subtle text-center space-y-4">
            <div className="w-20 h-20 rounded-2xl bg-[#5B3828] text-white flex items-center justify-center mx-auto shadow-elevated">
              <span className="text-2xl font-extrabold tracking-wider">DF</span>
            </div>

            <div>
              <h2 className="text-base font-bold text-dudex-primary dark:text-[#EDE3D9]">
                {currentUser?.name || credentials.name}
              </h2>
              <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#EDE3D9] dark:bg-[#3D2D24] text-dudex-primary dark:text-[#EDE3D9]">
                {currentUser?.role || credentials.role}
              </span>
            </div>

            <div className="pt-3 border-t border-dudex-border dark:border-[#3D2D24] text-left space-y-2 text-xs">
              <div className="flex items-center justify-between text-dudex-muted">
                <span>Organization:</span>
                <strong className="text-dudex-text dark:text-[#EDE3D9]">DudeX Innovations</strong>
              </div>
              <div className="flex items-center justify-between text-dudex-muted">
                <span>Access Level:</span>
                <strong className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  Internal Governance
                </strong>
              </div>
              <div className="flex items-center justify-between text-dudex-muted">
                <span>Security Status:</span>
                <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                  <Shield className="w-3.5 h-3.5" /> Active
                </span>
              </div>
            </div>
          </div>

          {/* Windows Desktop Notifications Card */}
          <div className="card-dudex bg-white dark:bg-[#231914] p-4 rounded-xl border border-dudex-border dark:border-[#3D2D24] shadow-subtle space-y-3">
            <div className="flex items-center gap-2 text-dudex-primary dark:text-[#EDE3D9] font-bold">
              <Bell className="w-4 h-4 text-dudex-accent" />
              <span>Desktop Windows Alerts</span>
            </div>
            <p className="text-[11px] text-dudex-muted leading-relaxed">
              Receive native system notifications on your computer when subscription renewals reach their scheduled time, even if the browser tab is minimized.
            </p>
            <div className="pt-1">
              {desktopPermGranted ? (
                <div className="flex items-center gap-2 p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 font-semibold text-[11px]">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                  <span>Desktop Alerts Active</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleEnableDesktopNotifications}
                  className="btn-primary w-full text-xs py-2 px-3 flex items-center justify-center gap-1.5"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>Enable Windows Alerts</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Credentials & Security Management */}
        <div className="space-y-6 md:col-span-2">
          {/* Card 1: Official Login Credentials Overview */}
          <div className="card-dudex bg-white dark:bg-[#231914] p-5 rounded-xl border border-dudex-border dark:border-[#3D2D24] shadow-subtle space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-dudex-border dark:border-[#3D2D24]">
              <KeyRound className="w-4 h-4 text-dudex-primary dark:text-[#D4A373]" />
              <h3 className="font-bold text-sm text-dudex-primary dark:text-[#EDE3D9]">
                Active Sign-In Credentials
              </h3>
            </div>

            <div className="space-y-3">
              {/* Login Email */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-dudex-muted">Official Login Mail ID:</label>
                  {!isEditingEmail && (
                    <button
                      onClick={() => {
                        setNewEmailInput(credentials.email);
                        setIsEditingEmail(true);
                      }}
                      className="text-dudex-primary dark:text-[#D4A373] hover:underline font-semibold text-[11px]"
                    >
                      Change Email
                    </button>
                  )}
                </div>

                {isEditingEmail ? (
                  <form onSubmit={handleSaveEmail} className="flex items-center gap-2 pt-1">
                    <input
                      type="email"
                      value={newEmailInput}
                      onChange={(e) => setNewEmailInput(e.target.value)}
                      className="input-dudex flex-1 font-mono text-xs"
                      required
                    />
                    <button type="submit" className="btn-primary text-xs py-1.5 px-3">
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditingEmail(false)}
                      className="btn-secondary text-xs py-1.5 px-3"
                    >
                      Cancel
                    </button>
                  </form>
                ) : (
                  <div className="p-2.5 bg-dudex-bg dark:bg-[#1E1510] rounded-lg border border-dudex-border dark:border-[#3D2D24] font-mono font-semibold text-dudex-primary dark:text-[#EDE3D9] flex items-center justify-between">
                    <span>{credentials.email}</span>
                    <span className="text-[10px] uppercase font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded">
                      Verified Official
                    </span>
                  </div>
                )}
              </div>

              {/* Active Password with Show/Hide & Copy */}
              <div className="space-y-1">
                <label className="font-semibold text-dudex-muted block">
                  Current Active Password:
                </label>
                <div className="p-2.5 bg-dudex-bg dark:bg-[#1E1510] rounded-lg border border-dudex-border dark:border-[#3D2D24] flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-dudex-primary dark:text-[#EDE3D9] tracking-wider">
                    {showCurrentActivePassword ? credentials.password : '••••••••••••'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowCurrentActivePassword(!showCurrentActivePassword)}
                      className="p-1 text-dudex-muted hover:text-dudex-primary transition-colors"
                      title={showCurrentActivePassword ? 'Hide password' : 'Show password'}
                    >
                      {showCurrentActivePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyPassword}
                      className="p-1 text-dudex-muted hover:text-dudex-primary transition-colors"
                      title="Copy password"
                    >
                      {copiedPass ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Change Password Form */}
          <div className="card-dudex bg-white dark:bg-[#231914] p-5 rounded-xl border border-dudex-border dark:border-[#3D2D24] shadow-subtle space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-dudex-border dark:border-[#3D2D24]">
              <Lock className="w-4 h-4 text-dudex-primary dark:text-[#D4A373]" />
              <h3 className="font-bold text-sm text-dudex-primary dark:text-[#EDE3D9]">
                Change Account Password
              </h3>
            </div>

            {passError && (
              <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{passError}</span>
              </div>
            )}

            {passSuccess && (
              <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{passSuccess}</span>
              </div>
            )}

            <form onSubmit={handleChangePasswordSubmit} className="space-y-3">
              {/* Field 1: Current Password */}
              <div>
                <label className="font-semibold text-dudex-text dark:text-[#EDE3D9] block mb-1">
                  Current Password *
                </label>
                <div className="relative">
                  <input
                    type={showCurrentInput ? 'text' : 'password'}
                    placeholder="Enter current password"
                    value={currentPassInput}
                    onChange={(e) => setCurrentPassInput(e.target.value)}
                    className="input-dudex w-full pr-10 font-mono"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentInput(!showCurrentInput)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-dudex-muted hover:text-dudex-primary"
                  >
                    {showCurrentInput ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Field 2: New Password */}
              <div>
                <label className="font-semibold text-dudex-text dark:text-[#EDE3D9] block mb-1">
                  New Password * (Min 6 characters)
                </label>
                <div className="relative">
                  <input
                    type={showNewInput ? 'text' : 'password'}
                    placeholder="Enter strong new password"
                    value={newPassInput}
                    onChange={(e) => setNewPassInput(e.target.value)}
                    className="input-dudex w-full pr-10 font-mono"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewInput(!showNewInput)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-dudex-muted hover:text-dudex-primary"
                  >
                    {showNewInput ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Field 3: Confirm New Password */}
              <div>
                <label className="font-semibold text-dudex-text dark:text-[#EDE3D9] block mb-1">
                  Confirm New Password *
                </label>
                <div className="relative">
                  <input
                    type={showConfirmInput ? 'text' : 'password'}
                    placeholder="Re-enter new password"
                    value={confirmPassInput}
                    onChange={(e) => setConfirmPassInput(e.target.value)}
                    className="input-dudex w-full pr-10 font-mono"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmInput(!showConfirmInput)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-dudex-muted hover:text-dudex-primary"
                  >
                    {showConfirmInput ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <button type="submit" className="btn-primary text-xs py-2 px-5 flex items-center gap-1.5">
                  <Save className="w-3.5 h-3.5" />
                  <span>Update Password</span>
                </button>
              </div>
            </form>
          </div>

          {/* Card 3: Automated Real Email Dispatch Setup */}
          <div className="card-dudex bg-white dark:bg-[#231914] p-5 rounded-xl border border-dudex-border dark:border-[#3D2D24] shadow-subtle space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-dudex-border dark:border-[#3D2D24]">
              <div className="flex items-center gap-2">
                <Send className="w-4 h-4 text-dudex-primary dark:text-[#D4A373]" />
                <h3 className="font-bold text-sm text-dudex-primary dark:text-[#EDE3D9]">
                  Automated Email Delivery Engine
                </h3>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                Gmail &amp; Multi-Recipient
              </span>
            </div>

            <p className="text-xs text-dudex-muted dark:text-[#BAA79B] leading-relaxed">
              When subscription renewals reach their scheduled date and time, the website engine automatically fires reminders. You can configure background automated email dispatch directly to your Gmail inbox (<strong>{credentials.email}</strong>):
            </p>

            <form onSubmit={handleSaveEmailConfig} className="space-y-3">
              <div>
                <label className="font-semibold text-dudex-text dark:text-[#EDE3D9] block mb-1">
                  Dispatch Delivery Mode:
                </label>
                <select
                  value={emailConfig.mode}
                  onChange={(e) => setEmailConfig({ ...emailConfig, mode: e.target.value as any })}
                  className="input-dudex w-full font-semibold"
                >
                  <option value="browser_auto">1. Browser Desktop Alerts + Automated Prepared Dispatch</option>
                  <option value="resend_api">2. Direct Resend API Gateway (100% Background Delivery to Gmail)</option>
                  <option value="webhook">3. Webhook Endpoint (Google Apps Script / Make.com / Supabase)</option>
                </select>
              </div>

              {emailConfig.mode === 'resend_api' && (
                <div className="space-y-3 p-3 bg-dudex-bg dark:bg-[#1E1510] rounded-lg border border-dudex-border dark:border-[#3D2D24]">
                  <div>
                    <label className="font-semibold text-dudex-primary dark:text-[#EDE3D9] block mb-1">
                      Resend API Key:
                    </label>
                    <input
                      type="password"
                      placeholder="re_xxxxxxxxxxxxxxxxx"
                      value={emailConfig.resendApiKey || ''}
                      onChange={(e) => setEmailConfig({ ...emailConfig, resendApiKey: e.target.value })}
                      className="input-dudex w-full font-mono text-xs"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-dudex-primary dark:text-[#EDE3D9] block mb-1">
                      Sender From Address:
                    </label>
                    <input
                      type="text"
                      placeholder="DudeX Reminders <onboarding@resend.dev> or billing@dudexinnovations.in"
                      value={emailConfig.fromEmail || ''}
                      onChange={(e) => setEmailConfig({ ...emailConfig, fromEmail: e.target.value })}
                      className="input-dudex w-full font-mono text-xs"
                    />
                    <p className="text-[11px] text-dudex-muted mt-0.5">
                      Default: <code>onboarding@resend.dev</code> (or your verified domain address like <code>billing@dudexinnovations.in</code>)
                    </p>
                  </div>

                  <p className="text-[11px] text-dudex-muted leading-relaxed">
                    💡 Free Resend API delivers real emails straight into your Gmail inbox without requiring a backend server. Get a free API key at{' '}
                    <a href="https://resend.com" target="_blank" rel="noopener noreferrer" className="text-dudex-primary underline font-semibold">
                      resend.com
                    </a>.
                  </p>
                </div>
              )}

              {emailConfig.mode === 'webhook' && (
                <div className="space-y-2 p-3 bg-dudex-bg dark:bg-[#1E1510] rounded-lg border border-dudex-border dark:border-[#3D2D24]">
                  <div>
                    <label className="font-semibold text-dudex-primary dark:text-[#EDE3D9] block mb-1">
                      Webhook URL:
                    </label>
                    <input
                      type="url"
                      placeholder="https://..."
                      value={emailConfig.webhookUrl || ''}
                      onChange={(e) => setEmailConfig({ ...emailConfig, webhookUrl: e.target.value })}
                      className="input-dudex w-full font-mono text-xs"
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-dudex-border dark:border-[#3D2D24]">
                <button type="submit" className="btn-primary text-xs py-2 px-4 flex items-center gap-1.5">
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Email Settings</span>
                </button>

                <button
                  type="button"
                  onClick={handleSendTestEmail}
                  disabled={testEmailLoading}
                  className="btn-secondary text-xs py-2 px-4 flex items-center gap-1.5 text-dudex-primary dark:text-[#D4A373]"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{testEmailLoading ? 'Sending Test...' : 'Send Test Real Email to Gmail'}</span>
                </button>
              </div>

              {testEmailResult && (
                <div
                  className={`p-3 rounded-lg text-xs flex items-center gap-2 ${
                    testEmailResult.success
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200'
                      : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                  <span>{testEmailResult.message}</span>
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
