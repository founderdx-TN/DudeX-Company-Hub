import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import {
  DomainItem,
  BusinessEmailAccount,
  GitHubAccount,
  SupabaseAccount,
  HostingAccount,
  CustomSection,
  CredentialItem,
  EmailProvider,
} from '../types';
import {
  Search,
  Plus,
  Globe,
  Mail,
  Server,
  Layers,
  ArrowLeft,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  Copy,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  FileText,
  Key,
  Database,
  Code,
  Check,
  FileDown,
  X,
  CreditCard,
  PlusCircle,
  HelpCircle,
} from 'lucide-react';
import { generateHubPDF } from '../utils/pdfGenerator';
import { CustomDatePicker } from '../components/common/CustomDatePicker';
import { CustomSelect } from '../components/common/CustomSelect';
import { dbRevealCredential } from '../services/supabaseService';

export const DomainManagementPage: React.FC = () => {
  const {
    domains,
    emailAccounts,
    githubAccounts,
    supabaseAccounts,
    hostingAccounts,
    customSections,
    socialAccounts,
    products,
    selectedDomainId,
    setSelectedDomainId,
    updateDomain,
    deleteDomain,
    addEmailAccount,
    updateEmailAccount,
    deleteEmailAccount,
    addGitHubAccount,
    updateGitHubAccount,
    deleteGitHubAccount,
    addSupabaseAccount,
    updateSupabaseAccount,
    deleteSupabaseAccount,
    addHostingAccount,
    updateHostingAccount,
    deleteHostingAccount,
    addCustomSection,
    updateCustomSection,
    deleteCustomSection,
    showToast,
  } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});
  const [decryptedCreds, setDecryptedCreds] = useState<Record<string, string>>({});
  const [importantNotesModalOpen, setImportantNotesModalOpen] = useState(false);

  // Modals state
  const [editingDomain, setEditingDomain] = useState<DomainItem | null>(null);
  const [emailModal, setEmailModal] = useState<{ isOpen: boolean; account?: BusinessEmailAccount; defaultProvider?: EmailProvider }>({ isOpen: false });
  const [githubModal, setGithubModal] = useState<{ isOpen: boolean; account?: GitHubAccount }>({ isOpen: false });
  const [supabaseModal, setSupabaseModal] = useState<{ isOpen: boolean; account?: SupabaseAccount }>({ isOpen: false });
  const [hostingModal, setHostingModal] = useState<{ isOpen: boolean; account?: HostingAccount }>({ isOpen: false });
  const [customSecModal, setCustomSecModal] = useState<{ isOpen: boolean; section?: CustomSection }>({ isOpen: false });
  const [deleteConfirm, setDeleteConfirm] = useState<{ isOpen: boolean; domainId?: string; domainName?: string }>({ isOpen: false });

  // Toggle reveal password (supports server-side decrypt if enc: prefixed)
  const toggleReveal = async (
    id: string,
    revealMeta?: {
      table: 'domains' | 'domain_emails' | 'domain_github_accounts' | 'domain_supabase_accounts' | 'domain_hosting_accounts';
      recordId: string;
      field: string;
      rawValue?: string;
    }
  ) => {
    const currentlyShown = !!revealedPasswords[id];
    if (!currentlyShown && revealMeta?.rawValue?.startsWith('enc:') && !decryptedCreds[id]) {
      const dec = await dbRevealCredential(revealMeta.table, revealMeta.recordId, revealMeta.field);
      if (dec && !dec.startsWith('enc:')) {
        setDecryptedCreds((prev) => ({ ...prev, [id]: dec }));
      }
    }
    setRevealedPasswords((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const copyToClipboard = (text: string, label: string) => {
    if (!text) {
      showToast('Nothing to copy (field is empty).', 'warning');
      return;
    }
    navigator.clipboard.writeText(text);
    showToast(`${label} copied to clipboard!`, 'success');
  };

  // Filtered domains list
  const filteredDomains = useMemo(() => {
    return domains.filter((d) => {
      const matchSearch =
        d.domainName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        d.projectName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        d.domainProvider.toLowerCase().includes(searchTerm.toLowerCase());
      return matchSearch;
    });
  }, [domains, searchTerm]);

  // Selected domain object
  const currentDomain = useMemo(() => {
    return domains.find((d) => d.id === selectedDomainId) || null;
  }, [domains, selectedDomainId]);

  // Related data for the selected domain
  const domainEmails = useMemo(() => {
    if (!currentDomain) return [];
    return emailAccounts.filter((e) => e.domainId === currentDomain.id);
  }, [emailAccounts, currentDomain]);

  const zohoEmails = useMemo(() => domainEmails.filter((e) => e.provider === 'zoho'), [domainEmails]);
  const googleEmails = useMemo(() => domainEmails.filter((e) => e.provider === 'google'), [domainEmails]);
  const outlookEmails = useMemo(() => domainEmails.filter((e) => e.provider === 'outlook'), [domainEmails]);
  const otherEmails = useMemo(() => domainEmails.filter((e) => e.provider === 'other'), [domainEmails]);

  const domainGithub = useMemo(() => {
    if (!currentDomain) return [];
    return githubAccounts.filter((g) => g.domainId === currentDomain.id);
  }, [githubAccounts, currentDomain]);

  const domainSupabase = useMemo(() => {
    if (!currentDomain) return [];
    return supabaseAccounts.filter((s) => s.domainId === currentDomain.id);
  }, [supabaseAccounts, currentDomain]);

  const domainHosting = useMemo(() => {
    if (!currentDomain) return [];
    return hostingAccounts.filter((h) => h.domainId === currentDomain.id);
  }, [hostingAccounts, currentDomain]);

  const domainCustomSections = useMemo(() => {
    if (!currentDomain) return [];
    return customSections.filter((s) => s.domainId === currentDomain.id);
  }, [customSections, currentDomain]);

  const domainProducts = useMemo(() => {
    if (!currentDomain) return [];
    return products.filter(
      (p) => p.associatedDomainId === currentDomain.id || p.associatedDomainName === currentDomain.domainName
    );
  }, [products, currentDomain]);

  // Quick export domain PDF
  const handleExportDomainPDF = () => {
    if (!currentDomain) return;
    generateHubPDF(
      {
        domains,
        emailAccounts,
        githubAccounts,
        supabaseAccounts,
        hostingAccounts,
        customSections,
        socialAccounts,
        products,
      },
      {
        includeSensitive: false,
        exportType: 'single_domain',
        selectedDomainId: currentDomain.id,
      }
    );
    showToast(`PDF generated for domain ${currentDomain.domainName}`, 'success');
  };

  return (
    <div className="space-y-6">
      {/* ============================================================== */}
      {/* VIEW A: ALL DOMAINS LIST / OVERVIEW (When no domain selected) */}
      {/* ============================================================== */}
      {!currentDomain ? (
        <div className="space-y-6">
          {/* Header Title & Controls */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-dudex-border">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-dudex-primary tracking-tight">
                Domain Management
              </h1>
              <p className="text-xs sm:text-sm text-dudex-muted mt-1">
                Centralized registry for all {domains.length} company domains, business emails, technical accounts & dynamic business services.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  window.location.href = '/create-domain';
                }}
                className="btn-primary text-xs sm:text-sm py-2 px-4 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Create New Domain</span>
              </button>
            </div>
          </div>

          {/* Search bar & quick stats */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-dudex-border shadow-subtle">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-dudex-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by domain, project name, or provider..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-dudex-bg rounded-lg border border-dudex-border focus:outline-none focus:border-dudex-secondary"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs text-dudex-muted px-2">
              <span className="font-semibold text-dudex-primary">{filteredDomains.length}</span> of{' '}
              <span>{domains.length} Domains</span>
            </div>
          </div>

          {/* Domain Cards Grid */}
          {filteredDomains.length === 0 ? (
            <div className="bg-white rounded-xl border border-dudex-border p-12 text-center">
              <Globe className="w-12 h-12 text-dudex-muted mx-auto mb-3 opacity-40" />
              <h3 className="font-semibold text-dudex-primary text-base">No domains found</h3>
              <p className="text-xs text-dudex-muted mt-1 max-w-sm mx-auto">
                No matching company domains match your search query "{searchTerm}". Try a different term or create a new domain.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredDomains.map((dom) => {
                const domEmailCount = emailAccounts.filter((e) => e.domainId === dom.id).length;
                const domHost = hostingAccounts.find((h) => h.domainId === dom.id);
                const domCustomCount = customSections.filter((s) => s.domainId === dom.id).length;

                return (
                  <div
                    key={dom.id}
                    onClick={() => setSelectedDomainId(dom.id)}
                    className="card-dudex card-dudex-interactive p-5 cursor-pointer flex flex-col justify-between group"
                  >
                    <div>
                      {/* Top Header of Card */}
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-10 h-10 rounded-lg bg-dudex-bg border border-dudex-border flex items-center justify-center text-dudex-primary group-hover:bg-[#5B3828] group-hover:text-white transition-colors">
                            <Globe className="w-5 h-5" />
                          </div>
                          <div>
                            <h3 className="font-bold text-base text-dudex-primary group-hover:text-dudex-secondary transition-colors">
                              {dom.projectName}
                            </h3>
                            <span className="font-mono text-xs text-dudex-secondary font-medium">
                              {dom.domainName}
                            </span>
                          </div>
                        </div>

                        <span
                          className={`text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full ${
                            dom.status === 'active'
                              ? 'bg-emerald-100 text-emerald-800'
                              : dom.status === 'expiring_soon'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-dudex-beige text-dudex-primary'
                          }`}
                        >
                          {dom.status === 'needs_verification' ? 'Pending Verify' : dom.status}
                        </span>
                      </div>

                      {/* Domain Metadata Rows */}
                      <div className="space-y-2 my-4 pt-3 border-t border-dudex-border/60 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-dudex-muted">Domain Provider:</span>
                          <span className="font-semibold text-dudex-text">
                            {dom.domainProvider}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-dudex-muted">Business Emails:</span>
                          <span className="font-semibold text-dudex-primary bg-dudex-bg px-2 py-0.5 rounded border border-dudex-border">
                            {domEmailCount} account{domEmailCount !== 1 ? 's' : ''}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-dudex-muted">Hosting Provider:</span>
                          <span className="font-semibold text-dudex-text">
                            {domHost ? `${domHost.provider}` : 'Not added'}
                          </span>
                        </div>
                        {domCustomCount > 0 && (
                          <div className="flex items-center justify-between">
                            <span className="text-dudex-muted">Custom Portals:</span>
                            <span className="text-[11px] font-medium text-dudex-secondary">
                              {domCustomCount} section{domCustomCount !== 1 ? 's' : ''}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Bottom Action Hint */}
                    <div className="pt-3 border-t border-dudex-border/60 flex items-center justify-between text-xs">
                      <span className="text-dudex-muted font-medium text-[11px]">
                        Purchased via: {dom.purchaseEmail || 'Not added'}
                      </span>
                      <span className="text-dudex-primary font-semibold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                        View Details →
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* ============================================================== */
        /* VIEW B: SINGLE DOMAIN COMPLETE INFORMATION (STRICT ORDER)       */
        /* 1. Registration Details                                        */
        /* 2. Business Email Accounts (Zoho, Google, Outlook, Other)      */
        /* 3. Development & Website Accounts (GitHub, Supabase, Hosting)  */
        /* 4. Other Information & Additional Services (Dynamic)           */
        /* ============================================================== */
        <div className="space-y-8 animate-in fade-in duration-150">
          {/* Top Sticky Breadcrumb / Action Header */}
          <div className="bg-white p-4 sm:p-5 rounded-xl border border-dudex-border shadow-subtle flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSelectedDomainId(null)}
                className="btn-secondary text-xs sm:text-sm py-2 px-3"
                title="Return to all domains list"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to All Domains</span>
              </button>

              <div className="border-l border-dudex-border pl-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-lg sm:text-2xl font-bold text-dudex-primary tracking-tight">
                    {currentDomain.projectName}
                  </h1>
                  <span className="text-xs font-mono text-dudex-secondary bg-dudex-bg px-2 py-0.5 rounded border border-dudex-border break-all">
                    {currentDomain.domainName}
                  </span>
                </div>
                <span className="text-xs text-dudex-muted">
                  Managed under DudeX Innovations • All information in single unified view
                </span>
              </div>
            </div>

            {/* Quick Actions Header */}
            <div className="flex flex-wrap items-center gap-2 shrink-0 w-full md:w-auto justify-end">
              <button
                onClick={handleExportDomainPDF}
                className="btn-secondary text-xs py-2 px-3"
                title="Download single domain summary PDF"
              >
                <FileDown className="w-4 h-4" />
                <span className="hidden sm:inline">Export PDF</span>
              </button>

              <button
                onClick={() => setEditingDomain(currentDomain)}
                className="btn-secondary text-xs py-2 px-3 text-dudex-primary"
                title="Edit domain registration details"
              >
                <Edit2 className="w-4 h-4" />
                <span>Edit Domain</span>
              </button>

              <button
                onClick={() =>
                  setDeleteConfirm({
                    isOpen: true,
                    domainId: currentDomain.id,
                    domainName: currentDomain.domainName,
                  })
                }
                className="p-2 rounded-lg text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 transition-colors"
                title="Delete Domain"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* ============================================================== */}
          {/* SECTION 1: DOMAIN NAME AND REGISTRATION DETAILS                */}
          {/* ============================================================== */}
          <section className="card-dudex overflow-hidden">
            <div className="p-4 sm:p-5 bg-dudex-bg border-b border-dudex-border flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-full bg-[#5B3828] text-white flex items-center justify-center text-xs font-bold">
                  1
                </span>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-dudex-primary">
                    Domain Name and Registration Details
                  </h2>
                  <p className="text-xs text-dudex-muted">
                    Official registrar credentials, purchase dates, auto-renew status & administrative logins
                  </p>
                </div>
              </div>

              <button
                onClick={() => setEditingDomain(currentDomain)}
                className="btn-secondary text-xs py-1.5 px-3"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Edit Details</span>
              </button>
            </div>

            <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div>
                <label className="text-[11px] font-semibold text-dudex-muted uppercase tracking-wider block mb-1">
                  Project Name
                </label>
                <p className="text-sm font-semibold text-dudex-text">
                  {currentDomain.projectName || 'Not added'}
                </p>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-dudex-muted uppercase tracking-wider block mb-1">
                  Domain Name
                </label>
                <div className="flex items-center gap-2">
                  <a
                    href={`https://${currentDomain.domainName}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-semibold text-dudex-primary hover:underline flex items-center gap-1 font-mono"
                  >
                    {currentDomain.domainName}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <button
                    onClick={() => copyToClipboard(currentDomain.domainName, 'Domain Name')}
                    className="text-gray-400 hover:text-dudex-primary p-0.5"
                    title="Copy Domain"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-dudex-muted uppercase tracking-wider block mb-1">
                  Domain Provider / Registrar
                </label>
                <p className="text-sm font-semibold text-dudex-text">
                  {currentDomain.domainProvider || 'Not added'}
                  {currentDomain.customProviderName ? ` (${currentDomain.customProviderName})` : ''}
                </p>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-dudex-muted uppercase tracking-wider block mb-1">
                  Purchase Email ID
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-dudex-text font-medium">
                    {currentDomain.purchaseEmail || 'Not added'}
                  </span>
                  {currentDomain.purchaseEmail && (
                    <button
                      onClick={() => copyToClipboard(currentDomain.purchaseEmail, 'Purchase Email')}
                      className="text-gray-400 hover:text-dudex-primary p-0.5"
                      title="Copy Email"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-dudex-muted uppercase tracking-wider block mb-1">
                  Purchase Date
                </label>
                <p className="text-sm text-dudex-text">
                  {currentDomain.purchaseDate || 'Not added'}
                </p>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-dudex-muted uppercase tracking-wider block mb-1">
                  Expiry / Renewal Date
                </label>
                <p className="text-sm text-dudex-text font-medium">
                  {currentDomain.renewalDate || currentDomain.expiryDate || 'Not added'}
                </p>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-dudex-muted uppercase tracking-wider block mb-1">
                  Purchase Amount
                </label>
                <p className="text-sm text-dudex-text">
                  {currentDomain.purchaseAmount
                    ? `${currentDomain.currency || 'INR'} ${currentDomain.purchaseAmount.toLocaleString()}`
                    : 'Not added'}
                </p>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-dudex-muted uppercase tracking-wider block mb-1">
                  Auto-Renew Status
                </label>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                    currentDomain.autoRenew
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {currentDomain.autoRenew ? 'Auto-Renew ON' : 'Manual Renewal'}
                </span>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-dudex-muted uppercase tracking-wider block mb-1">
                  Registrar Login URL
                </label>
                {currentDomain.loginUrl ? (
                  <a
                    href={currentDomain.loginUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-dudex-primary hover:underline flex items-center gap-1 font-mono truncate max-w-xs"
                  >
                    {currentDomain.loginUrl}
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                ) : (
                  <p className="text-sm text-dudex-muted">Not added</p>
                )}
              </div>

              {/* Credentials sub-box */}
              <div className="md:col-span-2 lg:col-span-3 bg-dudex-bg/60 p-4 rounded-lg border border-dudex-border grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-semibold text-dudex-muted uppercase tracking-wider block mb-1">
                    Provider Username / Customer ID
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-mono text-dudex-text">
                      {currentDomain.providerUsername || 'Not added'}
                    </span>
                    {currentDomain.providerUsername && (
                      <button
                        onClick={() => copyToClipboard(currentDomain.providerUsername!, 'Username')}
                        className="text-gray-400 hover:text-dudex-primary p-0.5"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-dudex-muted uppercase tracking-wider block mb-1">
                    Provider Password
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-mono text-dudex-text">
                      {revealedPasswords[`dom-${currentDomain.id}`]
                        ? currentDomain.providerPassword || 'Not added'
                        : currentDomain.providerPassword
                        ? '••••••••••••'
                        : 'Not added'}
                    </span>
                    {currentDomain.providerPassword && (
                      <>
                        <button
                          onClick={() => toggleReveal(`dom-${currentDomain.id}`)}
                          className="text-gray-400 hover:text-dudex-primary p-0.5"
                          title="Reveal / Hide Password"
                        >
                          {revealedPasswords[`dom-${currentDomain.id}`] ? (
                            <Eye className="w-3.5 h-3.5 text-dudex-secondary" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          onClick={() => copyToClipboard(currentDomain.providerPassword!, 'Password')}
                          className="text-gray-400 hover:text-dudex-primary p-0.5"
                          title="Copy Password"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {currentDomain.notes && (
                  <div className="sm:col-span-2 pt-2 border-t border-dudex-border/50">
                    <span className="text-[11px] font-semibold text-dudex-muted uppercase tracking-wider block mb-1">
                      Registration Notes
                    </span>
                    <p className="text-xs text-dudex-text leading-relaxed">
                      {currentDomain.notes}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* ============================================================== */}
          {/* SECTION 2: BUSINESS EMAIL ACCOUNTS (Zoho, Google, Outlook, Other)*/}
          {/* ============================================================== */}
          <section className="card-dudex overflow-hidden">
            <div className="p-4 sm:p-5 bg-dudex-bg border-b border-dudex-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-full bg-[#5B3828] text-white flex items-center justify-center text-xs font-bold">
                  2
                </span>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-dudex-primary">
                    Business Email Accounts
                  </h2>
                  <p className="text-xs text-dudex-muted">
                    Zoho Mail, Google / Gmail, and custom business mailboxes (Never merged across providers)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setEmailModal({ isOpen: true, defaultProvider: 'zoho' })}
                  className="btn-primary text-xs py-1.5 px-3"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Email Account</span>
                </button>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-6">
              {domainEmails.length === 0 ? (
                <div className="py-8 text-center bg-dudex-bg/40 rounded-xl border border-dashed border-dudex-border">
                  <Mail className="w-10 h-10 text-dudex-muted mx-auto mb-2 opacity-50" />
                  <p className="text-sm font-semibold text-dudex-primary">No email accounts added</p>
                  <p className="text-xs text-dudex-muted mt-1 mb-4">
                    Add Zoho, Google/Gmail or Outlook business email accounts under this domain.
                  </p>
                  <button
                    onClick={() => setEmailModal({ isOpen: true, defaultProvider: 'zoho' })}
                    className="btn-secondary text-xs py-1.5 px-3"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add First Email Account</span>
                  </button>
                </div>
              ) : (
                <>
                  {/* Subsection 2.1: Zoho Mail Accounts */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-amber-600"></span>
                        <h3 className="text-sm font-bold text-dudex-primary">
                          Zoho Mail Accounts ({zohoEmails.length})
                        </h3>
                      </div>
                      <button
                        onClick={() => setEmailModal({ isOpen: true, defaultProvider: 'zoho' })}
                        className="text-xs text-dudex-secondary hover:underline flex items-center gap-1 font-medium"
                      >
                        <Plus className="w-3 h-3" /> Add Zoho Account
                      </button>
                    </div>

                    {zohoEmails.length === 0 ? (
                      <p className="text-xs text-dudex-muted italic pl-4">
                        No Zoho Mail accounts configured for this domain.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {zohoEmails.map((acc, idx) => (
                          <EmailAccountCard
                            key={acc.id}
                            account={acc}
                            index={idx}
                            isRevealed={!!revealedPasswords[`email-${acc.id}`]}
                            decryptedPassword={decryptedCreds[`email-${acc.id}`]}
                            onToggleReveal={() =>
                              toggleReveal(`email-${acc.id}`, {
                                table: 'domain_emails',
                                recordId: acc.id,
                                field: 'password',
                                rawValue: acc.password,
                              })
                            }
                            onCopy={copyToClipboard}
                            onEdit={() => setEmailModal({ isOpen: true, account: acc })}
                            onDelete={() => deleteEmailAccount(acc.id)}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Subsection 2.2: Google / Gmail Accounts */}
                  <div className="space-y-3 pt-4 border-t border-dudex-border/60">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                        <h3 className="text-sm font-bold text-dudex-primary">
                          Google / Gmail Accounts ({googleEmails.length})
                        </h3>
                      </div>
                      <button
                        onClick={() => setEmailModal({ isOpen: true, defaultProvider: 'google' })}
                        className="text-xs text-dudex-secondary hover:underline flex items-center gap-1 font-medium"
                      >
                        <Plus className="w-3 h-3" /> Add Google Account
                      </button>
                    </div>

                    {googleEmails.length === 0 ? (
                      <p className="text-xs text-dudex-muted italic pl-4">
                        No Google/Gmail accounts configured for this domain.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {googleEmails.map((acc, idx) => (
                          <EmailAccountCard
                            key={acc.id}
                            account={acc}
                            index={idx}
                            isRevealed={!!revealedPasswords[`email-${acc.id}`]}
                            decryptedPassword={decryptedCreds[`email-${acc.id}`]}
                            onToggleReveal={() =>
                              toggleReveal(`email-${acc.id}`, {
                                table: 'domain_emails',
                                recordId: acc.id,
                                field: 'password',
                                rawValue: acc.password,
                              })
                            }
                            onCopy={copyToClipboard}
                            onEdit={() => setEmailModal({ isOpen: true, account: acc })}
                            onDelete={() => deleteEmailAccount(acc.id)}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Subsection 2.3: Outlook & Other Providers */}
                  {(outlookEmails.length > 0 || otherEmails.length > 0) && (
                    <div className="space-y-3 pt-4 border-t border-dudex-border/60">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-purple-600"></span>
                        <h3 className="text-sm font-bold text-dudex-primary">
                          Other Email Accounts ({outlookEmails.length + otherEmails.length})
                        </h3>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {[...outlookEmails, ...otherEmails].map((acc, idx) => (
                          <EmailAccountCard
                            key={acc.id}
                            account={acc}
                            index={idx}
                            isRevealed={!!revealedPasswords[`email-${acc.id}`]}
                            decryptedPassword={decryptedCreds[`email-${acc.id}`]}
                            onToggleReveal={() =>
                              toggleReveal(`email-${acc.id}`, {
                                table: 'domain_emails',
                                recordId: acc.id,
                                field: 'password',
                                rawValue: acc.password,
                              })
                            }
                            onCopy={copyToClipboard}
                            onEdit={() => setEmailModal({ isOpen: true, account: acc })}
                            onDelete={() => deleteEmailAccount(acc.id)}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </section>

          {/* ============================================================== */}
          {/* SECTION 3: DEVELOPMENT AND WEBSITE ACCOUNTS                     */}
          {/* 3.A GitHub | 3.B Supabase | 3.C Website Hosting                 */}
          {/* ============================================================== */}
          <section className="card-dudex overflow-hidden">
            <div className="p-4 sm:p-5 bg-dudex-bg border-b border-dudex-border flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-full bg-[#5B3828] text-white flex items-center justify-center text-xs font-bold">
                  3
                </span>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-dudex-primary">
                    Development & Website Accounts
                  </h2>
                  <p className="text-xs text-dudex-muted">
                    Source code repositories, database clusters & cloud website hosting infrastructure
                  </p>
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-6">
              {/* 3.A GitHub Sub-card */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Code className="w-4 h-4 text-dudex-primary" />
                    <h3 className="text-sm font-bold text-dudex-primary">
                      A. GitHub / Website Code Accounts ({domainGithub.length})
                    </h3>
                  </div>
                  <button
                    onClick={() => setGithubModal({ isOpen: true })}
                    className="btn-secondary text-xs py-1 px-2.5"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add GitHub Account</span>
                  </button>
                </div>

                {domainGithub.length === 0 ? (
                  <p className="text-xs text-dudex-muted italic pl-4">
                    No GitHub repository accounts registered for this domain.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {domainGithub.map((gh) => (
                      <div
                        key={gh.id}
                        className="p-4 rounded-xl border border-dudex-border bg-white shadow-subtle space-y-3"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <span className="font-bold text-sm text-dudex-primary">
                              {gh.accountName || 'GitHub Account'}
                            </span>
                            <span className="text-xs text-dudex-muted block font-mono">
                              User: {gh.username || 'Not set'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => setGithubModal({ isOpen: true, account: gh })}
                              className="p-1 text-gray-400 hover:text-dudex-primary"
                              title="Edit"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => deleteGitHubAccount(gh.id)}
                              className="p-1 text-gray-400 hover:text-red-600"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-dudex-muted">Login Email:</span>
                            <span className="font-medium text-dudex-text">{gh.loginEmail || 'Not set'}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-dudex-muted">Repository:</span>
                            {gh.repoUrl ? (
                              <a
                                href={gh.repoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-dudex-primary hover:underline flex items-center gap-1 font-mono font-medium truncate max-w-[180px]"
                              >
                                {gh.repoName || gh.repoUrl}
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </a>
                            ) : (
                              <span className="text-dudex-text font-mono">{gh.repoName || 'Not set'}</span>
                            )}
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-dudex-muted">Secret / Token:</span>
                            <div className="flex items-center gap-1 font-mono">
                              <span>
                                {revealedPasswords[`gh-${gh.id}`]
                                  ? gh.passwordOrSecret || 'Not set'
                                  : gh.passwordOrSecret
                                  ? '••••••••••••'
                                  : 'Not set'}
                              </span>
                              {gh.passwordOrSecret && (
                                <button
                                  onClick={() => toggleReveal(`gh-${gh.id}`)}
                                  className="text-gray-400 hover:text-dudex-primary p-0.5"
                                >
                                  {revealedPasswords[`gh-${gh.id}`] ? (
                                    <Eye className="w-3 h-3 text-dudex-secondary" />
                                  ) : (
                                    <EyeOff className="w-3 h-3" />
                                  )}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 3.B Supabase Sub-card */}
              <div className="space-y-3 pt-4 border-t border-dudex-border/60">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Database className="w-4 h-4 text-emerald-700" />
                    <h3 className="text-sm font-bold text-dudex-primary">
                      B. Supabase Accounts ({domainSupabase.length})
                    </h3>
                  </div>
                  <button
                    onClick={() => setSupabaseModal({ isOpen: true })}
                    className="btn-secondary text-xs py-1 px-2.5"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Supabase Account</span>
                  </button>
                </div>

                {domainSupabase.length === 0 ? (
                  <p className="text-xs text-dudex-muted italic pl-4">
                    No Supabase database projects linked to this domain.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {domainSupabase.map((sb) => (
                      <div
                        key={sb.id}
                        className="p-4 rounded-xl border border-dudex-border bg-white shadow-subtle space-y-3"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <span className="font-bold text-sm text-dudex-primary">
                              {sb.projectName || 'Supabase Project'}
                            </span>
                            <span className="text-xs text-dudex-muted block font-mono">
                              Ref: {sb.projectRefId || 'Not set'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => setSupabaseModal({ isOpen: true, account: sb })}
                              className="p-1 text-gray-400 hover:text-dudex-primary"
                              title="Edit"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => deleteSupabaseAccount(sb.id)}
                              className="p-1 text-gray-400 hover:text-red-600"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-dudex-muted">Login Email:</span>
                            <span className="font-medium text-dudex-text">{sb.loginEmail || 'Not set'}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-dudex-muted">Password ({sb.passwordType || 'Database Password'}):</span>
                            <div className="flex items-center gap-1 font-mono">
                              <span>
                                {revealedPasswords[`sb-${sb.id}`]
                                  ? sb.password || 'Not set'
                                  : sb.password
                                  ? '••••••••••••'
                                  : 'Not set'}
                              </span>
                              {sb.password && (
                                <>
                                  <button
                                    onClick={() => toggleReveal(`sb-${sb.id}`)}
                                    className="text-gray-400 hover:text-dudex-primary p-0.5"
                                    title="Reveal / Hide Password"
                                  >
                                    {revealedPasswords[`sb-${sb.id}`] ? (
                                      <Eye className="w-3 h-3 text-dudex-secondary" />
                                    ) : (
                                      <EyeOff className="w-3 h-3" />
                                    )}
                                  </button>
                                  <button
                                    onClick={() => copyToClipboard(sb.password!, 'Supabase Password')}
                                    className="text-gray-400 hover:text-dudex-primary p-0.5"
                                    title="Copy Password"
                                  >
                                    <Copy className="w-3 h-3" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-dudex-muted">Dashboard URL:</span>
                            {sb.dashboardUrl ? (
                              <a
                                href={sb.dashboardUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-dudex-primary hover:underline flex items-center gap-1 font-mono font-medium truncate max-w-[180px]"
                              >
                                {sb.dashboardUrl}
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </a>
                            ) : (
                              <span className="text-dudex-muted">Not set</span>
                            )}
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-dudex-muted">Anon Public Key:</span>
                            <span className="font-mono text-gray-500">
                              {sb.publishableKey ? '••••••••••••' : 'Not set'}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 3.C Website Hosting Sub-card */}
              <div className="space-y-3 pt-4 border-t border-dudex-border/60">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Server className="w-4 h-4 text-dudex-secondary" />
                    <h3 className="text-sm font-bold text-dudex-primary">
                      C. Website Hosting Accounts ({domainHosting.length})
                    </h3>
                  </div>
                  <button
                    onClick={() => setHostingModal({ isOpen: true })}
                    className="btn-secondary text-xs py-1 px-2.5"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Hosting Account</span>
                  </button>
                </div>

                {domainHosting.length === 0 ? (
                  <p className="text-xs text-dudex-muted italic pl-4">
                    No hosting providers configured for this domain.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {domainHosting.map((host) => (
                      <div
                        key={host.id}
                        className="p-4 rounded-xl border border-dudex-border bg-white shadow-subtle space-y-3"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-dudex-primary">
                              {host.provider}
                            </span>
                            <span className="text-[10px] bg-dudex-bg px-2 py-0.5 rounded font-medium border border-dudex-border">
                              {host.hostingPlan || 'Cloud'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => setHostingModal({ isOpen: true, account: host })}
                              className="p-1 text-gray-400 hover:text-dudex-primary"
                              title="Edit"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => deleteHostingAccount(host.id)}
                              className="p-1 text-gray-400 hover:text-red-600"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-dudex-muted">Account Email:</span>
                            <span className="font-medium text-dudex-text">{host.accountEmail || 'Not set'}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-dudex-muted">Password ({host.passwordType || 'Account Password'}):</span>
                            <div className="flex items-center gap-1 font-mono">
                              <span>
                                {revealedPasswords[`host-${host.id}`]
                                  ? host.password || 'Not set'
                                  : host.password
                                  ? '••••••••••••'
                                  : 'Not set'}
                              </span>
                              {host.password && (
                                <>
                                  <button
                                    onClick={() => toggleReveal(`host-${host.id}`)}
                                    className="text-gray-400 hover:text-dudex-primary p-0.5"
                                    title="Reveal / Hide Password"
                                  >
                                    {revealedPasswords[`host-${host.id}`] ? (
                                      <Eye className="w-3 h-3 text-dudex-secondary" />
                                    ) : (
                                      <EyeOff className="w-3 h-3" />
                                    )}
                                  </button>
                                  <button
                                    onClick={() => copyToClipboard(host.password!, 'Hosting Password')}
                                    className="text-gray-400 hover:text-dudex-primary p-0.5"
                                    title="Copy Password"
                                  >
                                    <Copy className="w-3 h-3" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-dudex-muted">Website URL:</span>
                            {host.websiteUrl ? (
                              <a
                                href={host.websiteUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-dudex-primary hover:underline flex items-center gap-1 font-mono font-medium truncate max-w-[180px]"
                              >
                                {host.websiteUrl}
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </a>
                            ) : (
                              <span className="text-dudex-muted">Not set</span>
                            )}
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-dudex-muted">Deployment Status:</span>
                            <span className="text-emerald-700 font-semibold">{host.deploymentStatus}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* ============================================================== */}
          {/* SECTION 4: OTHER INFORMATION AND ADDITIONAL SERVICES (DYNAMIC) */}
          {/* ============================================================== */}
          <section className="card-dudex overflow-hidden">
            <div className="p-4 sm:p-5 bg-dudex-bg border-b border-dudex-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-full bg-[#5B3828] text-white flex items-center justify-center text-xs font-bold">
                  4
                </span>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-dudex-primary">
                    Other Information and Additional Services
                  </h2>
                  <p className="text-xs text-dudex-muted">
                    Dynamic sections for Payment Gateways, Import & Export Portals, Certificates & Custom Services
                  </p>
                </div>
              </div>

              <button
                onClick={() => setCustomSecModal({ isOpen: true })}
                className="btn-primary text-xs py-1.5 px-3"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Custom Information</span>
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-6">
              {domainCustomSections.length === 0 ? (
                <div className="py-8 text-center bg-dudex-bg/40 rounded-xl border border-dashed border-dudex-border">
                  <Layers className="w-10 h-10 text-dudex-muted mx-auto mb-2 opacity-50" />
                  <p className="text-sm font-semibold text-dudex-primary">No custom business sections</p>
                  <p className="text-xs text-dudex-muted mt-1 mb-4">
                    Add custom services like PhonePe Gateway, DGFT Import & Export Certificate, or API keys.
                  </p>
                  <button
                    onClick={() => setCustomSecModal({ isOpen: true })}
                    className="btn-secondary text-xs py-1.5 px-3"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create Custom Section</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  {domainCustomSections.map((sec) => (
                    <div
                      key={sec.id}
                      className="p-5 rounded-xl border border-dudex-border bg-white shadow-subtle space-y-4"
                    >
                      <div className="flex items-start justify-between pb-3 border-b border-dudex-border">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold text-base text-dudex-primary">{sec.title}</h3>
                            {sec.serviceName && (
                              <span className="text-xs text-dudex-secondary font-medium bg-dudex-bg px-2 py-0.5 rounded border border-dudex-border">
                                {sec.serviceName}
                              </span>
                            )}
                          </div>
                          {sec.notes && <p className="text-xs text-dudex-muted mt-1">{sec.notes}</p>}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setCustomSecModal({ isOpen: true, section: sec })}
                            className="p-1.5 text-gray-400 hover:text-dudex-primary rounded"
                            title="Edit Section"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => deleteCustomSection(sec.id)}
                            className="p-1.5 text-gray-400 hover:text-red-600 rounded"
                            title="Delete Section"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Custom Fields Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                        {sec.fields.map((f) => (
                          <div key={f.id} className="bg-dudex-bg/60 p-3 rounded-lg border border-dudex-border">
                            <span className="text-[10px] uppercase font-bold text-dudex-muted tracking-wider block mb-1">
                              {f.label}
                            </span>
                            <div className="flex items-center justify-between gap-1 text-xs">
                              <span className="font-semibold text-dudex-text font-mono truncate">
                                {f.type === 'password'
                                  ? revealedPasswords[`cf-${f.id}`]
                                    ? f.value || 'Not set'
                                    : '••••••••••••'
                                  : f.value || 'Not added'}
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                {f.type === 'password' && (
                                  <button
                                    onClick={() => toggleReveal(`cf-${f.id}`)}
                                    className="text-gray-400 hover:text-dudex-primary p-0.5"
                                  >
                                    {revealedPasswords[`cf-${f.id}`] ? (
                                      <Eye className="w-3.5 h-3.5 text-dudex-secondary" />
                                    ) : (
                                      <EyeOff className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                )}
                                {f.value && (
                                  <button
                                    onClick={() => copyToClipboard(f.value, f.label)}
                                    className="text-gray-400 hover:text-dudex-primary p-0.5"
                                  >
                                    <Copy className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {sec.documentAttachmentName && (
                        <div className="flex items-center gap-2 text-xs text-dudex-secondary bg-dudex-bg p-2.5 rounded-lg border border-dudex-border">
                          <FileText className="w-4 h-4" />
                          <span>Supporting Document: <strong>{sec.documentAttachmentName}</strong></span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* ============================================================== */}
          {/* SECTION 5: IMPORTANT NOTES                                     */}
          {/* ============================================================== */}
          <section className="card-dudex overflow-hidden">
            <div className="p-4 sm:p-5 bg-dudex-bg border-b border-dudex-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-full bg-[#5B3828] text-white flex items-center justify-center text-xs font-bold shrink-0">
                  5
                </span>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-dudex-primary">
                    Important Notes
                  </h2>
                  <p className="text-xs text-dudex-muted">
                    Important operational reminders, billing guidelines & line-by-line documentation
                  </p>
                </div>
              </div>

              <button
                onClick={() => setImportantNotesModalOpen(true)}
                className="btn-secondary text-xs py-1.5 px-3 self-start sm:self-center shrink-0"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>{currentDomain.importantNotes ? 'Edit Important Notes' : 'Add Important Notes'}</span>
              </button>
            </div>

            <div className="p-5 sm:p-6">
              {currentDomain.importantNotes && currentDomain.importantNotes.trim() ? (
                <div className="p-4 rounded-xl bg-dudex-bg/60 dark:bg-[#1E1510]/80 border border-dudex-border dark:border-[#3D2D24] space-y-2">
                  {currentDomain.importantNotes.split('\n').map((line, lIdx) => {
                    const trimmed = line.trim();
                    if (!trimmed) return <div key={lIdx} className="h-1" />;
                    return (
                      <p key={lIdx} className="text-xs sm:text-sm text-dudex-text dark:text-[#EDE3D9] leading-relaxed break-words">
                        {trimmed}
                      </p>
                    );
                  })}
                </div>
              ) : (
                <div className="py-8 text-center bg-dudex-bg/40 rounded-xl border border-dashed border-dudex-border">
                  <FileText className="w-9 h-9 text-dudex-muted mx-auto mb-2 opacity-50" />
                  <p className="text-sm font-semibold text-dudex-primary">No important notes added</p>
                  <p className="text-xs text-dudex-muted mt-1 mb-4">
                    Add line-by-line reminders, renewal instructions, or important domain descriptions.
                  </p>
                  <button
                    onClick={() => setImportantNotesModalOpen(true)}
                    className="btn-secondary text-xs py-1.5 px-3"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Important Notes</span>
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* ============================================================== */}
          {/* SECTION 6: RELATED CLIENT PRODUCT SUBSCRIPTIONS                */}
          {/* ============================================================== */}
          {domainProducts.length > 0 && (
            <section className="card-dudex overflow-hidden">
              <div className="p-4 sm:p-5 bg-dudex-bg border-b border-dudex-border flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <CreditCard className="w-5 h-5 text-dudex-primary" />
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-dudex-primary">
                      Linked Client Product Subscriptions ({domainProducts.length})
                    </h2>
                    <p className="text-xs text-dudex-muted">
                      Recurring revenue contracts running on this domain infrastructure
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                {domainProducts.map((p) => (
                  <div
                    key={p.id}
                    className="p-4 rounded-xl border border-dudex-border bg-white shadow-subtle space-y-2 text-xs"
                  >
                    <div className="flex items-start justify-between">
                      <span className="font-bold text-sm text-dudex-primary">{p.name}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        {p.paymentStatus}
                      </span>
                    </div>
                    <div className="text-dudex-muted">
                      Client: <strong className="text-dudex-text">{p.customer.name}</strong> ({p.customer.email})
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-dudex-border/60">
                      <span className="font-bold text-dudex-primary text-sm">
                        ₹{p.subscriptionAmount.toLocaleString()} / {p.billingFrequency}
                      </span>
                      <span className="text-dudex-secondary font-medium">
                        Next Due: {p.renewalDate}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 1: EDIT DOMAIN REGISTRATION                              */}
      {/* ============================================================== */}
      {editingDomain && (
        <EditDomainModal
          domain={editingDomain}
          onClose={() => setEditingDomain(null)}
          onSave={(updates) => {
            updateDomain(editingDomain.id, updates);
            setEditingDomain(null);
          }}
        />
      )}

      {/* ============================================================== */}
      {/* MODAL 1B: EDIT SECTION 5 IMPORTANT NOTES                       */}
      {/* ============================================================== */}
      {importantNotesModalOpen && currentDomain && (
        <ImportantNotesModal
          initialNotes={currentDomain.importantNotes || ''}
          domainName={currentDomain.domainName}
          onClose={() => setImportantNotesModalOpen(false)}
          onSave={(notesText) => {
            updateDomain(currentDomain.id, { importantNotes: notesText.trim() || undefined });
            setImportantNotesModalOpen(false);
          }}
        />
      )}

      {/* ============================================================== */}
      {/* MODAL 2: ADD / EDIT BUSINESS EMAIL ACCOUNT                     */}
      {/* ============================================================== */}
      {emailModal.isOpen && currentDomain && (
        <EmailAccountModal
          domainId={currentDomain.id}
          account={emailModal.account}
          defaultProvider={emailModal.defaultProvider}
          onClose={() => setEmailModal({ isOpen: false })}
          onSave={(accountData) => {
            if (emailModal.account) {
              updateEmailAccount(emailModal.account.id, accountData);
            } else {
              addEmailAccount({ ...accountData, domainId: currentDomain.id });
            }
            setEmailModal({ isOpen: false });
          }}
        />
      )}

      {/* ============================================================== */}
      {/* MODAL 3: ADD / EDIT GITHUB ACCOUNT                             */}
      {/* ============================================================== */}
      {githubModal.isOpen && currentDomain && (
        <GitHubModal
          domainId={currentDomain.id}
          account={githubModal.account}
          onClose={() => setGithubModal({ isOpen: false })}
          onSave={(data) => {
            if (githubModal.account) {
              updateGitHubAccount(githubModal.account.id, data);
            } else {
              addGitHubAccount({ ...data, domainId: currentDomain.id });
            }
            setGithubModal({ isOpen: false });
          }}
        />
      )}

      {/* ============================================================== */}
      {/* MODAL 4: ADD / EDIT SUPABASE ACCOUNT                           */}
      {/* ============================================================== */}
      {supabaseModal.isOpen && currentDomain && (
        <SupabaseModal
          domainId={currentDomain.id}
          account={supabaseModal.account}
          onClose={() => setSupabaseModal({ isOpen: false })}
          onSave={(data) => {
            if (supabaseModal.account) {
              updateSupabaseAccount(supabaseModal.account.id, data);
            } else {
              addSupabaseAccount({ ...data, domainId: currentDomain.id });
            }
            setSupabaseModal({ isOpen: false });
          }}
        />
      )}

      {/* ============================================================== */}
      {/* MODAL 5: ADD / EDIT HOSTING ACCOUNT                            */}
      {/* ============================================================== */}
      {hostingModal.isOpen && currentDomain && (
        <HostingModal
          domainId={currentDomain.id}
          account={hostingModal.account}
          onClose={() => setHostingModal({ isOpen: false })}
          onSave={(data) => {
            if (hostingModal.account) {
              updateHostingAccount(hostingModal.account.id, data);
            } else {
              addHostingAccount({ ...data, domainId: currentDomain.id });
            }
            setHostingModal({ isOpen: false });
          }}
        />
      )}

      {/* ============================================================== */}
      {/* MODAL 6: ADD / EDIT CUSTOM DYNAMIC SECTION                     */}
      {/* ============================================================== */}
      {customSecModal.isOpen && currentDomain && (
        <CustomSectionModal
          domainId={currentDomain.id}
          section={customSecModal.section}
          onClose={() => setCustomSecModal({ isOpen: false })}
          onSave={(data) => {
            if (customSecModal.section) {
              updateCustomSection(customSecModal.section.id, data);
            } else {
              addCustomSection({ ...data, domainId: currentDomain.id });
            }
            setCustomSecModal({ isOpen: false });
          }}
        />
      )}

      {/* ============================================================== */}
      {/* CONFIRM DELETE DIALOG                                         */}
      {/* ============================================================== */}
      {deleteConfirm.isOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-elevated border border-dudex-border space-y-4">
            <div className="flex items-center gap-3 text-red-600">
              <AlertCircle className="w-6 h-6" />
              <h3 className="font-bold text-lg text-dudex-primary">Delete Domain?</h3>
            </div>
            <p className="text-xs text-dudex-muted leading-relaxed">
              Are you sure you want to delete domain <strong>{deleteConfirm.domainName}</strong>? All associated business emails, GitHub, Supabase, hosting and custom section records will be permanently removed.
            </p>
            <div className="flex items-center justify-end gap-3 pt-3">
              <button
                onClick={() => setDeleteConfirm({ isOpen: false })}
                className="btn-secondary text-xs py-2 px-4"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (deleteConfirm.domainId) {
                    deleteDomain(deleteConfirm.domainId);
                  }
                  setDeleteConfirm({ isOpen: false });
                }}
                className="btn-primary bg-red-600 hover:bg-red-700 text-xs py-2 px-4 text-white"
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

// ====================================================================
// SUB-COMPONENT: EMAIL ACCOUNT CARD
// ====================================================================
interface EmailAccountCardProps {
  account: BusinessEmailAccount;
  index: number;
  isRevealed: boolean;
  decryptedPassword?: string;
  onToggleReveal: () => void;
  onCopy: (text: string, label: string) => void;
  onEdit: () => void;
  onDelete: () => void;
}

const EmailAccountCard: React.FC<EmailAccountCardProps> = ({
  account,
  index,
  isRevealed,
  decryptedPassword,
  onToggleReveal,
  onCopy,
  onEdit,
  onDelete,
}) => {
  const effectivePassword = decryptedPassword || account.password;
  return (
    <div className="p-4 rounded-xl border border-dudex-border bg-white shadow-subtle space-y-3">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-dudex-primary">
              Account #{index + 1}
            </span>
            <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-dudex-bg text-dudex-secondary border border-dudex-border">
              {account.accountDisplayName || account.provider}
            </span>
          </div>
          <span className="font-mono text-xs font-bold text-dudex-text block mt-1">
            {account.email}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => onCopy(account.email, 'Email Address')}
            className="p-1 text-gray-400 hover:text-dudex-primary rounded"
            title="Copy Email"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onEdit}
            className="p-1 text-gray-400 hover:text-dudex-primary rounded"
            title="Edit Account"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onDelete}
            className="p-1 text-gray-400 hover:text-red-600 rounded"
            title="Delete Account"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Credentials */}
      <div className="space-y-1.5 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-dudex-muted">Username:</span>
          <span className="font-medium text-dudex-text font-mono">
            {account.username || 'Not set'}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-dudex-muted">Password:</span>
          <div className="flex items-center gap-1 font-mono">
            <span>
              {isRevealed
                ? effectivePassword || 'Not set'
                : effectivePassword
                ? '••••••••••••'
                : 'Not set'}
            </span>
            {effectivePassword && (
              <>
                <button
                  onClick={onToggleReveal}
                  className="text-gray-400 hover:text-dudex-primary p-0.5"
                  title="Reveal / Hide"
                >
                  {isRevealed ? <Eye className="w-3 h-3 text-dudex-secondary" /> : <EyeOff className="w-3 h-3" />}
                </button>
                <button
                  onClick={() => onCopy(effectivePassword, 'Password')}
                  className="text-gray-400 hover:text-dudex-primary p-0.5"
                  title="Copy Password"
                >
                  <Copy className="w-3 h-3" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Alternate Credentials */}
        {account.alternateCredentials && account.alternateCredentials.length > 0 && (
          <div className="pt-1.5 border-t border-dudex-border/40 space-y-1">
            <span className="text-[10px] uppercase font-bold text-dudex-muted block">
              Alternate Credentials:
            </span>
            {account.alternateCredentials.map((alt) => (
              <div key={alt.id} className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-dudex-secondary">{alt.label}:</span>
                <span>{isRevealed ? alt.value : '••••••••'}</span>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between pt-1 text-[11px] text-dudex-muted">
          <span>2FA: <strong className="text-dudex-text">{account.twoFactorStatus}</strong></span>
          <span className="px-1.5 py-0.5 rounded bg-dudex-bg text-dudex-secondary font-medium">
            {account.verificationStatus}
          </span>
        </div>
      </div>
    </div>
  );
};

// ====================================================================
// MODAL FORMS: EDIT DOMAIN, EMAIL, GITHUB, SUPABASE, HOSTING, CUSTOM
// ====================================================================
const EditDomainModal: React.FC<{
  domain: DomainItem;
  onClose: () => void;
  onSave: (updates: Partial<DomainItem>) => void;
}> = ({ domain, onClose, onSave }) => {
  const [formData, setFormData] = useState({ ...domain });

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-xl max-w-2xl w-full p-6 shadow-elevated border border-dudex-border max-h-[90vh] overflow-y-auto space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-dudex-border">
          <h3 className="font-bold text-lg text-dudex-primary">
            Edit Domain Registration Details
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="font-semibold text-dudex-text block mb-1">Project Name *</label>
            <input
              type="text"
              value={formData.projectName}
              onChange={(e) => setFormData({ ...formData, projectName: e.target.value })}
              className="input-dudex w-full"
            />
          </div>
          <div>
            <label className="font-semibold text-dudex-text block mb-1">Domain Name *</label>
            <input
              type="text"
              value={formData.domainName}
              onChange={(e) => setFormData({ ...formData, domainName: e.target.value })}
              className="input-dudex w-full"
            />
          </div>
          <div>
            <label className="font-semibold text-dudex-text block mb-1">Domain Provider *</label>
            <CustomSelect
              value={formData.domainProvider}
              onChange={(val) => setFormData({ ...formData, domainProvider: val })}
              options={[
                { value: 'Namecheap', label: 'Namecheap' },
                { value: 'GoDaddy', label: 'GoDaddy' },
                { value: 'Hostinger', label: 'Hostinger' },
                { value: 'Cloudflare', label: 'Cloudflare' },
                { value: 'Other', label: 'Other' },
              ]}
            />
          </div>
          <div>
            <label className="font-semibold text-dudex-text block mb-1">Purchase Email ID *</label>
            <input
              type="email"
              value={formData.purchaseEmail}
              onChange={(e) => setFormData({ ...formData, purchaseEmail: e.target.value })}
              className="input-dudex w-full"
            />
          </div>
          <div>
            <label className="font-semibold text-dudex-text block mb-1">Purchase Date</label>
            <CustomDatePicker
              value={formData.purchaseDate || ''}
              onChange={(val) => setFormData({ ...formData, purchaseDate: val })}
              placeholder="Select purchase date"
            />
          </div>
          <div>
            <label className="font-semibold text-dudex-text block mb-1">Expiry / Renewal Date</label>
            <CustomDatePicker
              value={formData.renewalDate || formData.expiryDate || ''}
              onChange={(val) => setFormData({ ...formData, renewalDate: val })}
              placeholder="Select renewal date"
            />
          </div>
          <div>
            <label className="font-semibold text-dudex-text block mb-1">Provider Username</label>
            <input
              type="text"
              value={formData.providerUsername || ''}
              onChange={(e) => setFormData({ ...formData, providerUsername: e.target.value })}
              className="input-dudex w-full"
            />
          </div>
          <div>
            <label className="font-semibold text-dudex-text block mb-1">Provider Password</label>
            <input
              type="text"
              value={formData.providerPassword || ''}
              onChange={(e) => setFormData({ ...formData, providerPassword: e.target.value })}
              className="input-dudex w-full"
              placeholder="Enter registrar password"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="font-semibold text-dudex-text block mb-1">Provider Login URL</label>
            <input
              type="url"
              value={formData.loginUrl || ''}
              onChange={(e) => setFormData({ ...formData, loginUrl: e.target.value })}
              className="input-dudex w-full"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="font-semibold text-dudex-text block mb-1">Registration Notes</label>
            <textarea
              rows={2}
              value={formData.notes || ''}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="input-dudex w-full"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="font-semibold text-dudex-text block mb-1">Important Notes (Section 5)</label>
            <textarea
              rows={3}
              placeholder="Important operational notes (line by line or description)..."
              value={formData.importantNotes || ''}
              onChange={(e) => setFormData({ ...formData, importantNotes: e.target.value })}
              className="input-dudex w-full"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-dudex-border">
          <button onClick={onClose} className="btn-secondary text-xs py-2 px-4">
            Cancel
          </button>
          <button onClick={() => onSave(formData)} className="btn-primary text-xs py-2 px-4">
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};

const EmailAccountModal: React.FC<{
  domainId: string;
  account?: BusinessEmailAccount;
  defaultProvider?: EmailProvider;
  onClose: () => void;
  onSave: (data: Omit<BusinessEmailAccount, 'id' | 'createdAt'>) => void;
}> = ({ domainId, account, defaultProvider = 'zoho', onClose, onSave }) => {
  const [formData, setFormData] = useState<Omit<BusinessEmailAccount, 'id' | 'createdAt'>>({
    domainId,
    provider: account?.provider || defaultProvider,
    customProviderName: account?.customProviderName || '',
    accountDisplayName: account?.accountDisplayName || '',
    email: account?.email || '',
    username: account?.username || '',
    password: account?.password || '',
    alternateCredentials: account?.alternateCredentials || [],
    recoveryEmail: account?.recoveryEmail || '',
    recoveryPhone: account?.recoveryPhone || '',
    loginUrl: account?.loginUrl || 'https://mail.zoho.com',
    twoFactorStatus: account?.twoFactorStatus || 'Enabled',
    verificationStatus: account?.verificationStatus || 'Needs Verification',
    notes: account?.notes || '',
  });

  const [altLabel, setAltLabel] = useState('');
  const [altVal, setAltVal] = useState('');

  const addAlternateCredential = () => {
    if (!altLabel || !altVal) return;
    setFormData((prev) => ({
      ...prev,
      alternateCredentials: [
        ...prev.alternateCredentials,
        { id: `alt-${Date.now()}`, label: altLabel, value: altVal },
      ],
    }));
    setAltLabel('');
    setAltVal('');
  };

  const removeAlternate = (id: string) => {
    setFormData((prev) => ({
      ...prev,
      alternateCredentials: prev.alternateCredentials.filter((a) => a.id !== id),
    }));
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-xl max-w-xl w-full p-6 shadow-elevated border border-dudex-border max-h-[90vh] overflow-y-auto space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-dudex-border">
          <h3 className="font-bold text-lg text-dudex-primary">
            {account ? 'Edit Email Account' : 'Add Business Email Account'}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-dudex-text block mb-1">Provider *</label>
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
            <div>
              <label className="font-semibold text-dudex-text block mb-1">Display Name (e.g. Founder Mail)</label>
              <input
                type="text"
                value={formData.accountDisplayName}
                onChange={(e) => setFormData({ ...formData, accountDisplayName: e.target.value })}
                className="input-dudex w-full"
                placeholder="Account 1 / Team Inbox"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-dudex-text block mb-1">Email Address *</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="input-dudex w-full font-mono"
              placeholder="e.g. founder@dudexai.com"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-dudex-text block mb-1">Username</label>
              <input
                type="text"
                value={formData.username || ''}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                className="input-dudex w-full font-mono"
              />
            </div>
            <div>
              <label className="font-semibold text-dudex-text block mb-1">Primary Password</label>
              <input
                type="text"
                value={formData.password || ''}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="input-dudex w-full font-mono"
                placeholder="Enter password"
              />
            </div>
          </div>

          {/* Alternate Credentials */}
          <div className="p-3 bg-dudex-bg/60 rounded-lg border border-dudex-border space-y-2">
            <span className="font-semibold text-dudex-primary block">
              Multiple Passwords / Alternate Credentials
            </span>
            {formData.alternateCredentials.map((alt) => (
              <div key={alt.id} className="flex items-center justify-between text-xs font-mono bg-white p-1.5 rounded border border-dudex-border">
                <span>{alt.label}: <strong>{alt.value}</strong></span>
                <button
                  onClick={() => removeAlternate(alt.id)}
                  className="text-red-600 hover:text-red-800 p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
              <input
                type="text"
                placeholder="Label (e.g. App Pass, Secondary)"
                value={altLabel}
                onChange={(e) => setAltLabel(e.target.value)}
                className="input-dudex flex-1 min-w-0 text-xs"
              />
              <input
                type="text"
                placeholder="Value / Credential"
                value={altVal}
                onChange={(e) => setAltVal(e.target.value)}
                className="input-dudex flex-1 min-w-0 text-xs font-mono"
              />
              <button
                type="button"
                onClick={addAlternateCredential}
                className="btn-secondary text-xs py-1.5 px-3 shrink-0 w-full sm:w-auto"
              >
                + Add
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-dudex-text block mb-1">Recovery Email</label>
              <input
                type="email"
                value={formData.recoveryEmail || ''}
                onChange={(e) => setFormData({ ...formData, recoveryEmail: e.target.value })}
                className="input-dudex w-full"
              />
            </div>
            <div>
              <label className="font-semibold text-dudex-text block mb-1">2FA Status</label>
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
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-dudex-border">
          <button onClick={onClose} className="btn-secondary text-xs py-2 px-4">
            Cancel
          </button>
          <button
            onClick={() => {
              if (!formData.email) return;
              onSave(formData);
            }}
            className="btn-primary text-xs py-2 px-4"
          >
            Save Account
          </button>
        </div>
      </div>
    </div>
  );
};

const GitHubModal: React.FC<{
  domainId: string;
  account?: GitHubAccount;
  onClose: () => void;
  onSave: (data: Omit<GitHubAccount, 'id' | 'createdAt'>) => void;
}> = ({ domainId, account, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    domainId,
    accountName: account?.accountName || 'DudeX Code Repository',
    username: account?.username || '',
    loginEmail: account?.loginEmail || '',
    passwordOrSecret: account?.passwordOrSecret || '',
    repoName: account?.repoName || '',
    repoUrl: account?.repoUrl || '',
    profileUrl: account?.profileUrl || '',
    mainBranch: account?.mainBranch || 'main',
    verificationStatus: account?.verificationStatus || 'Needs Verification',
    notes: account?.notes || '',
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-elevated border border-dudex-border space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-dudex-border">
          <h3 className="font-bold text-base text-dudex-primary">
            {account ? 'Edit GitHub Account' : 'Add GitHub Account'}
          </h3>
          <button onClick={onClose}><X className="w-5 h-5 text-gray-400" /></button>
        </div>
        <div className="space-y-3 text-xs">
          <div>
            <label className="font-semibold block mb-1">Account / Purpose Name</label>
            <input
              type="text"
              value={formData.accountName}
              onChange={(e) => setFormData({ ...formData, accountName: e.target.value })}
              className="input-dudex w-full"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold block mb-1">GitHub Username</label>
              <input
                type="text"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                className="input-dudex w-full font-mono"
              />
            </div>
            <div>
              <label className="font-semibold block mb-1">Login Email</label>
              <input
                type="email"
                value={formData.loginEmail}
                onChange={(e) => setFormData({ ...formData, loginEmail: e.target.value })}
                className="input-dudex w-full"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold block mb-1">Repository Name</label>
              <input
                type="text"
                value={formData.repoName}
                onChange={(e) => setFormData({ ...formData, repoName: e.target.value })}
                className="input-dudex w-full font-mono"
              />
            </div>
            <div>
              <label className="font-semibold block mb-1">Main Branch</label>
              <input
                type="text"
                value={formData.mainBranch}
                onChange={(e) => setFormData({ ...formData, mainBranch: e.target.value })}
                className="input-dudex w-full font-mono"
              />
            </div>
          </div>
          <div>
            <label className="font-semibold block mb-1">Repository URL</label>
            <input
              type="url"
              value={formData.repoUrl}
              onChange={(e) => setFormData({ ...formData, repoUrl: e.target.value })}
              className="input-dudex w-full font-mono"
            />
          </div>
          <div>
            <label className="font-semibold block mb-1">Password / Personal Access Token (PAT)</label>
            <input
              type="text"
              value={formData.passwordOrSecret}
              onChange={(e) => setFormData({ ...formData, passwordOrSecret: e.target.value })}
              className="input-dudex w-full font-mono"
              placeholder="ghp_xxxxxxxxxxxx"
            />
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-dudex-border">
          <button onClick={onClose} className="btn-secondary text-xs py-2 px-4">Cancel</button>
          <button onClick={() => onSave(formData)} className="btn-primary text-xs py-2 px-4">Save</button>
        </div>
      </div>
    </div>
  );
};

const SupabaseModal: React.FC<{
  domainId: string;
  account?: SupabaseAccount;
  onClose: () => void;
  onSave: (data: Omit<SupabaseAccount, 'id' | 'createdAt'>) => void;
}> = ({ domainId, account, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    domainId,
    projectName: account?.projectName || '',
    loginEmail: account?.loginEmail || '',
    username: account?.username || '',
    password: account?.password || '',
    passwordType: account?.passwordType || 'Database Password',
    dashboardUrl: account?.dashboardUrl || 'https://supabase.com/dashboard',
    projectRefId: account?.projectRefId || '',
    projectUrl: account?.projectUrl || '',
    publishableKey: account?.publishableKey || '',
    serviceRoleKey: account?.serviceRoleKey || '',
    additionalDetails: account?.additionalDetails || '',
    verificationStatus: account?.verificationStatus || 'Needs Verification',
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-elevated border border-dudex-border space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-dudex-border">
          <h3 className="font-bold text-base text-dudex-primary">
            {account ? 'Edit Supabase Account' : 'Add Supabase Account'}
          </h3>
          <button onClick={onClose}><X className="w-5 h-5 text-gray-400" /></button>
        </div>
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold block mb-1">Project Name *</label>
              <input
                type="text"
                value={formData.projectName}
                onChange={(e) => setFormData({ ...formData, projectName: e.target.value })}
                className="input-dudex w-full"
                required
              />
            </div>
            <div>
              <label className="font-semibold block mb-1">Login Email</label>
              <input
                type="email"
                value={formData.loginEmail}
                onChange={(e) => setFormData({ ...formData, loginEmail: e.target.value })}
                className="input-dudex w-full"
              />
            </div>
          </div>
          <div>
            <label className="font-semibold block mb-1">Project Reference ID</label>
            <input
              type="text"
              value={formData.projectRefId}
              onChange={(e) => setFormData({ ...formData, projectRefId: e.target.value })}
              className="input-dudex w-full font-mono"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold block mb-1">Password / Secret Key</label>
              <input
                type="text"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="input-dudex w-full font-mono"
                placeholder="Database password"
              />
            </div>
            <div>
              <label className="font-semibold block mb-1">Password Type</label>
              <CustomSelect
                value={formData.passwordType}
                onChange={(val) => setFormData({ ...formData, passwordType: val })}
                options={[
                  { value: 'Database Password', label: 'Database Password' },
                  { value: 'Dashboard Password', label: 'Dashboard Password' },
                  { value: 'Service Role Key', label: 'Service Role Secret Key' },
                  { value: 'Anon Public Key', label: 'Anon Public Key' },
                  { value: 'JWT Secret', label: 'JWT Secret' },
                  { value: 'Other Secret', label: 'Other Secret' },
                ]}
              />
            </div>
          </div>
          <div>
            <label className="font-semibold block mb-1">Supabase Dashboard URL</label>
            <input
              type="url"
              value={formData.dashboardUrl}
              onChange={(e) => setFormData({ ...formData, dashboardUrl: e.target.value })}
              className="input-dudex w-full font-mono"
            />
          </div>
          <div>
            <label className="font-semibold block mb-1">Anon / Public Key</label>
            <input
              type="text"
              value={formData.publishableKey}
              onChange={(e) => setFormData({ ...formData, publishableKey: e.target.value })}
              className="input-dudex w-full font-mono"
            />
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-dudex-border">
          <button onClick={onClose} className="btn-secondary text-xs py-2 px-4">Cancel</button>
          <button onClick={() => onSave(formData)} className="btn-primary text-xs py-2 px-4">Save</button>
        </div>
      </div>
    </div>
  );
};

const HostingModal: React.FC<{
  domainId: string;
  account?: HostingAccount;
  onClose: () => void;
  onSave: (data: Omit<HostingAccount, 'id' | 'createdAt'>) => void;
}> = ({ domainId, account, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    domainId,
    provider: account?.provider || 'Netlify',
    customProviderName: account?.customProviderName || '',
    accountEmail: account?.accountEmail || '',
    username: account?.username || '',
    password: account?.password || '',
    passwordType: account?.passwordType || 'Account Password',
    dashboardUrl: account?.dashboardUrl || '',
    websiteName: account?.websiteName || '',
    websiteUrl: account?.websiteUrl || '',
    hostingPlan: account?.hostingPlan || 'Pro Team Plan',
    deploymentProjectName: account?.deploymentProjectName || '',
    deploymentStatus: account?.deploymentStatus || 'Active',
    verificationStatus: account?.verificationStatus || 'Needs Verification',
    notes: account?.notes || '',
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-elevated border border-dudex-border space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-dudex-border">
          <h3 className="font-bold text-base text-dudex-primary">
            {account ? 'Edit Hosting Account' : 'Add Hosting Account'}
          </h3>
          <button onClick={onClose}><X className="w-5 h-5 text-gray-400" /></button>
        </div>
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold block mb-1">Provider *</label>
              <CustomSelect
                value={formData.provider}
                onChange={(val) => setFormData({ ...formData, provider: val as any })}
                options={[
                  { value: 'Netlify', label: 'Netlify' },
                  { value: 'Cloudflare', label: 'Cloudflare' },
                  { value: 'Vercel', label: 'Vercel' },
                  { value: 'Hostinger', label: 'Hostinger' },
                  { value: 'Other', label: 'Other' },
                ]}
              />
            </div>
            <div>
              <label className="font-semibold block mb-1">Hosting Plan</label>
              <input
                type="text"
                value={formData.hostingPlan}
                onChange={(e) => setFormData({ ...formData, hostingPlan: e.target.value })}
                className="input-dudex w-full"
              />
            </div>
          </div>
          <div>
            <label className="font-semibold block mb-1">Account Email</label>
            <input
              type="email"
              value={formData.accountEmail}
              onChange={(e) => setFormData({ ...formData, accountEmail: e.target.value })}
              className="input-dudex w-full"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold block mb-1">Password / Access Token</label>
              <input
                type="text"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="input-dudex w-full font-mono"
                placeholder="Hosting password / API key"
              />
            </div>
            <div>
              <label className="font-semibold block mb-1">Password Type</label>
              <CustomSelect
                value={formData.passwordType}
                onChange={(val) => setFormData({ ...formData, passwordType: val })}
                options={[
                  { value: 'Account Password', label: 'Account Password' },
                  { value: 'API Access Token', label: 'API Access Token' },
                  { value: 'Deploy Hook Secret', label: 'Deploy Hook Secret' },
                  { value: 'SSH Key / Secret', label: 'SSH Key / Secret' },
                  { value: 'Custom Password', label: 'Custom Password' },
                ]}
              />
            </div>
          </div>
          <div>
            <label className="font-semibold block mb-1">Website URL</label>
            <input
              type="url"
              value={formData.websiteUrl}
              onChange={(e) => setFormData({ ...formData, websiteUrl: e.target.value })}
              className="input-dudex w-full font-mono"
            />
          </div>
          <div>
            <label className="font-semibold block mb-1">Hosting Dashboard URL</label>
            <input
              type="url"
              value={formData.dashboardUrl}
              onChange={(e) => setFormData({ ...formData, dashboardUrl: e.target.value })}
              className="input-dudex w-full font-mono"
            />
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-dudex-border">
          <button onClick={onClose} className="btn-secondary text-xs py-2 px-4">Cancel</button>
          <button onClick={() => onSave(formData)} className="btn-primary text-xs py-2 px-4">Save</button>
        </div>
      </div>
    </div>
  );
};

const CustomSectionModal: React.FC<{
  domainId: string;
  section?: CustomSection;
  onClose: () => void;
  onSave: (data: Omit<CustomSection, 'id' | 'createdAt'>) => void;
}> = ({ domainId, section, onClose, onSave }) => {
  const [title, setTitle] = useState(section?.title || '');
  const [serviceName, setServiceName] = useState(section?.serviceName || '');
  const [notes, setNotes] = useState(section?.notes || '');
  const [docName, setDocName] = useState(section?.documentAttachmentName || '');
  const [fields, setFields] = useState<CustomSection['fields']>(
    section?.fields || [
      { id: 'f-1', label: 'Login Email', value: '', type: 'email' },
      { id: 'f-2', label: 'Username', value: '', type: 'text' },
      { id: 'f-3', label: 'Password', value: '', type: 'password' },
    ]
  );

  const addField = () => {
    setFields((prev) => [
      ...prev,
      { id: `f-${Date.now()}`, label: 'New Field', value: '', type: 'text' },
    ]);
  };

  const updateField = (id: string, updates: Partial<CustomSection['fields'][0]>) => {
    setFields((prev) => prev.map((f) => (f.id === id ? { ...f, ...updates } : f)));
  };

  const removeField = (id: string) => {
    setFields((prev) => prev.filter((f) => f.id !== id));
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-xl max-w-xl w-full p-6 shadow-elevated border border-dudex-border max-h-[90vh] overflow-y-auto space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-dudex-border">
          <h3 className="font-bold text-base text-dudex-primary">
            {section ? 'Edit Custom Section' : 'Add Dynamic Custom Information Section'}
          </h3>
          <button onClick={onClose}><X className="w-5 h-5 text-gray-400" /></button>
        </div>

        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold block mb-1">Section Title *</label>
              <input
                type="text"
                placeholder="e.g. PhonePe Gateway, Import & Export"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="input-dudex w-full"
                required
              />
            </div>
            <div>
              <label className="font-semibold block mb-1">Service / Entity Name</label>
              <input
                type="text"
                placeholder="e.g. DGFT National Portal"
                value={serviceName}
                onChange={(e) => setServiceName(e.target.value)}
                className="input-dudex w-full"
              />
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-dudex-primary">Dynamic Custom Fields</span>
              <button
                type="button"
                onClick={addField}
                className="text-xs text-dudex-secondary hover:underline flex items-center gap-1 font-semibold"
              >
                + Add Another Field
              </button>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {fields.map((f) => (
                <div
                  key={f.id}
                  className="flex flex-col sm:flex-row sm:items-center gap-2 bg-dudex-bg/60 dark:bg-[#1C130E] p-2.5 rounded-lg border border-dudex-border dark:border-[#3D2D24]"
                >
                  <input
                    type="text"
                    value={f.label}
                    onChange={(e) => updateField(f.id, { label: e.target.value })}
                    placeholder="Field Label"
                    className="input-dudex w-full sm:w-1/3 min-w-0 text-xs"
                  />
                  <div className="flex items-center gap-2 flex-1 min-w-0 w-full">
                    <input
                      type={f.type === 'password' ? 'text' : f.type}
                      value={f.value}
                      onChange={(e) => updateField(f.id, { value: e.target.value })}
                      placeholder="Value"
                      className="input-dudex flex-1 min-w-0 text-xs font-mono"
                    />
                    <CustomSelect
                      value={f.type}
                      onChange={(val) => updateField(f.id, { type: val as any })}
                      options={[
                        { value: 'text', label: 'Text' },
                        { value: 'email', label: 'Email' },
                        { value: 'password', label: 'Password' },
                        { value: 'url', label: 'URL' },
                        { value: 'date', label: 'Date' },
                        { value: 'number', label: 'Number' },
                      ]}
                      className="w-24 shrink-0"
                    />
                    <button
                      type="button"
                      onClick={() => removeField(f.id)}
                      className="text-red-500 hover:text-red-700 p-1 shrink-0"
                      title="Remove field"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="font-semibold block mb-1">Optional Document Attachment Name</label>
            <input
              type="text"
              placeholder="e.g. IEC_Certificate_2026.pdf"
              value={docName}
              onChange={(e) => setDocName(e.target.value)}
              className="input-dudex w-full font-mono"
            />
          </div>

          <div>
            <label className="font-semibold block mb-1">Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="input-dudex w-full"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-dudex-border">
          <button onClick={onClose} className="btn-secondary text-xs py-2 px-4">Cancel</button>
          <button
            onClick={() => {
              if (!title) return;
              onSave({
                domainId,
                title,
                serviceName,
                notes,
                documentAttachmentName: docName,
                fields,
              });
            }}
            className="btn-primary text-xs py-2 px-4"
          >
            Save Section
          </button>
        </div>
      </div>
    </div>
  );
};

const ImportantNotesModal: React.FC<{
  initialNotes: string;
  domainName: string;
  onClose: () => void;
  onSave: (notes: string) => void;
}> = ({ initialNotes, domainName, onClose, onSave }) => {
  const [notesText, setNotesText] = useState(initialNotes);
  const [lineInput, setLineInput] = useState('');

  const addLine = () => {
    const clean = lineInput.trim();
    if (!clean) return;
    setNotesText((prev) => (prev ? `${prev}\n• ${clean}` : `• ${clean}`));
    setLineInput('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white dark:bg-[#231914] rounded-xl max-w-xl w-full p-4 sm:p-6 shadow-elevated border border-dudex-border dark:border-[#3D2D24] max-h-[90vh] overflow-y-auto space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-dudex-border">
          <div>
            <h3 className="font-bold text-base sm:text-lg text-dudex-primary">
              Section 5: Important Notes
            </h3>
            <p className="text-[11px] text-dudex-muted font-mono">{domainName}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div className="bg-dudex-bg/60 dark:bg-[#1E1510] p-3 rounded-lg border border-dudex-border space-y-2">
            <label className="font-semibold text-dudex-primary block">
              Add a Line-by-Line Note
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                placeholder="Type a bullet point note..."
                value={lineInput}
                onChange={(e) => setLineInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addLine();
                  }
                }}
                className="input-dudex flex-1 min-w-0 text-xs"
              />
              <button
                type="button"
                onClick={addLine}
                className="btn-secondary text-xs py-1.5 px-3 shrink-0 w-full sm:w-auto"
              >
                + Add Line
              </button>
            </div>
          </div>

          <div>
            <label className="font-semibold text-dudex-text block mb-1">
              Full Important Notes / Description
            </label>
            <textarea
              rows={6}
              placeholder="Write detailed description or line-by-line notes..."
              value={notesText}
              onChange={(e) => setNotesText(e.target.value)}
              className="input-dudex w-full leading-relaxed"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-dudex-border">
          <button onClick={onClose} className="btn-secondary text-xs py-2 px-4">
            Cancel
          </button>
          <button onClick={() => onSave(notesText)} className="btn-primary text-xs py-2 px-4">
            Save Important Notes
          </button>
        </div>
      </div>
    </div>
  );
};

