import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { BusinessEmailAccount, EmailProvider } from '../types';
import { dbRevealCredential } from '../services/supabaseService';
import {
  Mail,
  Plus,
  Search,
  Eye,
  EyeOff,
  Copy,
  Edit2,
  Trash2,
  Globe,
  Key,
  ShieldCheck,
  X,
  ExternalLink,
  Check,
  Layers,
  AlertCircle,
} from 'lucide-react';
import { CustomSelect } from '../components/common/CustomSelect';

export const CompanyEmailsPage: React.FC = () => {
  const {
    domains,
    emailAccounts,
    addEmailAccount,
    updateEmailAccount,
    deleteEmailAccount,
    setSelectedDomainId,
    showToast,
  } = useApp();
  const navigate = useNavigate();

  // Filters & reveal states
  const [searchTerm, setSearchTerm] = useState('');
  const [domainFilter, setDomainFilter] = useState<string>('ALL');
  const [providerFilter, setProviderFilter] = useState<string>('ALL');
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});
  const [decryptedPasswords, setDecryptedPasswords] = useState<Record<string, string>>({});
  const [revealAll, setRevealAll] = useState(false);

  // Top "Add Email" Form State
  const [showAddPassword, setShowAddPassword] = useState(false);
  const [addForm, setAddForm] = useState({
    email: '',
    password: '',
    domainId: '', // empty string = does not belong to any domain
    provider: 'zoho' as EmailProvider,
    accountDisplayName: '',
    username: '',
    recoveryEmail: '',
    twoFactorStatus: 'Enabled' as BusinessEmailAccount['twoFactorStatus'],
    notes: '',
  });

  // Edit Modal State
  const [editingEmail, setEditingEmail] = useState<BusinessEmailAccount | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<BusinessEmailAccount | null>(null);

  // Lookup domain helper
  const getDomainById = (domainId?: string) => {
    if (!domainId) return undefined;
    return domains.find((d) => d.id === domainId);
  };

  // Toggle single password reveal (with enc: server decrypt support)
  const toggleRevealPassword = async (acc: BusinessEmailAccount) => {
    const isShown = !!revealedPasswords[acc.id];
    if (!isShown && acc.password?.startsWith('enc:') && !decryptedPasswords[acc.id]) {
      const dec = await dbRevealCredential('domain_emails', acc.id, 'password');
      if (dec && !dec.startsWith('enc:')) {
        setDecryptedPasswords((prev) => ({ ...prev, [acc.id]: dec }));
      }
    }
    setRevealedPasswords((prev) => ({ ...prev, [acc.id]: !prev[acc.id] }));
  };

  // Toggle reveal all passwords
  const handleToggleRevealAll = async () => {
    const next = !revealAll;
    setRevealAll(next);
    if (next) {
      const nextMap: Record<string, boolean> = {};
      for (const acc of filteredEmails) {
        nextMap[acc.id] = true;
        if (acc.password?.startsWith('enc:') && !decryptedPasswords[acc.id]) {
          dbRevealCredential('domain_emails', acc.id, 'password').then((dec) => {
            if (dec && !dec.startsWith('enc:')) {
              setDecryptedPasswords((prev) => ({ ...prev, [acc.id]: dec }));
            }
          });
        }
      }
      setRevealedPasswords((prev) => ({ ...prev, ...nextMap }));
    } else {
      setRevealedPasswords({});
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    if (!text) {
      showToast(`${label} is empty.`, 'warning');
      return;
    }
    navigator.clipboard.writeText(text);
    showToast(`${label} copied to clipboard!`, 'success');
  };

  // Handle Top Add Email Submit
  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = addForm.email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      showToast('Please enter a valid email address.', 'warning');
      return;
    }

    const chosenDomain = getDomainById(addForm.domainId || undefined);
    const defaultLoginUrl =
      addForm.provider === 'zoho'
        ? 'https://mail.zoho.com'
        : addForm.provider === 'google'
        ? 'https://accounts.google.com'
        : addForm.provider === 'outlook'
        ? 'https://outlook.live.com'
        : '';

    addEmailAccount({
      domainId: addForm.domainId || undefined,
      provider: addForm.provider,
      accountDisplayName:
        addForm.accountDisplayName.trim() ||
        (chosenDomain ? `${chosenDomain.projectName} Mail` : `${addForm.provider.toUpperCase()} Mailbox`),
      email: cleanEmail,
      username: addForm.username.trim() || cleanEmail.split('@')[0],
      password: addForm.password,
      alternateCredentials: [],
      recoveryEmail: addForm.recoveryEmail.trim() || undefined,
      loginUrl: defaultLoginUrl || undefined,
      twoFactorStatus: addForm.twoFactorStatus,
      verificationStatus: 'Needs Verification',
      notes: addForm.notes.trim() || undefined,
    });

    // Reset form smoothly
    setAddForm({
      email: '',
      password: '',
      domainId: '',
      provider: addForm.provider,
      accountDisplayName: '',
      username: '',
      recoveryEmail: '',
      twoFactorStatus: 'Enabled',
      notes: '',
    });
  };

  // Filtered emails
  const filteredEmails = useMemo(() => {
    return emailAccounts.filter((acc) => {
      const dom = getDomainById(acc.domainId);
      const q = searchTerm.toLowerCase().trim();
      const matchSearch =
        !q ||
        acc.email.toLowerCase().includes(q) ||
        (acc.accountDisplayName || '').toLowerCase().includes(q) ||
        acc.provider.toLowerCase().includes(q) ||
        (dom?.domainName || '').toLowerCase().includes(q) ||
        (dom?.projectName || '').toLowerCase().includes(q);

      const matchDomain =
        domainFilter === 'ALL'
          ? true
          : domainFilter === 'STANDALONE'
          ? !acc.domainId
          : acc.domainId === domainFilter;

      const matchProvider = providerFilter === 'ALL' || acc.provider === providerFilter;

      return matchSearch && matchDomain && matchProvider;
    });
  }, [emailAccounts, domains, searchTerm, domainFilter, providerFilter]);

  const standaloneCount = useMemo(() => emailAccounts.filter((e) => !e.domainId).length, [emailAccounts]);
  const domainLinkedCount = emailAccounts.length - standaloneCount;

  const domainDropdownOptions = useMemo(
    () => [
      { value: '', label: 'None / Standalone (Does not belong to any domain)' },
      ...domains.map((d) => ({
        value: d.id,
        label: `${d.projectName} (${d.domainName})`,
      })),
    ],
    [domains]
  );

  return (
    <div className="space-y-6 sm:space-y-8 pb-12 animate-in fade-in duration-150">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-dudex-border dark:border-[#3D2D24]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-dudex-primary dark:text-[#EDE3D9] tracking-tight flex items-center gap-2.5">
            <Mail className="w-6 h-6 sm:w-7 sm:h-7 text-dudex-secondary shrink-0" />
            <span>Company Emails</span>
          </h1>
          <p className="text-xs sm:text-sm text-dudex-muted dark:text-[#BAA79B] mt-1">
            Unified directory of all domain-linked business mailboxes and standalone company email credentials ({emailAccounts.length} total accounts).
          </p>
        </div>

        {/* Summary Stats Pills */}
        <div className="flex flex-wrap items-center gap-2 text-xs shrink-0">
          <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#231914] border border-dudex-border dark:border-[#3D2D24] font-semibold text-dudex-primary dark:text-[#EDE3D9]">
            {domainLinkedCount} Domain Linked
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-dudex-beige/70 dark:bg-[#2C1F18] border border-dudex-border dark:border-[#463226] font-semibold text-dudex-secondary dark:text-[#D4A373]">
            {standaloneCount} Standalone
          </span>
        </div>
      </div>

      {/* ============================================================== */}
      {/* TOP ADD EMAIL SECTION                                          */}
      {/* ============================================================== */}
      <section className="card-dudex overflow-hidden">
        <div className="p-4 sm:p-5 bg-dudex-bg dark:bg-[#1C130E] border-b border-dudex-border dark:border-[#3D2D24] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-full bg-[#5B3828] text-white flex items-center justify-center shrink-0">
              <Plus className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-dudex-primary dark:text-[#EDE3D9]">
                Add Company Email Account
              </h2>
              <p className="text-[11px] sm:text-xs text-dudex-muted dark:text-[#BAA79B]">
                Add a new company email & password and optionally link it to an existing domain (or leave empty for standalone emails)
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleAddSubmit} className="p-4 sm:p-6 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Email Address */}
            <div>
              <label className="font-semibold text-dudex-text dark:text-[#EDE3D9] block mb-1">
                Email Address <span className="text-red-600">*</span>
              </label>
              <input
                type="email"
                placeholder="e.g. contact@dudexai.com"
                value={addForm.email}
                onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                className="input-dudex w-full font-mono"
                required
              />
            </div>

            {/* Password */}
            <div>
              <label className="font-semibold text-dudex-text dark:text-[#EDE3D9] block mb-1">
                Email Password
              </label>
              <div className="relative">
                <input
                  type={showAddPassword ? 'text' : 'password'}
                  placeholder="Enter password"
                  value={addForm.password}
                  onChange={(e) => setAddForm({ ...addForm, password: e.target.value })}
                  className="input-dudex w-full font-mono pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowAddPassword(!showAddPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-dudex-primary p-0.5"
                  title={showAddPassword ? 'Hide password' : 'Show password'}
                >
                  {showAddPassword ? <Eye className="w-4 h-4 text-dudex-secondary" /> : <EyeOff className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Optional Domain Name Dropdown */}
            <div>
              <label className="font-semibold text-dudex-text dark:text-[#EDE3D9] block mb-1">
                Belongs to Domain <span className="text-[10px] font-normal text-dudex-muted">(Optional)</span>
              </label>
              <CustomSelect
                value={addForm.domainId}
                onChange={(val) => setAddForm({ ...addForm, domainId: val })}
                options={domainDropdownOptions}
              />
            </div>

            {/* Provider */}
            <div>
              <label className="font-semibold text-dudex-text dark:text-[#EDE3D9] block mb-1">
                Email Provider
              </label>
              <CustomSelect
                value={addForm.provider}
                onChange={(val) => setAddForm({ ...addForm, provider: val as EmailProvider })}
                options={[
                  { value: 'zoho', label: 'Zoho Mail' },
                  { value: 'google', label: 'Google / Gmail' },
                  { value: 'outlook', label: 'Microsoft Outlook' },
                  { value: 'other', label: 'Other Provider' },
                ]}
              />
            </div>
          </div>

          {/* Optional Details Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
            <div>
              <label className="font-semibold text-dudex-text dark:text-[#EDE3D9] block mb-1">
                Display Name / Purpose
              </label>
              <input
                type="text"
                placeholder="e.g. Founder Mail, Support Desk"
                value={addForm.accountDisplayName}
                onChange={(e) => setAddForm({ ...addForm, accountDisplayName: e.target.value })}
                className="input-dudex w-full"
              />
            </div>

            <div>
              <label className="font-semibold text-dudex-text dark:text-[#EDE3D9] block mb-1">
                Recovery Email (Optional)
              </label>
              <input
                type="email"
                placeholder="backup@gmail.com"
                value={addForm.recoveryEmail}
                onChange={(e) => setAddForm({ ...addForm, recoveryEmail: e.target.value })}
                className="input-dudex w-full font-mono"
              />
            </div>

            <div>
              <label className="font-semibold text-dudex-text dark:text-[#EDE3D9] block mb-1">
                Notes (Optional)
              </label>
              <input
                type="text"
                placeholder="Any remark about this email"
                value={addForm.notes}
                onChange={(e) => setAddForm({ ...addForm, notes: e.target.value })}
                className="input-dudex w-full"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                className="btn-primary text-xs sm:text-sm py-2.5 px-5 w-full shadow-sm font-semibold"
              >
                <Plus className="w-4 h-4" />
                <span>Add Email Account</span>
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* ============================================================== */}
      {/* SEARCH, FILTER & REVEAL ALL BAR                                */}
      {/* ============================================================== */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 bg-white dark:bg-[#231914] p-3.5 rounded-xl border border-dudex-border dark:border-[#3D2D24] shadow-subtle">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-dudex-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by email address, domain name, label, or provider..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-12 py-2 text-xs sm:text-sm bg-dudex-bg dark:bg-[#1C130E] rounded-lg border border-dudex-border dark:border-[#3D2D24] focus:outline-none focus:border-dudex-secondary"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-dudex-muted hover:text-dudex-primary"
            >
              Clear
            </button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-2.5 text-xs">
          <div className="w-full sm:w-48">
            <CustomSelect
              value={domainFilter}
              onChange={setDomainFilter}
              options={[
                { value: 'ALL', label: `All Domains (${emailAccounts.length})` },
                { value: 'STANDALONE', label: `Standalone Only (${standaloneCount})` },
                ...domains.map((d) => ({
                  value: d.id,
                  label: d.domainName,
                })),
              ]}
            />
          </div>

          <div className="w-full sm:w-36">
            <CustomSelect
              value={providerFilter}
              onChange={setProviderFilter}
              options={[
                { value: 'ALL', label: 'All Providers' },
                { value: 'zoho', label: 'Zoho Mail' },
                { value: 'google', label: 'Google / Gmail' },
                { value: 'outlook', label: 'Outlook' },
                { value: 'other', label: 'Other' },
              ]}
            />
          </div>

          <button
            type="button"
            onClick={handleToggleRevealAll}
            className="btn-secondary text-xs py-2 px-3 whitespace-nowrap shrink-0"
          >
            {revealAll ? (
              <>
                <EyeOff className="w-3.5 h-3.5" />
                <span>Hide Passwords</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" />
                <span>Show All Passwords</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* ALL COMPANY EMAILS GRID                                        */}
      {/* ============================================================== */}
      {filteredEmails.length === 0 ? (
        <div className="card-dudex p-10 sm:p-12 text-center">
          <Mail className="w-12 h-12 text-dudex-muted mx-auto mb-3 opacity-40" />
          <h3 className="font-semibold text-dudex-primary dark:text-[#EDE3D9] text-base">
            No matching email accounts found
          </h3>
          <p className="text-xs text-dudex-muted mt-1 max-w-md mx-auto">
            Add your first company email above or adjust your domain/provider filters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
          {filteredEmails.map((acc) => {
            const dom = getDomainById(acc.domainId);
            const isShown = !!revealedPasswords[acc.id];
            const effectivePassword = decryptedPasswords[acc.id] || acc.password || '';

            const providerBadgeStyle =
              acc.provider === 'zoho'
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                : acc.provider === 'google'
                ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                : acc.provider === 'outlook'
                ? 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300'
                : 'bg-stone-200 text-stone-800 dark:bg-stone-800 dark:text-stone-300';

            return (
              <div
                key={acc.id}
                className="card-dudex card-dudex-interactive p-4 sm:p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  {/* Top Row: Display Name, Provider & Quick Actions */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${providerBadgeStyle}`}>
                          {acc.provider === 'google' ? 'Google / Gmail' : acc.provider}
                        </span>
                        <span className="text-[11px] font-bold text-dudex-primary dark:text-[#EDE3D9] truncate">
                          {acc.accountDisplayName || 'Company Mailbox'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono text-xs sm:text-sm font-bold text-dudex-text dark:text-[#F8F5F1] break-all">
                          {acc.email}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(acc.email, 'Email Address')}
                          className="text-gray-400 hover:text-dudex-primary p-1 shrink-0"
                          title="Copy Email"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingEmail(acc)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-dudex-primary hover:bg-dudex-bg dark:hover:bg-[#2C1F18] transition-colors"
                        title="Edit Email"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteConfirm(acc)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                        title="Delete Email"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Domain Assignment Box */}
                  <div className="p-2.5 rounded-lg bg-dudex-bg/70 dark:bg-[#1C130E] border border-dudex-border/70 dark:border-[#3D2D24] flex items-center justify-between gap-2 text-xs">
                    <span className="text-dudex-muted flex items-center gap-1.5 shrink-0">
                      <Globe className="w-3.5 h-3.5 text-dudex-secondary" />
                      <span>Domain:</span>
                    </span>
                    {dom ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDomainId(dom.id);
                          navigate('/');
                        }}
                        className="font-mono font-semibold text-dudex-primary dark:text-[#D4A373] hover:underline truncate flex items-center gap-1 text-right"
                        title={`Open ${dom.projectName} details`}
                      >
                        <span className="truncate">{dom.domainName}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </button>
                    ) : (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-stone-200/70 dark:bg-[#2C1F18] text-dudex-muted dark:text-[#BAA79B]">
                        Standalone (No Domain)
                      </span>
                    )}
                  </div>

                  {/* Password Credential Box */}
                  <div className="p-2.5 rounded-lg bg-dudex-bg/70 dark:bg-[#1C130E] border border-dudex-border/70 dark:border-[#3D2D24] space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-dudex-muted flex items-center gap-1.5 shrink-0">
                        <Key className="w-3.5 h-3.5 text-dudex-secondary" />
                        <span>Password:</span>
                      </span>

                      <div className="flex items-center gap-1.5 min-w-0 font-mono">
                        <span className="text-dudex-text dark:text-[#EDE3D9] font-semibold truncate">
                          {isShown
                            ? effectivePassword || 'Not set'
                            : effectivePassword
                            ? '••••••••••••'
                            : 'Not set'}
                        </span>

                        {effectivePassword && (
                          <>
                            <button
                              type="button"
                              onClick={() => toggleRevealPassword(acc)}
                              className="p-1 text-gray-400 hover:text-dudex-primary shrink-0"
                              title={isShown ? 'Hide password' : 'Show password'}
                            >
                              {isShown ? (
                                <Eye className="w-3.5 h-3.5 text-dudex-secondary" />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => copyToClipboard(effectivePassword, 'Password')}
                              className="p-1 text-gray-400 hover:text-dudex-primary shrink-0"
                              title="Copy password"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Alternate credentials if any */}
                    {acc.alternateCredentials && acc.alternateCredentials.length > 0 && (
                      <div className="pt-1.5 border-t border-dudex-border/50 dark:border-[#3D2D24] space-y-1">
                        {acc.alternateCredentials.map((alt) => (
                          <div key={alt.id} className="flex items-center justify-between text-[11px] font-mono gap-2">
                            <span className="text-dudex-muted truncate">{alt.label}:</span>
                            <div className="flex items-center gap-1 shrink-0">
                              <span className="text-dudex-text dark:text-[#EDE3D9]">
                                {isShown ? alt.value : '••••••••'}
                              </span>
                              <button
                                type="button"
                                onClick={() => copyToClipboard(alt.value, alt.label)}
                                className="text-gray-400 hover:text-dudex-primary p-0.5"
                              >
                                <Copy className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Footer Meta */}
                <div className="pt-2 border-t border-dudex-border/60 dark:border-[#3D2D24] flex flex-wrap items-center justify-between gap-2 text-[11px] text-dudex-muted">
                  <span>
                    2FA: <strong className="text-dudex-text dark:text-[#EDE3D9]">{acc.twoFactorStatus}</strong>
                  </span>
                  {acc.recoveryEmail && (
                    <span className="truncate max-w-[180px]" title={acc.recoveryEmail}>
                      Recovery: {acc.recoveryEmail}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ============================================================== */}
      {/* EDIT EMAIL MODAL                                               */}
      {/* ============================================================== */}
      {editingEmail && (
        <EditCompanyEmailModal
          account={editingEmail}
          domainOptions={domainDropdownOptions}
          onClose={() => setEditingEmail(null)}
          onSave={(updates) => {
            updateEmailAccount(editingEmail.id, updates);
            setEditingEmail(null);
          }}
        />
      )}

      {/* ============================================================== */}
      {/* DELETE CONFIRMATION MODAL                                      */}
      {/* ============================================================== */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white dark:bg-[#231914] rounded-xl max-w-md w-full p-5 sm:p-6 shadow-elevated border border-dudex-border dark:border-[#3D2D24] space-y-4">
            <div className="flex items-center gap-3 text-red-600">
              <AlertCircle className="w-6 h-6 shrink-0" />
              <h3 className="font-bold text-base sm:text-lg text-dudex-primary dark:text-[#EDE3D9]">
                Remove Email Account?
              </h3>
            </div>
            <p className="text-xs text-dudex-muted dark:text-[#BAA79B] leading-relaxed">
              Are you sure you want to delete <strong className="font-mono">{deleteConfirm.email}</strong> from Supabase and your company directory?
            </p>
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                className="btn-secondary text-xs py-2 px-4 w-full sm:w-auto"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteEmailAccount(deleteConfirm.id);
                  setDeleteConfirm(null);
                }}
                className="btn-primary bg-red-600 hover:bg-red-700 text-xs py-2 px-4 text-white w-full sm:w-auto"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const EditCompanyEmailModal: React.FC<{
  account: BusinessEmailAccount;
  domainOptions: { value: string; label: string }[];
  onClose: () => void;
  onSave: (updates: Partial<BusinessEmailAccount>) => void;
}> = ({ account, domainOptions, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    email: account.email,
    password: account.password || '',
    domainId: account.domainId || '',
    provider: account.provider,
    accountDisplayName: account.accountDisplayName || '',
    username: account.username || '',
    recoveryEmail: account.recoveryEmail || '',
    twoFactorStatus: account.twoFactorStatus || 'Enabled',
    notes: account.notes || '',
  });
  const [showPass, setShowPass] = useState(false);

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white dark:bg-[#231914] rounded-xl max-w-xl w-full p-4 sm:p-6 shadow-elevated border border-dudex-border dark:border-[#3D2D24] max-h-[90vh] overflow-y-auto space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-dudex-border dark:border-[#3D2D24]">
          <h3 className="font-bold text-base sm:text-lg text-dudex-primary dark:text-[#EDE3D9]">
            Edit Company Email
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold block mb-1">Email Address *</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="input-dudex w-full font-mono"
                required
              />
            </div>

            <div>
              <label className="font-semibold block mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="input-dudex w-full font-mono pr-9"
                  placeholder="Enter password"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-dudex-primary"
                >
                  {showPass ? <Eye className="w-4 h-4 text-dudex-secondary" /> : <EyeOff className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold block mb-1">Belongs to Domain (Optional)</label>
              <CustomSelect
                value={formData.domainId}
                onChange={(val) => setFormData({ ...formData, domainId: val })}
                options={domainOptions}
              />
            </div>

            <div>
              <label className="font-semibold block mb-1">Provider</label>
              <CustomSelect
                value={formData.provider}
                onChange={(val) => setFormData({ ...formData, provider: val as EmailProvider })}
                options={[
                  { value: 'zoho', label: 'Zoho Mail' },
                  { value: 'google', label: 'Google / Gmail' },
                  { value: 'outlook', label: 'Microsoft Outlook' },
                  { value: 'other', label: 'Other' },
                ]}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold block mb-1">Display Name</label>
              <input
                type="text"
                value={formData.accountDisplayName}
                onChange={(e) => setFormData({ ...formData, accountDisplayName: e.target.value })}
                className="input-dudex w-full"
              />
            </div>

            <div>
              <label className="font-semibold block mb-1">2FA Status</label>
              <CustomSelect
                value={formData.twoFactorStatus}
                onChange={(val) => setFormData({ ...formData, twoFactorStatus: val as any })}
                options={[
                  { value: 'Enabled', label: 'Enabled' },
                  { value: 'Disabled', label: 'Disabled' },
                  { value: 'SMS', label: 'SMS' },
                  { value: 'App', label: 'Authenticator App' },
                ]}
              />
            </div>
          </div>

          <div>
            <label className="font-semibold block mb-1">Recovery Email</label>
            <input
              type="email"
              value={formData.recoveryEmail}
              onChange={(e) => setFormData({ ...formData, recoveryEmail: e.target.value })}
              className="input-dudex w-full font-mono"
            />
          </div>

          <div>
            <label className="font-semibold block mb-1">Notes</label>
            <textarea
              rows={2}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="input-dudex w-full"
            />
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-3 border-t border-dudex-border dark:border-[#3D2D24]">
          <button onClick={onClose} className="btn-secondary text-xs py-2 px-4 w-full sm:w-auto">
            Cancel
          </button>
          <button
            onClick={() => {
              if (!formData.email.trim()) return;
              onSave({
                ...formData,
                email: formData.email.trim(),
                domainId: formData.domainId || undefined,
              });
            }}
            className="btn-primary text-xs py-2 px-4 w-full sm:w-auto"
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};
