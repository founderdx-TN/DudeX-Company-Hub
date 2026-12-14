import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  Globe,
  Mail,
  Code,
  Database,
  Server,
  Layers,
  Plus,
  Trash2,
  Save,
  X,
  CheckCircle,
  HelpCircle,
  ShieldAlert,
  ArrowRight,
  FileText,
} from 'lucide-react';
import { CustomDatePicker } from '../components/common/CustomDatePicker';
import { CustomSelect } from '../components/common/CustomSelect';

export const CreateDomainPage: React.FC = () => {
  const { addDomain, setSelectedDomainId, showToast } = useApp();
  const navigate = useNavigate();

  // SECTION 1: DOMAIN REGISTRATION
  const [domainForm, setDomainForm] = useState({
    projectName: '',
    businessName: '',
    domainName: '',
    domainProvider: 'Namecheap',
    customProviderName: '',
    purchaseEmail: '',
    purchaseDate: '',
    expiryDate: '',
    renewalDate: '',
    purchaseAmount: '' as any,
    currency: 'INR',
    autoRenew: false,
    providerUsername: '',
    providerPassword: '',
    loginUrl: 'https://www.namecheap.com/myaccount/login/',
    notes: '',
    importantNotes: '',
  });
  const [importantNoteLine, setImportantNoteLine] = useState('');

  // Errors state
  const [errors, setErrors] = useState<Record<string, string>>({});

  // SECTION 2: BUSINESS EMAIL ACCOUNTS (Array of draft emails)
  const [emails, setEmails] = useState<
    Omit<BusinessEmailAccount, 'id' | 'domainId' | 'createdAt'>[]
  >([]);
  const [activeEmailTab, setActiveEmailTab] = useState<EmailProvider>('zoho');

  // Draft new email account state
  const [newEmail, setNewEmail] = useState({
    accountDisplayName: '',
    email: '',
    username: '',
    password: '',
    recoveryEmail: '',
    recoveryPhone: '',
    twoFactorStatus: 'Enabled' as const,
    notes: '',
    alternateCredentials: [] as CredentialItem[],
  });
  const [altLabel, setAltLabel] = useState('');
  const [altVal, setAltVal] = useState('');

  // SECTION 3: DEVELOPMENT & WEBSITE ACCOUNTS
  // GitHub list
  const [githubList, setGithubList] = useState<
    Omit<GitHubAccount, 'id' | 'domainId' | 'createdAt'>[]
  >([]);
  const [ghForm, setGhForm] = useState({
    accountName: 'Core Repository',
    username: '',
    loginEmail: '',
    passwordOrSecret: '',
    repoName: '',
    repoUrl: '',
    mainBranch: 'main',
    verificationStatus: 'Needs Verification' as const,
    notes: '',
  });

  // Supabase list
  const [supabaseList, setSupabaseList] = useState<
    Omit<SupabaseAccount, 'id' | 'domainId' | 'createdAt'>[]
  >([]);
  const [sbForm, setSbForm] = useState({
    projectName: '',
    loginEmail: '',
    username: '',
    password: '',
    passwordType: 'Database Password',
    dashboardUrl: 'https://supabase.com/dashboard',
    projectRefId: '',
    publishableKey: '',
    verificationStatus: 'Needs Verification' as const,
  });

  // Hosting list
  const [hostingList, setHostingList] = useState<
    Omit<HostingAccount, 'id' | 'domainId' | 'createdAt'>[]
  >([]);
  const [hostForm, setHostForm] = useState({
    provider: 'Cloudflare',
    accountEmail: '',
    username: '',
    password: '',
    passwordType: 'Account Password',
    websiteUrl: '',
    hostingPlan: 'Edge Cloud',
    deploymentStatus: 'Active' as const,
    verificationStatus: 'Needs Verification' as const,
  });

  // SECTION 4: OTHER INFORMATION & DYNAMIC CUSTOM SECTIONS
  const [customSections, setCustomSections] = useState<
    Omit<CustomSection, 'id' | 'domainId' | 'createdAt'>[]
  >([]);
  const [customSecTitle, setCustomSecTitle] = useState('');
  const [customSecServiceName, setCustomSecServiceName] = useState('');
  const [customSecDoc, setCustomSecDoc] = useState('');
  const [customSecNotes, setCustomSecNotes] = useState('');
  const [customSecFields, setCustomSecFields] = useState<
    { id: string; label: string; value: string; type: any }[]
  >([
    { id: '1', label: 'Login Email', value: '', type: 'email' },
    { id: '2', label: 'Username', value: '', type: 'text' },
    { id: '3', label: 'Password', value: '', type: 'password' },
  ]);

  // Handle Provider Change URL default
  const handleProviderChange = (provider: string) => {
    let defaultUrl = 'https://www.namecheap.com/myaccount/login/';
    if (provider === 'GoDaddy') defaultUrl = 'https://sso.godaddy.com/';
    if (provider === 'Hostinger') defaultUrl = 'https://hpanel.hostinger.com/';
    if (provider === 'Cloudflare') defaultUrl = 'https://dash.cloudflare.com/';

    setDomainForm((prev) => ({
      ...prev,
      domainProvider: provider,
      loginUrl: defaultUrl,
    }));
  };

  // Add Alternate Credential to draft email
  const handleAddAltCred = () => {
    if (!altLabel || !altVal) return;
    setNewEmail((prev) => ({
      ...prev,
      alternateCredentials: [
        ...prev.alternateCredentials,
        { id: `alt-${Date.now()}`, label: altLabel, value: altVal },
      ],
    }));
    setAltLabel('');
    setAltVal('');
  };

  // Add Email Account to list
  const handleAddEmailToList = () => {
    if (!newEmail.email) {
      showToast('Please enter an email address for the account.', 'warning');
      return;
    }

    const emailAcc: Omit<BusinessEmailAccount, 'id' | 'domainId' | 'createdAt'> = {
      provider: activeEmailTab,
      accountDisplayName: newEmail.accountDisplayName || `${activeEmailTab.toUpperCase()} Account`,
      email: newEmail.email,
      username: newEmail.username || newEmail.email.split('@')[0],
      password: newEmail.password || '',
      alternateCredentials: newEmail.alternateCredentials,
      recoveryEmail: newEmail.recoveryEmail,
      recoveryPhone: newEmail.recoveryPhone,
      twoFactorStatus: newEmail.twoFactorStatus,
      verificationStatus: 'Needs Verification',
      notes: newEmail.notes,
    };

    setEmails((prev) => [...prev, emailAcc]);
    setNewEmail({
      accountDisplayName: '',
      email: '',
      username: '',
      password: '',
      recoveryEmail: '',
      recoveryPhone: '',
      twoFactorStatus: 'Enabled',
      notes: '',
      alternateCredentials: [],
    });
    showToast(`Added ${emailAcc.email} to ${activeEmailTab.toUpperCase()} list.`, 'info');
  };

  // Add GitHub account to list
  const handleAddGitHubToList = () => {
    if (!ghForm.username && !ghForm.loginEmail && !ghForm.repoName) {
      showToast('Please provide at least a GitHub username, email, or repository name.', 'warning');
      return;
    }
    setGithubList((prev) => [...prev, { ...ghForm }]);
    setGhForm({
      accountName: 'Repository',
      username: '',
      loginEmail: '',
      passwordOrSecret: '',
      repoName: '',
      repoUrl: '',
      mainBranch: 'main',
      verificationStatus: 'Needs Verification',
      notes: '',
    });
    showToast('Added GitHub account to draft.', 'info');
  };

  // Add Supabase account to list
  const handleAddSupabaseToList = () => {
    if (!sbForm.projectName && !sbForm.loginEmail && !sbForm.password) {
      showToast('Please provide a Supabase project name or login email.', 'warning');
      return;
    }
    setSupabaseList((prev) => [...prev, { ...sbForm }]);
    setSbForm({
      projectName: '',
      loginEmail: '',
      username: '',
      password: '',
      passwordType: 'Database Password',
      dashboardUrl: 'https://supabase.com/dashboard',
      projectRefId: '',
      publishableKey: '',
      verificationStatus: 'Needs Verification',
    });
    showToast('Added Supabase cluster to draft.', 'info');
  };

  // Add Hosting account to list
  const handleAddHostingToList = () => {
    if (!hostForm.accountEmail && !hostForm.websiteUrl && !hostForm.password) {
      showToast('Please provide a hosting account email or website URL.', 'warning');
      return;
    }
    setHostingList((prev) => [...prev, { ...hostForm }]);
    setHostForm({
      provider: 'Cloudflare',
      accountEmail: '',
      username: '',
      password: '',
      passwordType: 'Account Password',
      websiteUrl: '',
      hostingPlan: 'Edge Cloud',
      deploymentStatus: 'Active',
      verificationStatus: 'Needs Verification',
    });
    showToast('Added Hosting account to draft.', 'info');
  };

  // Add dynamic custom field inside custom section
  const handleAddCustomField = () => {
    setCustomSecFields((prev) => [
      ...prev,
      { id: `cf-${Date.now()}`, label: 'Field Label', value: '', type: 'text' },
    ]);
  };

  // Add Custom Section to list
  const handleAddCustomSectionToList = () => {
    if (!customSecTitle) {
      showToast('Please provide a title for the custom section (e.g. PhonePe Gateway).', 'warning');
      return;
    }

    setCustomSections((prev) => [
      ...prev,
      {
        title: customSecTitle,
        serviceName: customSecServiceName,
        notes: customSecNotes,
        documentAttachmentName: customSecDoc,
        fields: customSecFields,
      },
    ]);

    setCustomSecTitle('');
    setCustomSecServiceName('');
    setCustomSecDoc('');
    setCustomSecNotes('');
    setCustomSecFields([
      { id: '1', label: 'Login Email', value: '', type: 'email' },
      { id: '2', label: 'Username', value: '', type: 'text' },
      { id: '3', label: 'Password', value: '', type: 'password' },
    ]);
    showToast(`Added custom section "${customSecTitle}".`, 'info');
  };

  // Append line-by-line note to Section 5 Important Notes
  const handleAddImportantNoteLine = () => {
    const clean = importantNoteLine.trim();
    if (!clean) return;
    setDomainForm((prev) => ({
      ...prev,
      importantNotes: prev.importantNotes
        ? `${prev.importantNotes}\n• ${clean}`
        : `• ${clean}`,
    }));
    setImportantNoteLine('');
  };

  // Form Submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validate Section 1
    const newErrors: Record<string, string> = {};
    if (!domainForm.projectName.trim()) newErrors.projectName = 'Project name is required';
    if (!domainForm.domainName.trim()) newErrors.domainName = 'Domain name is required';
    if (!domainForm.purchaseEmail.trim()) newErrors.purchaseEmail = 'Purchase email is required';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      showToast('Please complete the required fields marked with *', 'error');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // Save Domain with all 4 sections
    const createdDomain = addDomain(
      {
        projectName: domainForm.projectName.trim(),
        businessName: domainForm.businessName.trim() || undefined,
        domainName: domainForm.domainName.trim().toLowerCase(),
        domainProvider: domainForm.domainProvider,
        customProviderName: domainForm.customProviderName || undefined,
        purchaseEmail: domainForm.purchaseEmail.trim(),
        purchaseDate: domainForm.purchaseDate || undefined,
        expiryDate: domainForm.expiryDate || undefined,
        renewalDate: domainForm.renewalDate || domainForm.expiryDate || undefined,
        purchaseAmount: domainForm.purchaseAmount ? Number(domainForm.purchaseAmount) : undefined,
        currency: domainForm.currency || 'INR',
        autoRenew: domainForm.autoRenew,
        providerUsername: domainForm.providerUsername || undefined,
        providerPassword: domainForm.providerPassword || undefined,
        loginUrl: domainForm.loginUrl || undefined,
        notes: domainForm.notes || undefined,
        importantNotes: domainForm.importantNotes.trim() || undefined,
        status: 'needs_verification',
      },
      {
        emails,
        github: githubList,
        supabase: supabaseList,
        hosting: hostingList,
        customSections,
      }
    );

    // Open the newly created domain immediately in Domain Management!
    setSelectedDomainId(createdDomain.id);
    navigate('/');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 pb-12 animate-in fade-in duration-150">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-dudex-border">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-dudex-primary tracking-tight">
            Create New Domain
          </h1>
          <p className="text-xs sm:text-sm text-dudex-muted mt-1">
            Register a domain and configure all business emails, technical accounts & dynamic business portals in one complete structured form.
          </p>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="btn-secondary text-xs sm:text-sm py-2 px-3 sm:px-4 flex-1 sm:flex-initial"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn-primary text-xs sm:text-sm py-2 px-4 sm:px-5 shadow-sm flex-1 sm:flex-initial"
          >
            <Save className="w-4 h-4" />
            <span>Save Domain</span>
          </button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* SECTION 1: DOMAIN REGISTRATION                                 */}
      {/* ============================================================== */}
      <section className="card-dudex overflow-hidden">
        <div className="p-4 sm:p-5 bg-dudex-bg border-b border-dudex-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-full bg-[#5B3828] text-white flex items-center justify-center text-xs font-bold">
              1
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-dudex-primary">
                Section 1: Domain Registration
              </h2>
              <p className="text-xs text-dudex-muted">
                Official domain name, registrar information, purchase email and login credentials
              </p>
            </div>
          </div>
          <span className="text-[11px] font-semibold text-dudex-secondary">
            * Indicates required field
          </span>
        </div>

        <div className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 text-xs">
          {/* Project Name */}
          <div>
            <label className="font-semibold text-dudex-text block mb-1">
              Project Name <span className="text-red-600">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Dudexai, Snaxia, Rez1"
              value={domainForm.projectName}
              onChange={(e) => {
                setDomainForm({ ...domainForm, projectName: e.target.value });
                if (errors.projectName) setErrors({ ...errors, projectName: '' });
              }}
              className={`input-dudex w-full ${errors.projectName ? 'border-red-500' : ''}`}
              required
            />
            {errors.projectName && (
              <span className="text-[10px] text-red-600 mt-1 block">{errors.projectName}</span>
            )}
          </div>

          {/* Business Entity Name */}
          <div>
            <label className="font-semibold text-dudex-text block mb-1">
              Business / Company Entity Name
            </label>
            <input
              type="text"
              placeholder="e.g. DudeX Innovations Private Limited"
              value={domainForm.businessName}
              onChange={(e) => setDomainForm({ ...domainForm, businessName: e.target.value })}
              className="input-dudex w-full"
            />
          </div>

          {/* Domain Name */}
          <div>
            <label className="font-semibold text-dudex-text block mb-1">
              Domain Name <span className="text-red-600">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. dudexai.com, rez1.in"
              value={domainForm.domainName}
              onChange={(e) => {
                setDomainForm({ ...domainForm, domainName: e.target.value });
                if (errors.domainName) setErrors({ ...errors, domainName: '' });
              }}
              className={`input-dudex w-full font-mono ${errors.domainName ? 'border-red-500' : ''}`}
              required
            />
            {errors.domainName && (
              <span className="text-[10px] text-red-600 mt-1 block">{errors.domainName}</span>
            )}
          </div>

          {/* Domain Provider */}
          <div>
            <label className="font-semibold text-dudex-text block mb-1">
              Domain Provider / Registrar <span className="text-red-600">*</span>
            </label>
            <CustomSelect
              value={domainForm.domainProvider}
              onChange={(val) => handleProviderChange(val)}
              options={[
                { value: 'Namecheap', label: 'Namecheap' },
                { value: 'GoDaddy', label: 'GoDaddy' },
                { value: 'Hostinger', label: 'Hostinger' },
                { value: 'Cloudflare', label: 'Cloudflare' },
                { value: 'Other', label: 'Other' },
              ]}
            />
          </div>

          {/* Custom Provider Name if Other */}
          {domainForm.domainProvider === 'Other' && (
            <div>
              <label className="font-semibold text-dudex-text block mb-1">
                Custom Provider Name
              </label>
              <input
                type="text"
                placeholder="Enter provider name"
                value={domainForm.customProviderName}
                onChange={(e) => setDomainForm({ ...domainForm, customProviderName: e.target.value })}
                className="input-dudex w-full"
              />
            </div>
          )}

          {/* Purchase Email */}
          <div>
            <label className="font-semibold text-dudex-text block mb-1">
              Purchase Email ID <span className="text-red-600">*</span>
            </label>
            <input
              type="email"
              placeholder="e.g. thoufiq2005ahamed@gmail.com"
              value={domainForm.purchaseEmail}
              onChange={(e) => {
                setDomainForm({ ...domainForm, purchaseEmail: e.target.value });
                if (errors.purchaseEmail) setErrors({ ...errors, purchaseEmail: '' });
              }}
              className={`input-dudex w-full ${errors.purchaseEmail ? 'border-red-500' : ''}`}
              required
            />
            {errors.purchaseEmail && (
              <span className="text-[10px] text-red-600 mt-1 block">{errors.purchaseEmail}</span>
            )}
          </div>

          {/* Purchase Date */}
          <div>
            <label className="font-semibold text-dudex-text block mb-1">Purchase Date</label>
            <CustomDatePicker
              value={domainForm.purchaseDate}
              onChange={(val) => setDomainForm({ ...domainForm, purchaseDate: val })}
              placeholder="Select purchase date"
            />
          </div>

          {/* Expiry Date */}
          <div>
            <label className="font-semibold text-dudex-text block mb-1">Expiry Date</label>
            <CustomDatePicker
              value={domainForm.expiryDate}
              onChange={(val) => setDomainForm({ ...domainForm, expiryDate: val })}
              placeholder="Select expiry date"
            />
          </div>

          {/* Renewal Date */}
          <div>
            <label className="font-semibold text-dudex-text block mb-1">Renewal Date</label>
            <CustomDatePicker
              value={domainForm.renewalDate}
              onChange={(val) => setDomainForm({ ...domainForm, renewalDate: val })}
              placeholder="Select renewal date"
            />
          </div>

          {/* Purchase Amount & Currency */}
          <div>
            <label className="font-semibold text-dudex-text block mb-1">Purchase Amount</label>
            <div className="flex gap-2">
              <CustomSelect
                value={domainForm.currency}
                onChange={(val) => setDomainForm({ ...domainForm, currency: val })}
                options={[
                  { value: 'INR', label: 'INR (₹)' },
                  { value: 'USD', label: 'USD ($)' },
                ]}
                className="w-28 shrink-0"
              />
              <input
                type="number"
                placeholder="Amount"
                value={domainForm.purchaseAmount}
                onChange={(e) => setDomainForm({ ...domainForm, purchaseAmount: e.target.value })}
                className="input-dudex flex-1 min-w-0"
              />
            </div>
          </div>

          {/* Auto Renew Switch */}
          <div className="flex items-center gap-2 pt-5">
            <input
              type="checkbox"
              id="autoRenew"
              checked={domainForm.autoRenew}
              onChange={(e) => setDomainForm({ ...domainForm, autoRenew: e.target.checked })}
              className="w-4 h-4 rounded text-dudex-primary focus:ring-dudex-secondary"
            />
            <label htmlFor="autoRenew" className="font-semibold text-dudex-text cursor-pointer">
              Enable Registrar Auto-Renew
            </label>
          </div>

          {/* Registrar Credentials Sub-box */}
          <div className="sm:col-span-2 lg:col-span-3 bg-dudex-bg/60 p-4 rounded-lg border border-dudex-border grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-semibold text-dudex-text block mb-1">
                Registrar Provider Username / Customer ID
              </label>
              <input
                type="text"
                placeholder="Account username"
                value={domainForm.providerUsername}
                onChange={(e) => setDomainForm({ ...domainForm, providerUsername: e.target.value })}
                className="input-dudex w-full font-mono"
              />
            </div>

            <div>
              <label className="font-semibold text-dudex-text block mb-1">
                Registrar Provider Password
              </label>
              <input
                type="text"
                placeholder="Account password"
                value={domainForm.providerPassword}
                onChange={(e) => setDomainForm({ ...domainForm, providerPassword: e.target.value })}
                className="input-dudex w-full font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="font-semibold text-dudex-text block mb-1">
                Registrar Login URL
              </label>
              <input
                type="url"
                value={domainForm.loginUrl}
                onChange={(e) => setDomainForm({ ...domainForm, loginUrl: e.target.value })}
                className="input-dudex w-full font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="font-semibold text-dudex-text block mb-1">Additional Notes</label>
              <textarea
                rows={2}
                placeholder="Important registration notes, DNS details, or nameservers..."
                value={domainForm.notes}
                onChange={(e) => setDomainForm({ ...domainForm, notes: e.target.value })}
                className="input-dudex w-full"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================== */}
      {/* SECTION 2: BUSINESS EMAIL ACCOUNTS (Zoho, Google, Outlook...)  */}
      {/* ============================================================== */}
      <section className="card-dudex overflow-hidden">
        <div className="p-4 sm:p-5 bg-dudex-bg border-b border-dudex-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-full bg-[#5B3828] text-white flex items-center justify-center text-xs font-bold">
              2
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-dudex-primary">
                Section 2: Business Email Accounts
              </h2>
              <p className="text-xs text-dudex-muted">
                Add Zoho, Google / Gmail, and Outlook business mailboxes with multiple alternate passwords
              </p>
            </div>
          </div>

          <span className="text-xs font-semibold px-2.5 py-1 rounded bg-white border border-dudex-border text-dudex-primary">
            {emails.length} Email Account{emails.length !== 1 ? 's' : ''} Added
          </span>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {/* Provider Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 border-b border-dudex-border pb-2">
            {[
              { id: 'zoho' as const, label: 'Zoho Mail' },
              { id: 'google' as const, label: 'Google / Gmail' },
              { id: 'outlook' as const, label: 'Outlook' },
              { id: 'other' as const, label: 'Other Provider' },
            ].map((tab) => (
              <button
                type="button"
                key={tab.id}
                onClick={() => setActiveEmailTab(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  activeEmailTab === tab.id
                    ? 'bg-[#5B3828] text-white shadow-sm'
                    : 'bg-dudex-bg dark:bg-[#2A1D17] text-dudex-text dark:text-[#EDE3D9] hover:bg-dudex-beige'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Quick Account Creator inside Tab */}
          <div className="bg-dudex-bg/60 dark:bg-[#1E1510]/80 p-3.5 sm:p-4 rounded-xl border border-dudex-border dark:border-[#3D2D24] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <span className="text-xs font-bold text-dudex-primary dark:text-[#EDE3D9] uppercase tracking-wider">
                + Add {activeEmailTab.toUpperCase()} Mailbox
              </span>
              <span className="text-[11px] text-dudex-muted dark:text-[#BAA79B]">
                Maintain Google and Zoho accounts separately even if same address is used
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">Email Address *</label>
                <input
                  type="email"
                  placeholder={`founder@${domainForm.domainName || 'domain.com'}`}
                  value={newEmail.email}
                  onChange={(e) => setNewEmail({ ...newEmail, email: e.target.value })}
                  className="input-dudex w-full font-mono"
                />
              </div>

              <div>
                <label className="font-semibold block mb-1">Display Name</label>
                <input
                  type="text"
                  placeholder="Founder / Team Inbox"
                  value={newEmail.accountDisplayName}
                  onChange={(e) => setNewEmail({ ...newEmail, accountDisplayName: e.target.value })}
                  className="input-dudex w-full"
                />
              </div>

              <div>
                <label className="font-semibold block mb-1">Account Password</label>
                <input
                  type="text"
                  placeholder="Password"
                  value={newEmail.password}
                  onChange={(e) => setNewEmail({ ...newEmail, password: e.target.value })}
                  className="input-dudex w-full font-mono"
                />
              </div>
            </div>

            {/* Alternate Credentials Sub-builder */}
            <div className="bg-white dark:bg-[#231914] p-3 rounded-lg border border-dudex-border dark:border-[#3D2D24] space-y-2 text-xs">
              <span className="font-semibold text-dudex-primary dark:text-[#EDE3D9] block text-[11px]">
                Alternate Credentials / Secondary Passwords (Optional):
              </span>
              {newEmail.alternateCredentials.map((alt) => (
                <div key={alt.id} className="flex items-center justify-between font-mono bg-dudex-bg dark:bg-[#1C130E] p-1.5 rounded text-[11px] border border-dudex-border/40">
                  <span className="truncate mr-2">{alt.label}: <strong>{alt.value}</strong></span>
                  <button
                    type="button"
                    onClick={() =>
                      setNewEmail((prev) => ({
                        ...prev,
                        alternateCredentials: prev.alternateCredentials.filter((a) => a.id !== alt.id),
                      }))
                    }
                    className="text-red-500 hover:text-red-700 p-0.5 shrink-0"
                    title="Remove credential"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  type="text"
                  placeholder="Credential Label (e.g. SMTP Pass, App Secret)"
                  value={altLabel}
                  onChange={(e) => setAltLabel(e.target.value)}
                  className="input-dudex flex-1 min-w-0 text-xs"
                />
                <input
                  type="text"
                  placeholder="Secret Value"
                  value={altVal}
                  onChange={(e) => setAltVal(e.target.value)}
                  className="input-dudex flex-1 min-w-0 text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={handleAddAltCred}
                  className="btn-secondary text-xs py-1.5 px-3 shrink-0 whitespace-nowrap w-full sm:w-auto"
                >
                  + Add Alternate
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleAddEmailToList}
                className="btn-primary text-xs py-1.5 px-4"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Save Email to Draft List</span>
              </button>
            </div>
          </div>

          {/* List of Added Email Accounts */}
          {emails.length > 0 && (
            <div className="space-y-2">
              <span className="text-xs font-bold text-dudex-primary uppercase tracking-wider block">
                Staged Email Accounts ({emails.length})
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {emails.map((e, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-white rounded-lg border border-dudex-border shadow-subtle flex items-start justify-between text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-dudex-primary">{e.accountDisplayName}</span>
                        <span className="text-[10px] uppercase font-semibold px-1 rounded bg-dudex-bg text-dudex-secondary">
                          {e.provider}
                        </span>
                      </div>
                      <span className="font-mono text-dudex-text font-medium block mt-1">
                        {e.email}
                      </span>
                      {e.password && (
                        <span className="text-[11px] font-mono text-gray-500 block">
                          Pass: ••••••••••••
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setEmails((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-red-500 hover:text-red-700 p-1"
                      title="Remove"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ============================================================== */}
      {/* SECTION 3: DEVELOPMENT AND WEBSITE ACCOUNTS                     */}
      {/* GitHub, Supabase & Hosting                                     */}
      {/* ============================================================== */}
      <section className="card-dudex overflow-hidden">
        <div className="p-4 sm:p-5 bg-dudex-bg border-b border-dudex-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-full bg-[#5B3828] text-white flex items-center justify-center text-xs font-bold">
              3
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-dudex-primary">
                Section 3: Development & Website Accounts
              </h2>
              <p className="text-xs text-dudex-muted">
                Configure GitHub code repositories, Supabase backend databases, and website hosting
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {/* 3.A GitHub Form */}
          <div className="bg-dudex-bg/60 p-4 rounded-xl border border-dudex-border space-y-3 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Code className="w-4 h-4 text-dudex-primary" />
                <span className="font-bold text-sm text-dudex-primary">A. GitHub Repository</span>
              </div>
              <button
                type="button"
                onClick={handleAddGitHubToList}
                className="btn-secondary text-xs py-1 px-3"
              >
                + Add GitHub Account
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="font-semibold block mb-1">GitHub Username</label>
                <input
                  type="text"
                  placeholder="Username / Org"
                  value={ghForm.username}
                  onChange={(e) => setGhForm({ ...ghForm, username: e.target.value })}
                  className="input-dudex w-full font-mono"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Login Email</label>
                <input
                  type="email"
                  placeholder="team@dudexai.com"
                  value={ghForm.loginEmail}
                  onChange={(e) => setGhForm({ ...ghForm, loginEmail: e.target.value })}
                  className="input-dudex w-full"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Repository Name</label>
                <input
                  type="text"
                  placeholder="repository-name"
                  value={ghForm.repoName}
                  onChange={(e) => setGhForm({ ...ghForm, repoName: e.target.value })}
                  className="input-dudex w-full font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-semibold block mb-1">Repository URL</label>
                <input
                  type="url"
                  placeholder="https://github.com/dudexinnovations/..."
                  value={ghForm.repoUrl}
                  onChange={(e) => setGhForm({ ...ghForm, repoUrl: e.target.value })}
                  className="input-dudex w-full font-mono"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Password / Personal Access Token</label>
                <input
                  type="text"
                  placeholder="Token / Secret"
                  value={ghForm.passwordOrSecret}
                  onChange={(e) => setGhForm({ ...ghForm, passwordOrSecret: e.target.value })}
                  className="input-dudex w-full font-mono"
                />
              </div>
            </div>

            {githubList.length > 0 && (
              <div className="pt-2 flex flex-wrap gap-2">
                {githubList.map((g, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white border border-dudex-border text-xs font-mono"
                  >
                    <span>{g.repoName || g.username || 'GitHub Account'}</span>
                    <button
                      type="button"
                      onClick={() => setGithubList((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-red-500"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* 3.B Supabase Form */}
          <div className="bg-dudex-bg/60 p-4 rounded-xl border border-dudex-border space-y-3 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-700" />
                <span className="font-bold text-sm text-dudex-primary">B. Supabase Database</span>
              </div>
              <button
                type="button"
                onClick={handleAddSupabaseToList}
                className="btn-secondary text-xs py-1 px-3"
              >
                + Add Supabase Account
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="font-semibold block mb-1">Project Name</label>
                <input
                  type="text"
                  placeholder="e.g. prod-db-cluster"
                  value={sbForm.projectName}
                  onChange={(e) => setSbForm({ ...sbForm, projectName: e.target.value })}
                  className="input-dudex w-full"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Login Email</label>
                <input
                  type="email"
                  placeholder="Database login email"
                  value={sbForm.loginEmail}
                  onChange={(e) => setSbForm({ ...sbForm, loginEmail: e.target.value })}
                  className="input-dudex w-full"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Project Reference ID</label>
                <input
                  type="text"
                  placeholder="ref_xxxx_01"
                  value={sbForm.projectRefId}
                  onChange={(e) => setSbForm({ ...sbForm, projectRefId: e.target.value })}
                  className="input-dudex w-full font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="font-semibold block mb-1">Password / Secret Key</label>
                <input
                  type="text"
                  placeholder="Database password / secret"
                  value={sbForm.password}
                  onChange={(e) => setSbForm({ ...sbForm, password: e.target.value })}
                  className="input-dudex w-full font-mono"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Password Type</label>
                <CustomSelect
                  value={sbForm.passwordType}
                  onChange={(val) => setSbForm({ ...sbForm, passwordType: val })}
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
              <div>
                <label className="font-semibold block mb-1">Supabase Dashboard URL</label>
                <input
                  type="url"
                  placeholder="https://supabase.com/dashboard"
                  value={sbForm.dashboardUrl}
                  onChange={(e) => setSbForm({ ...sbForm, dashboardUrl: e.target.value })}
                  className="input-dudex w-full font-mono"
                />
              </div>
            </div>

            {supabaseList.length > 0 && (
              <div className="pt-2 flex flex-wrap gap-2">
                {supabaseList.map((s, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white border border-dudex-border text-xs font-mono"
                  >
                    <span>{s.projectName || 'Supabase Cluster'}</span>
                    <button
                      type="button"
                      onClick={() => setSupabaseList((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-red-500"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* 3.C Hosting Form */}
          <div className="bg-dudex-bg/60 p-4 rounded-xl border border-dudex-border space-y-3 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Server className="w-4 h-4 text-dudex-secondary" />
                <span className="font-bold text-sm text-dudex-primary">C. Website Hosting</span>
              </div>
              <button
                type="button"
                onClick={handleAddHostingToList}
                className="btn-secondary text-xs py-1 px-3"
              >
                + Add Hosting Account
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="font-semibold block mb-1">Hosting Provider</label>
                <CustomSelect
                  value={hostForm.provider}
                  onChange={(val) => setHostForm({ ...hostForm, provider: val })}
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
                <label className="font-semibold block mb-1">Account Email</label>
                <input
                  type="email"
                  placeholder="Hosting account email"
                  value={hostForm.accountEmail}
                  onChange={(e) => setHostForm({ ...hostForm, accountEmail: e.target.value })}
                  className="input-dudex w-full"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Website URL</label>
                <input
                  type="url"
                  placeholder={`https://${domainForm.domainName || 'example.com'}`}
                  value={hostForm.websiteUrl}
                  onChange={(e) => setHostForm({ ...hostForm, websiteUrl: e.target.value })}
                  className="input-dudex w-full font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="font-semibold block mb-1">Password / Access Token</label>
                <input
                  type="text"
                  placeholder="Hosting password / API token"
                  value={hostForm.password}
                  onChange={(e) => setHostForm({ ...hostForm, password: e.target.value })}
                  className="input-dudex w-full font-mono"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Password Type</label>
                <CustomSelect
                  value={hostForm.passwordType}
                  onChange={(val) => setHostForm({ ...hostForm, passwordType: val })}
                  options={[
                    { value: 'Account Password', label: 'Account Password' },
                    { value: 'API Access Token', label: 'API Access Token' },
                    { value: 'Deploy Hook Secret', label: 'Deploy Hook Secret' },
                    { value: 'SSH Key / Secret', label: 'SSH Key / Secret' },
                    { value: 'Custom Password', label: 'Custom Password' },
                  ]}
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Hosting Plan</label>
                <input
                  type="text"
                  placeholder="e.g. Edge Cloud, Pro Team"
                  value={hostForm.hostingPlan}
                  onChange={(e) => setHostForm({ ...hostForm, hostingPlan: e.target.value })}
                  className="input-dudex w-full"
                />
              </div>
            </div>

            {hostingList.length > 0 && (
              <div className="pt-2 flex flex-wrap gap-2">
                {hostingList.map((h, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white border border-dudex-border text-xs"
                  >
                    <span>{h.provider}</span>
                    <button
                      type="button"
                      onClick={() => setHostingList((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-red-500"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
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
        <div className="p-4 sm:p-5 bg-dudex-bg border-b border-dudex-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-full bg-[#5B3828] text-white flex items-center justify-center text-xs font-bold">
              4
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-dudex-primary">
                Section 4: Other Information & Dynamic Services
              </h2>
              <p className="text-xs text-dudex-muted">
                Add payment gateways (e.g. PhonePe), DGFT Import & Export certifications, or custom portals with unlimited fields
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {/* Custom Section Builder */}
          <div className="bg-dudex-bg/60 p-4 rounded-xl border border-dudex-border space-y-4 text-xs">
            <span className="font-bold text-sm text-dudex-primary block">
              + Configure Dynamic Business Section
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-semibold block mb-1">Section Title</label>
                <input
                  type="text"
                  placeholder="e.g. PhonePe Gateway, Import & Export Portal"
                  value={customSecTitle}
                  onChange={(e) => setCustomSecTitle(e.target.value)}
                  className="input-dudex w-full"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Service / Entity Name</label>
                <input
                  type="text"
                  placeholder="e.g. DGFT License, Merchant Gateway"
                  value={customSecServiceName}
                  onChange={(e) => setCustomSecServiceName(e.target.value)}
                  className="input-dudex w-full"
                />
              </div>
            </div>

            {/* Fields Sub-list */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-dudex-primary">Custom Fields:</span>
                <button
                  type="button"
                  onClick={handleAddCustomField}
                  className="text-xs text-dudex-secondary hover:underline font-semibold"
                >
                  + Add Another Field
                </button>
              </div>

              {customSecFields.map((f, i) => (
                <div
                  key={f.id}
                  className="flex flex-col sm:flex-row sm:items-center gap-2 bg-white dark:bg-[#231914] p-2.5 rounded-lg border border-dudex-border dark:border-[#3D2D24]"
                >
                  <input
                    type="text"
                    value={f.label}
                    onChange={(e) => {
                      const updated = [...customSecFields];
                      updated[i].label = e.target.value;
                      setCustomSecFields(updated);
                    }}
                    placeholder="Field Label (e.g. API Key, Portal URL)"
                    className="input-dudex w-full sm:w-1/3 min-w-0 text-xs"
                  />
                  <div className="flex items-center gap-2 flex-1 min-w-0 w-full">
                    <input
                      type="text"
                      value={f.value}
                      onChange={(e) => {
                        const updated = [...customSecFields];
                        updated[i].value = e.target.value;
                        setCustomSecFields(updated);
                      }}
                      placeholder="Field Value"
                      className="input-dudex flex-1 min-w-0 text-xs font-mono"
                    />
                    <CustomSelect
                      value={f.type}
                      onChange={(val) => {
                        const updated = [...customSecFields];
                        updated[i].type = val;
                        setCustomSecFields(updated);
                      }}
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
                      onClick={() => setCustomSecFields((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-red-500 hover:text-red-700 p-1 shrink-0"
                      title="Remove field"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-semibold block mb-1">Supporting Document Name (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Merchant_Agreement.pdf"
                  value={customSecDoc}
                  onChange={(e) => setCustomSecDoc(e.target.value)}
                  className="input-dudex w-full font-mono"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Notes</label>
                <input
                  type="text"
                  placeholder="Notes about this service"
                  value={customSecNotes}
                  onChange={(e) => setCustomSecNotes(e.target.value)}
                  className="input-dudex w-full"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleAddCustomSectionToList}
                className="btn-primary text-xs py-1.5 px-4"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Save Section to Draft</span>
              </button>
            </div>
          </div>

          {/* Staged custom sections */}
          {customSections.length > 0 && (
            <div className="space-y-3">
              <span className="text-xs font-bold text-dudex-primary uppercase tracking-wider block">
                Staged Custom Sections ({customSections.length})
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {customSections.map((sec, i) => (
                  <div
                    key={i}
                    className="p-3 bg-white rounded-lg border border-dudex-border shadow-subtle flex items-start justify-between text-xs"
                  >
                    <div>
                      <span className="font-bold text-dudex-primary">{sec.title}</span>
                      <span className="text-[11px] text-dudex-muted block mt-0.5">
                        {sec.fields.length} custom fields configured
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCustomSections((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-red-500 hover:text-red-700 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ============================================================== */}
      {/* SECTION 5: IMPORTANT NOTES (OPTIONAL LINE-BY-LINE / DESCRIPTION) */}
      {/* ============================================================== */}
      <section className="card-dudex overflow-hidden">
        <div className="p-4 sm:p-5 bg-dudex-bg border-b border-dudex-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start sm:items-center gap-2.5">
            <span className="w-7 h-7 rounded-full bg-[#5B3828] text-white flex items-center justify-center text-xs font-bold shrink-0">
              5
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-dudex-primary">
                Section 5: Important Notes
              </h2>
              <p className="text-xs text-dudex-muted">
                Add critical reminders, DNS/billing remarks, or instructions line by line or as a full description (Optional)
              </p>
            </div>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded bg-white dark:bg-[#231914] border border-dudex-border text-dudex-secondary self-start sm:self-center shrink-0">
            Optional Section
          </span>
        </div>

        <div className="p-4 sm:p-6 space-y-4 text-xs">
          {/* Quick Line-by-Line Note Adder */}
          <div className="bg-dudex-bg/60 dark:bg-[#1E1510]/80 p-3.5 sm:p-4 rounded-xl border border-dudex-border space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <label className="font-bold text-dudex-primary flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-dudex-secondary" />
                <span>Quick Line-by-Line Note Entry</span>
              </label>
              <span className="text-[11px] text-dudex-muted">
                Add bullet points one line at a time, or type directly in the box below
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                type="text"
                placeholder="Type a note line (e.g. Renew Cloudflare SSL before Dec 2026)..."
                value={importantNoteLine}
                onChange={(e) => setImportantNoteLine(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddImportantNoteLine();
                  }
                }}
                className="input-dudex flex-1 min-w-0 text-xs"
              />
              <button
                type="button"
                onClick={handleAddImportantNoteLine}
                className="btn-secondary text-xs py-2 px-3.5 shrink-0 whitespace-nowrap w-full sm:w-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Note Line</span>
              </button>
            </div>
          </div>

          {/* Full Description / Multi-line Notes Editor */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="font-semibold text-dudex-text">
                Important Notes / Description
              </label>
              {domainForm.importantNotes.trim() && (
                <button
                  type="button"
                  onClick={() => setDomainForm({ ...domainForm, importantNotes: '' })}
                  className="text-[11px] text-red-600 hover:underline font-medium"
                >
                  Clear Notes
                </button>
              )}
            </div>
            <textarea
              rows={5}
              placeholder={"Write detailed description or multiple line-by-line notes here...\nExample:\n• Auto-renewal disabled — manual UPI check needed\n• DNS managed via Cloudflare\n• Primary point of contact: founderdx@gmail.com"}
              value={domainForm.importantNotes}
              onChange={(e) => setDomainForm({ ...domainForm, importantNotes: e.target.value })}
              className="input-dudex w-full leading-relaxed"
            />
          </div>
        </div>
      </section>

      {/* Bottom Floating Action Bar */}
      <div className="p-4 bg-white rounded-xl border border-dudex-border shadow-elevated flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="text-xs text-dudex-muted hidden sm:block">
          All sections will be committed to DudeX Innovations Supabase storage immediately.
        </div>
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full sm:w-auto justify-end">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="btn-secondary text-xs sm:text-sm py-2.5 px-4 w-full sm:w-auto"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn-primary text-xs sm:text-sm py-2.5 px-6 shadow-sm w-full sm:w-auto"
          >
            <Save className="w-4 h-4" />
            <span>Save Domain & Open Details</span>
          </button>
        </div>
      </div>
    </form>
  );
};

