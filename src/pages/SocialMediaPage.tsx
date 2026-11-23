import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import {
  SocialMediaAccount,
  SocialPlatform,
  CredentialItem,
} from '../types';
import { dbRevealCredential } from '../services/supabaseService';
import {
  Share2,
  Plus,
  Search,
  Filter,
  Eye,
  EyeOff,
  Copy,
  Edit2,
  Trash2,
  ExternalLink,
  ShieldCheck,
  Instagram,
  Linkedin,
  Facebook,
  Youtube,
  Twitter,
  Hash,
  Globe,
  X,
  Phone,
  Mail,
  User,
  Key,
  AlertCircle,
} from 'lucide-react';
import { CustomSelect } from '../components/common/CustomSelect';

export const SocialMediaPage: React.FC = () => {
  const { socialAccounts, addSocialAccount, updateSocialAccount, deleteSocialAccount, showToast } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [platformFilter, setPlatformFilter] = useState<string>('All');
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});
  const [decryptedCache, setDecryptedCache] = useState<Record<string, string>>({});

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<SocialMediaAccount | null>(null);
  const [viewingAccount, setViewingAccount] = useState<SocialMediaAccount | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SocialMediaAccount | null>(null);

  // Form State
  const [form, setForm] = useState<Omit<SocialMediaAccount, 'id' | 'createdAt'>>({
    platform: 'Instagram',
    customPlatform: '',
    businessName: 'DudeX Innovations',
    accountName: '',
    username: '',
    loginEmail: '',
    phoneNumber: '',
    password: '',
    alternateCredentials: [],
    recoveryEmail: '',
    recoveryPhone: '',
    twoFactorStatus: 'Enabled',
    backupCodes: '',
    profileUrl: '',
    accountOwner: 'Marketing Team',
    followersCount: 0,
    verificationStatus: 'Needs Verification',
    notes: '',
  });

  const [altLabel, setAltLabel] = useState('');
  const [altVal, setAltVal] = useState('');

  const toggleReveal = async (key: string, accId: string, currentVal?: string) => {
    const isCurrentlyRevealed = !!revealedPasswords[key];
    if (isCurrentlyRevealed) {
      setRevealedPasswords((prev) => ({ ...prev, [key]: false }));
      return;
    }

    if (currentVal && currentVal.startsWith('enc:') && !decryptedCache[accId]) {
      try {
        const revealed = await dbRevealCredential('social_media_accounts', accId, 'password');
        if (revealed && !revealed.startsWith('enc:')) {
          setDecryptedCache((prev) => ({ ...prev, [accId]: revealed }));
        }
      } catch (e) {
        // ignore
      }
    }
    setRevealedPasswords((prev) => ({ ...prev, [key]: true }));
  };

  const copyToClipboard = (text: string, label: string) => {
    if (!text) {
      showToast('Field is empty.', 'warning');
      return;
    }
    navigator.clipboard.writeText(text);
    showToast(`${label} copied!`, 'success');
  };

  // Filtered accounts
  const filteredAccounts = useMemo(() => {
    return socialAccounts.filter((s) => {
      const matchSearch =
        s.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.businessName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.accountName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.loginEmail.toLowerCase().includes(searchTerm.toLowerCase());

      const matchPlatform = platformFilter === 'All' || s.platform === platformFilter;
      return matchSearch && matchPlatform;
    });
  }, [socialAccounts, searchTerm, platformFilter]);

  const openAddModal = () => {
    setEditingAccount(null);
    setForm({
      platform: 'Instagram',
      customPlatform: '',
      businessName: 'DudeX Innovations',
      accountName: '',
      username: '',
      loginEmail: '',
      phoneNumber: '',
      password: '',
      alternateCredentials: [],
      recoveryEmail: '',
      recoveryPhone: '',
      twoFactorStatus: 'Enabled',
      backupCodes: '',
      profileUrl: '',
      accountOwner: 'Marketing Team',
      followersCount: 0,
      verificationStatus: 'Needs Verification',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (acc: SocialMediaAccount) => {
    setEditingAccount(acc);
    setForm({
      platform: acc.platform,
      customPlatform: acc.customPlatform || '',
      businessName: acc.businessName,
      accountName: acc.accountName,
      username: acc.username,
      loginEmail: acc.loginEmail,
      phoneNumber: acc.phoneNumber || '',
      password: acc.password || '',
      alternateCredentials: acc.alternateCredentials || [],
      recoveryEmail: acc.recoveryEmail || '',
      recoveryPhone: acc.recoveryPhone || '',
      twoFactorStatus: acc.twoFactorStatus,
      backupCodes: acc.backupCodes || '',
      profileUrl: acc.profileUrl || '',
      accountOwner: acc.accountOwner || '',
      followersCount: acc.followersCount || 0,
      verificationStatus: acc.verificationStatus,
      notes: acc.notes || '',
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.username || !form.loginEmail) {
      showToast('Handle and login email are required.', 'error');
      return;
    }

    if (editingAccount) {
      updateSocialAccount(editingAccount.id, form);
    } else {
      addSocialAccount(form);
    }
    setModalOpen(false);
  };

  const getPlatformIcon = (platform: SocialPlatform) => {
    switch (platform) {
      case 'LinkedIn':
        return <Linkedin className="w-5 h-5 text-[#0A66C2]" />;
      case 'Instagram':
        return <Instagram className="w-5 h-5 text-[#E4405F]" />;
      case 'Facebook':
        return <Facebook className="w-5 h-5 text-[#1877F2]" />;
      case 'YouTube':
        return <Youtube className="w-5 h-5 text-[#FF0000]" />;
      case 'X':
        return <Twitter className="w-5 h-5 text-gray-900" />;
      default:
        return <Hash className="w-5 h-5 text-dudex-primary" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-dudex-border">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-dudex-primary tracking-tight">
            Social Media Management
          </h1>
          <p className="text-xs sm:text-sm text-dudex-muted mt-1">
            Maintain official brand handles, 2FA recovery, credentials and manager ownership for DudeX Innovations & subsidiaries.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button onClick={openAddModal} className="btn-primary text-xs sm:text-sm py-2 px-4 shadow-sm">
            <Plus className="w-4 h-4" />
            <span>Add Social Account</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-dudex-border shadow-subtle">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-dudex-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search accounts by handle, brand, or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-dudex-bg rounded-lg border border-dudex-border focus:outline-none focus:border-dudex-secondary"
          />
        </div>

        {/* Platform Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {['All', 'LinkedIn', 'Instagram', 'Facebook', 'YouTube', 'X', 'Other'].map((p) => (
            <button
              key={p}
              onClick={() => setPlatformFilter(p)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                platformFilter === p
                  ? 'bg-[#5B3828] text-white'
                  : 'bg-dudex-bg text-dudex-text hover:bg-dudex-beige'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Accounts Grid */}
      {filteredAccounts.length === 0 ? (
        <div className="bg-white rounded-xl border border-dudex-border p-12 text-center">
          <Share2 className="w-12 h-12 text-dudex-muted mx-auto mb-3 opacity-40" />
          <h3 className="font-semibold text-dudex-primary text-base">No social accounts found</h3>
          <p className="text-xs text-dudex-muted mt-1 max-w-sm mx-auto">
            No profiles match the filter criteria. Add LinkedIn, Instagram, or YouTube handles.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredAccounts.map((acc) => (
            <div
              key={acc.id}
              className="card-dudex card-dudex-interactive p-5 flex flex-col justify-between group"
            >
              <div>
                {/* Header */}
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-dudex-bg border border-dudex-border flex items-center justify-center shrink-0">
                      {getPlatformIcon(acc.platform)}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-base text-dudex-primary">
                          {acc.platform}
                        </span>
                        <span className="text-[10px] font-semibold bg-dudex-bg px-2 py-0.5 rounded border border-dudex-border text-dudex-secondary">
                          {acc.businessName}
                        </span>
                      </div>
                      <span className="font-mono text-xs font-bold text-dudex-text block mt-0.5">
                        @{acc.username}
                      </span>
                    </div>
                  </div>

                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    {acc.twoFactorStatus}
                  </span>
                </div>

                {/* Details */}
                <div className="space-y-2 py-3 border-t border-dudex-border/60 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-dudex-muted">Display Name:</span>
                    <span className="font-medium text-dudex-text truncate max-w-[170px]">
                      {acc.accountName || `@${acc.username}`}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-dudex-muted">Login Email:</span>
                    <span className="font-medium text-dudex-text truncate max-w-[170px]">
                      {acc.loginEmail}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-dudex-muted">Password:</span>
                    <div className="flex items-center gap-1 font-mono">
                      <span>
                        {revealedPasswords[`soc-${acc.id}`]
                          ? (decryptedCache[acc.id] || (acc.password?.startsWith('enc:') ? '••••••••' : acc.password) || 'Not set')
                          : acc.password
                          ? '••••••••••••'
                          : 'Not set'}
                      </span>
                      {acc.password && (
                        <button
                          onClick={() => toggleReveal(`soc-${acc.id}`, acc.id, acc.password)}
                          className="text-gray-400 hover:text-dudex-primary p-0.5"
                        >
                          {revealedPasswords[`soc-${acc.id}`] ? (
                            <Eye className="w-3.5 h-3.5 text-dudex-secondary" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                  {acc.profileUrl && (
                    <div className="flex items-center justify-between">
                      <span className="text-dudex-muted">Profile URL:</span>
                      <a
                        href={acc.profileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-dudex-primary hover:underline flex items-center gap-1 font-mono truncate max-w-[170px]"
                      >
                        {acc.profileUrl}
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom Actions */}
              <div className="pt-3 border-t border-dudex-border/60 flex items-center justify-between">
                <button
                  onClick={() => setViewingAccount(acc)}
                  className="text-xs font-semibold text-dudex-primary hover:underline"
                >
                  View Full Details
                </button>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => copyToClipboard(acc.loginEmail, 'Login Email')}
                    className="p-1.5 text-gray-400 hover:text-dudex-primary rounded"
                    title="Copy Email"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => openEditModal(acc)}
                    className="p-1.5 text-gray-400 hover:text-dudex-primary rounded"
                    title="Edit"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setDeleteTarget(acc)}
                    className="p-1.5 text-gray-400 hover:text-red-600 rounded"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 1: ADD / EDIT SOCIAL ACCOUNT                             */}
      {/* ============================================================== */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-xl max-w-xl w-full p-6 shadow-elevated border border-dudex-border max-h-[90vh] overflow-y-auto space-y-4 text-xs"
          >
            <div className="flex items-center justify-between pb-3 border-b border-dudex-border">
              <h3 className="font-bold text-base text-dudex-primary">
                {editingAccount ? 'Edit Social Account' : 'Add Social Media Account'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-semibold block mb-1">Platform *</label>
                <CustomSelect
                  value={form.platform}
                  onChange={(val) => setForm({ ...form, platform: val as SocialPlatform })}
                  options={[
                    { value: 'Instagram', label: 'Instagram' },
                    { value: 'LinkedIn', label: 'LinkedIn' },
                    { value: 'Facebook', label: 'Facebook' },
                    { value: 'YouTube', label: 'YouTube' },
                    { value: 'X', label: 'X / Twitter' },
                    { value: 'Pinterest', label: 'Pinterest' },
                    { value: 'Threads', label: 'Threads' },
                    { value: 'Other', label: 'Other' },
                  ]}
                />
              </div>

              <div>
                <label className="font-semibold block mb-1">Business / Project Name *</label>
                <input
                  type="text"
                  placeholder="e.g. DudeX Innovations, DudeX AI"
                  value={form.businessName}
                  onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                  className="input-dudex w-full"
                  required
                />
              </div>

              <div>
                <label className="font-semibold block mb-1">Account Display Name</label>
                <input
                  type="text"
                  placeholder="e.g. DudeX AI Platforms"
                  value={form.accountName}
                  onChange={(e) => setForm({ ...form, accountName: e.target.value })}
                  className="input-dudex w-full"
                />
              </div>

              <div>
                <label className="font-semibold block mb-1">Username / Handle *</label>
                <input
                  type="text"
                  placeholder="e.g. dudexai (without @)"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  className="input-dudex w-full font-mono"
                  required
                />
              </div>

              <div>
                <label className="font-semibold block mb-1">Login Email *</label>
                <input
                  type="email"
                  placeholder="founder@dudexai.com"
                  value={form.loginEmail}
                  onChange={(e) => setForm({ ...form, loginEmail: e.target.value })}
                  className="input-dudex w-full"
                  required
                />
              </div>

              <div>
                <label className="font-semibold block mb-1">Primary Password</label>
                <input
                  type="text"
                  placeholder="Enter password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="input-dudex w-full font-mono"
                />
              </div>

              <div>
                <label className="font-semibold block mb-1">Recovery Email</label>
                <input
                  type="email"
                  placeholder="thoufiq2005ahamed@gmail.com"
                  value={form.recoveryEmail}
                  onChange={(e) => setForm({ ...form, recoveryEmail: e.target.value })}
                  className="input-dudex w-full"
                />
              </div>

              <div>
                <label className="font-semibold block mb-1">Recovery Phone</label>
                <input
                  type="tel"
                  placeholder="+91 98400 12345"
                  value={form.recoveryPhone}
                  onChange={(e) => setForm({ ...form, recoveryPhone: e.target.value })}
                  className="input-dudex w-full"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-semibold block mb-1">Profile URL</label>
                <input
                  type="url"
                  placeholder="https://instagram.com/dudexai"
                  value={form.profileUrl}
                  onChange={(e) => setForm({ ...form, profileUrl: e.target.value })}
                  className="input-dudex w-full font-mono"
                />
              </div>

              <div>
                <label className="font-semibold block mb-1">Two-Factor Authentication</label>
                <CustomSelect
                  value={form.twoFactorStatus}
                  onChange={(val) => setForm({ ...form, twoFactorStatus: val as any })}
                  options={[
                    { value: 'Enabled', label: 'Enabled' },
                    { value: 'Disabled', label: 'Disabled' },
                    { value: 'SMS', label: 'SMS OTP' },
                    { value: 'Authenticator', label: 'Authenticator App' },
                  ]}
                />
              </div>

              <div>
                <label className="font-semibold block mb-1">Account Owner / Team</label>
                <input
                  type="text"
                  placeholder="e.g. Marketing Team"
                  value={form.accountOwner}
                  onChange={(e) => setForm({ ...form, accountOwner: e.target.value })}
                  className="input-dudex w-full"
                />
              </div>
            </div>

            {/* Alternate Passwords / Credentials */}
            <div className="bg-dudex-bg/60 p-3 rounded-lg border border-dudex-border space-y-2">
              <span className="font-semibold text-dudex-primary block">
                Multiple Passwords / Alternate Credentials
              </span>
              {form.alternateCredentials.map((alt) => (
                <div key={alt.id} className="flex items-center justify-between font-mono bg-white p-1.5 rounded border border-dudex-border">
                  <span>{alt.label}: <strong>{alt.value}</strong></span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        alternateCredentials: prev.alternateCredentials.filter((a) => a.id !== alt.id),
                      }))
                    }
                    className="text-red-500"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Credential Label (e.g. Meta Business)"
                  value={altLabel}
                  onChange={(e) => setAltLabel(e.target.value)}
                  className="input-dudex flex-1 text-xs"
                />
                <input
                  type="text"
                  placeholder="Secret Value"
                  value={altVal}
                  onChange={(e) => setAltVal(e.target.value)}
                  className="input-dudex flex-1 text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!altLabel || !altVal) return;
                    setForm((prev) => ({
                      ...prev,
                      alternateCredentials: [
                        ...prev.alternateCredentials,
                        { id: `alt-${Date.now()}`, label: altLabel, value: altVal },
                      ],
                    }));
                    setAltLabel('');
                    setAltVal('');
                  }}
                  className="btn-secondary text-xs py-1.5 px-3"
                >
                  + Add Alternate
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-dudex-border">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="btn-secondary text-xs py-2 px-4"
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary text-xs py-2 px-4">
                Save Account
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 2: VIEW FULL DETAILS MODAL                               */}
      {/* ============================================================== */}
      {viewingAccount && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-elevated border border-dudex-border space-y-4 text-xs">
            <div className="flex items-start justify-between pb-3 border-b border-dudex-border">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-dudex-bg border border-dudex-border flex items-center justify-center">
                  {getPlatformIcon(viewingAccount.platform)}
                </div>
                <div>
                  <h3 className="font-bold text-base text-dudex-primary">
                    {viewingAccount.platform} — @{viewingAccount.username}
                  </h3>
                  <span className="text-xs text-dudex-muted">{viewingAccount.businessName}</span>
                </div>
              </div>
              <button onClick={() => setViewingAccount(null)}>
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            <div className="space-y-2.5 divide-y divide-dudex-beige">
              <div className="flex justify-between py-1">
                <span className="text-dudex-muted">Login Email:</span>
                <span className="font-bold text-dudex-text">{viewingAccount.loginEmail}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-dudex-muted">Password:</span>
                <div className="flex items-center gap-1 font-mono">
                  <span>
                    {revealedPasswords[`view-${viewingAccount.id}`]
                      ? (decryptedCache[viewingAccount.id] || (viewingAccount.password?.startsWith('enc:') ? '••••••••' : viewingAccount.password) || 'Not set')
                      : viewingAccount.password
                      ? '••••••••••••'
                      : 'Not set'}
                  </span>
                  {viewingAccount.password && (
                    <button
                      onClick={() => toggleReveal(`view-${viewingAccount.id}`, viewingAccount.id, viewingAccount.password)}
                      className="text-gray-400 hover:text-dudex-primary p-0.5"
                    >
                      {revealedPasswords[`view-${viewingAccount.id}`] ? (
                        <Eye className="w-3.5 h-3.5 text-dudex-secondary" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-dudex-muted">Recovery Email:</span>
                <span className="text-dudex-text">{viewingAccount.recoveryEmail || 'Not added'}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-dudex-muted">Recovery Phone:</span>
                <span className="text-dudex-text">{viewingAccount.recoveryPhone || 'Not added'}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-dudex-muted">Two-Factor Authentication:</span>
                <span className="font-semibold text-emerald-700">{viewingAccount.twoFactorStatus}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-dudex-muted">Account Owner:</span>
                <span className="text-dudex-text">{viewingAccount.accountOwner || 'Unassigned'}</span>
              </div>
              {viewingAccount.profileUrl && (
                <div className="flex justify-between py-1">
                  <span className="text-dudex-muted">Profile Link:</span>
                  <a
                    href={viewingAccount.profileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-dudex-primary hover:underline font-mono truncate max-w-[200px]"
                  >
                    {viewingAccount.profileUrl}
                  </a>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-dudex-border">
              <button
                onClick={() => {
                  setViewingAccount(null);
                  openEditModal(viewingAccount);
                }}
                className="btn-secondary text-xs py-2 px-4"
              >
                Edit Account
              </button>
              <button
                onClick={() => setViewingAccount(null)}
                className="btn-primary text-xs py-2 px-4"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 3: DELETE SOCIAL ACCOUNT CONFIRMATION MODAL               */}
      {/* ============================================================== */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#231914] rounded-2xl max-w-md w-full p-6 shadow-2xl border border-dudex-border dark:border-[#3D2D24] animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-base text-dudex-primary dark:text-[#EDE3D9]">
                  Delete Social Account?
                </h3>
                <p className="text-xs text-dudex-muted dark:text-[#BAA79B] mt-2 leading-relaxed">
                  Are you sure you want to delete social media account{' '}
                  <strong className="text-dudex-text dark:text-white font-mono">
                    @{deleteTarget.username}
                  </strong>{' '}
                  under <strong className="text-dudex-text dark:text-white">{deleteTarget.platform}</strong>?
                  All associated credentials, backup codes, and records will be permanently removed from both the website and the Supabase database.
                </p>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="btn-secondary text-xs py-2 px-4"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (deleteTarget) {
                    deleteSocialAccount(deleteTarget.id);
                    setDeleteTarget(null);
                  }
                }}
                className="btn-primary bg-red-700 hover:bg-red-800 text-white border-red-700 text-xs py-2 px-4 flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Yes, Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
