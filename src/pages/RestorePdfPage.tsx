import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { parsePdfDocument, ParsedPDFBackupResult } from '../utils/pdfParser';
import {
  UploadCloud,
  FileCheck,
  AlertTriangle,
  CheckCircle2,
  Database,
  Globe,
  Mail,
  Github,
  Server,
  Cloud,
  Layers,
  Share2,
  CalendarClock,
  ArrowRight,
  Eye,
  RefreshCw,
  Copy,
  Check,
  FileText,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

export const RestorePdfPage: React.FC = () => {
  const { restoreFromBackup, isDbConnected, showToast, syncWithSupabase } = useApp();
  const navigate = useNavigate();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isParsing, setIsParsing] = useState<boolean>(false);
  const [parseProgress, setParseProgress] = useState<string>('');
  const [parseResult, setParseResult] = useState<ParsedPDFBackupResult | null>(null);
  const [activeTab, setActiveTab] = useState<'domains' | 'emails' | 'tech' | 'custom' | 'social' | 'products'>('domains');
  const [isRestoring, setIsRestoring] = useState<boolean>(false);
  const [restoreSuccess, setRestoreSuccess] = useState<boolean>(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState<boolean>(false);
  const [sqlModalOpen, setSqlModalOpen] = useState<boolean>(false);
  const [copiedSql, setCopiedSql] = useState<boolean>(false);

  // Drag and Drop State
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        processPdfFile(file);
      } else {
        showToast('Please upload a valid PDF document (.pdf)', 'warning');
      }
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      processPdfFile(file);
    }
  };

  const processPdfFile = async (file: File) => {
    setSelectedFile(file);
    setIsParsing(true);
    setParseResult(null);
    setRestoreSuccess(false);

    try {
      setParseProgress('Reading PDF document streams...');
      await new Promise((r) => setTimeout(r, 200));

      setParseProgress('Scanning corporate domain tables & registration data...');
      await new Promise((r) => setTimeout(r, 300));

      setParseProgress('Extracting business emails, development accounts & social media...');
      const result = await parsePdfDocument(file);

      if (!result.success) {
        throw new Error(result.error || 'Failed to extract content from PDF');
      }

      setParseResult(result);
      showToast(
        `PDF parsed successfully! Extracted ${result.stats.domainsCount} domains & ${result.stats.productsCount} products.`,
        'success'
      );
    } catch (err: any) {
      console.error('[Restore Page] Parse error:', err);
      showToast(err.message || 'Error parsing PDF document', 'error');
    } finally {
      setIsParsing(false);
      setParseProgress('');
    }
  };

  const handleConfirmRestore = async () => {
    if (!parseResult) return;
    setConfirmModalOpen(false);
    setIsRestoring(true);

    try {
      const res = await restoreFromBackup(parseResult.data);
      if (res.success) {
        setRestoreSuccess(true);
        await syncWithSupabase();
        showToast('All company records successfully restored to Supabase & live website!', 'success');
      } else {
        showToast(res.message || 'Failed to complete restore', 'error');
        setSqlModalOpen(true);
      }
    } catch (err: any) {
      showToast(`Restoration failed: ${err.message}`, 'error');
      setSqlModalOpen(true);
    } finally {
      setIsRestoring(false);
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setParseResult(null);
    setRestoreSuccess(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const generateRestoreSql = (): string => {
    if (!parseResult) return '-- No data parsed yet';

    const { domains, emailAccounts, githubAccounts, supabaseAccounts, hostingAccounts, customSections, socialAccounts, products } = parseResult.data;

    let sql = `-- ==============================================================================\n`;
    sql += `-- DudeX Innovations Company Hub — Complete Restoration & Permissions Script\n`;
    sql += `-- Generated from PDF Backup: ${selectedFile?.name || 'DudeX_Complete_Records.pdf'}\n`;
    sql += `-- Timestamp: ${new Date().toISOString()}\n`;
    sql += `-- ==============================================================================\n\n`;

    sql += `-- ------------------------------------------------------------------------------\n`;
    sql += `-- STEP 1: SCHEMA COMPATIBILITY & CONFIGURE RLS POLICIES\n`;
    sql += `-- ------------------------------------------------------------------------------\n`;
    sql += `ALTER TABLE public.domains ADD COLUMN IF NOT EXISTS important_notes TEXT;\n`;
    sql += `ALTER TABLE public.domain_emails ALTER COLUMN domain_id DROP NOT NULL;\n\n`;

    sql += `ALTER TABLE public.domains ENABLE ROW LEVEL SECURITY;\n`;
    sql += `DROP POLICY IF EXISTS "allow_all_domains" ON public.domains;\n`;
    sql += `CREATE POLICY "allow_all_domains" ON public.domains FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);\n\n`;

    sql += `ALTER TABLE public.domain_emails ENABLE ROW LEVEL SECURITY;\n`;
    sql += `DROP POLICY IF EXISTS "allow_all_domain_emails" ON public.domain_emails;\n`;
    sql += `CREATE POLICY "allow_all_domain_emails" ON public.domain_emails FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);\n\n`;

    sql += `ALTER TABLE public.domain_github_accounts ENABLE ROW LEVEL SECURITY;\n`;
    sql += `DROP POLICY IF EXISTS "allow_all_github" ON public.domain_github_accounts;\n`;
    sql += `CREATE POLICY "allow_all_github" ON public.domain_github_accounts FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);\n\n`;

    sql += `ALTER TABLE public.domain_supabase_accounts ENABLE ROW LEVEL SECURITY;\n`;
    sql += `DROP POLICY IF EXISTS "allow_all_supabase_acc" ON public.domain_supabase_accounts;\n`;
    sql += `CREATE POLICY "allow_all_supabase_acc" ON public.domain_supabase_accounts FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);\n\n`;

    sql += `ALTER TABLE public.domain_hosting_accounts ENABLE ROW LEVEL SECURITY;\n`;
    sql += `DROP POLICY IF EXISTS "allow_all_hosting" ON public.domain_hosting_accounts;\n`;
    sql += `CREATE POLICY "allow_all_hosting" ON public.domain_hosting_accounts FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);\n\n`;

    sql += `ALTER TABLE public.domain_custom_sections ENABLE ROW LEVEL SECURITY;\n`;
    sql += `DROP POLICY IF EXISTS "allow_all_custom_sections" ON public.domain_custom_sections;\n`;
    sql += `CREATE POLICY "allow_all_custom_sections" ON public.domain_custom_sections FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);\n\n`;

    sql += `ALTER TABLE public.social_media_accounts ENABLE ROW LEVEL SECURITY;\n`;
    sql += `DROP POLICY IF EXISTS "allow_all_social_media" ON public.social_media_accounts;\n`;
    sql += `CREATE POLICY "allow_all_social_media" ON public.social_media_accounts FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);\n\n`;

    sql += `ALTER TABLE public.product_subscriptions ENABLE ROW LEVEL SECURITY;\n`;
    sql += `DROP POLICY IF EXISTS "allow_all_product_subscriptions" ON public.product_subscriptions;\n`;
    sql += `CREATE POLICY "allow_all_product_subscriptions" ON public.product_subscriptions FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);\n\n`;

    sql += `ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;\n`;
    sql += `DROP POLICY IF EXISTS "allow_all_admin_users" ON public.admin_users;\n`;
    sql += `CREATE POLICY "allow_all_admin_users" ON public.admin_users FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);\n\n`;

    sql += `-- ------------------------------------------------------------------------------\n`;
    sql += `-- STEP 2: PROVISION SUPER ADMINISTRATOR IN admin_users\n`;
    sql += `-- ------------------------------------------------------------------------------\n`;
    sql += `INSERT INTO public.admin_users (id, auth_user_id, email, role, is_active)\n`;
    sql += `VALUES (\n`;
    sql += `    gen_random_uuid(),\n`;
    sql += `    COALESCE((SELECT id FROM auth.users WHERE LOWER(email) = 'founderdx@gmail.com' LIMIT 1), 'a0000000-0000-0000-0000-000000000001'::uuid),\n`;
    sql += `    'founderdx@gmail.com',\n`;
    sql += `    'super_admin',\n`;
    sql += `    TRUE\n`;
    sql += `) ON CONFLICT (email) DO UPDATE SET role = 'super_admin', is_active = TRUE;\n\n`;

    sql += `-- ------------------------------------------------------------------------------\n`;
    sql += `-- STEP 3: RESTORE DATA RECORDS\n`;
    sql += `-- ------------------------------------------------------------------------------\n`;

    // 1. Domains
    if (domains && domains.length > 0) {
      sql += `-- 1. Restore Domains (${domains.length} records)\n`;
      sql += `INSERT INTO public.domains (\n`;
      sql += `    id, project_name, business_name, domain_name, domain_provider,\n`;
      sql += `    purchase_email, purchase_amount, currency, auto_renew, login_url, notes, important_notes, status\n`;
      sql += `) VALUES\n`;
      const domRows = domains.map((d) => {
        const pEmail = d.purchaseEmail.replace(/'/g, "''");
        const pName = d.projectName.replace(/'/g, "''");
        const bName = (d.businessName || d.projectName).replace(/'/g, "''");
        const dName = d.domainName.replace(/'/g, "''");
        const prov = d.domainProvider.replace(/'/g, "''");
        const amt = d.purchaseAmount || 0;
        const login = (d.loginUrl || '').replace(/'/g, "''");
        const notes = (d.notes || '').replace(/'/g, "''");
        const impNotes = (d.importantNotes || '').replace(/'/g, "''");
        return `('${d.id}', '${pName}', '${bName}', '${dName}', '${prov}', '${pEmail}', ${amt}, '${d.currency || 'INR'}', ${d.autoRenew}, '${login}', '${notes}', '${impNotes}', '${d.status || 'needs_verification'}')`;
      });
      sql += domRows.join(',\n');
      sql += `\nON CONFLICT (id) DO UPDATE SET\n`;
      sql += `    project_name = EXCLUDED.project_name,\n`;
      sql += `    business_name = EXCLUDED.business_name,\n`;
      sql += `    domain_name = EXCLUDED.domain_name,\n`;
      sql += `    notes = EXCLUDED.notes,\n`;
      sql += `    important_notes = EXCLUDED.important_notes,\n`;
      sql += `    purchase_amount = EXCLUDED.purchase_amount;\n\n`;
    }

    // 2. Email Accounts (supports both domain-linked and standalone emails with passwords)
    if (emailAccounts && emailAccounts.length > 0) {
      sql += `-- 2. Restore Company & Domain Email Accounts (${emailAccounts.length} records)\n`;
      sql += `INSERT INTO public.domain_emails (\n`;
      sql += `    id, domain_id, provider, account_display_name, email, username, password, two_factor_status, verification_status, notes\n`;
      sql += `) VALUES\n`;
      const emRows = emailAccounts.map((e) => {
        const domSql = e.domainId ? `'${e.domainId.replace(/'/g, "''")}'` : 'NULL';
        const dName = (e.accountDisplayName || 'Account').replace(/'/g, "''");
        const em = e.email.replace(/'/g, "''");
        const uname = (e.username || '').replace(/'/g, "''");
        const pass = (e.password || '').replace(/'/g, "''");
        const notes = (e.notes || '').replace(/'/g, "''");
        return `('${e.id}', ${domSql}, '${e.provider}', '${dName}', '${em}', '${uname}', '${pass}', '${e.twoFactorStatus || 'Enabled'}', '${e.verificationStatus || 'Needs Verification'}', '${notes}')`;
      });
      sql += emRows.join(',\n');
      sql += `\nON CONFLICT (id) DO UPDATE SET domain_id = EXCLUDED.domain_id, email = EXCLUDED.email, password = EXCLUDED.password, account_display_name = EXCLUDED.account_display_name;\n\n`;
    }

    // 3. Social Media Accounts
    if (socialAccounts && socialAccounts.length > 0) {
      sql += `-- 3. Restore Social Media Accounts (${socialAccounts.length} records)\n`;
      sql += `INSERT INTO public.social_media_accounts (\n`;
      sql += `    id, platform, business_name, account_name, username, login_email, password, profile_url, verification_status\n`;
      sql += `) VALUES\n`;
      const socRows = socialAccounts.map((s) => {
        const u = s.username.replace(/'/g, "''");
        const em = s.loginEmail.replace(/'/g, "''");
        const p = (s.password || '').replace(/'/g, "''");
        const purl = (s.profileUrl || '').replace(/'/g, "''");
        return `('${s.id}', '${s.platform}', '${s.businessName.replace(/'/g, "''")}', '${s.accountName.replace(/'/g, "''")}', '${u}', '${em}', '${p}', '${purl}', 'Verified')`;
      });
      sql += socRows.join(',\n');
      sql += `\nON CONFLICT (id) DO UPDATE SET username = EXCLUDED.username, password = EXCLUDED.password;\n\n`;
    }

    // 4. Products
    if (products && products.length > 0) {
      sql += `-- 4. Restore Product Subscriptions (${products.length} records)\n`;
      sql += `INSERT INTO public.product_subscriptions (\n`;
      sql += `    id, name, associated_domain_id, associated_domain_name, subscription_amount, currency,\n`;
      sql += `    renewal_date, renewal_time, renewal_day, billing_frequency, customer, reminder_config, payment_status\n`;
      sql += `) VALUES\n`;
      const pRows = products.map((p) => {
        const custJson = JSON.stringify(p.customer).replace(/'/g, "''");
        const remJson = JSON.stringify(p.reminderConfig).replace(/'/g, "''");
        return `('${p.id}', '${p.name.replace(/'/g, "''")}', '${p.associatedDomainId || ''}', '${p.associatedDomainName || ''}', ${p.subscriptionAmount}, '${p.currency || 'INR'}', '${p.renewalDate}', '${p.renewalTime || '09:00'}', ${p.renewalDay || 15}, '${p.billingFrequency}', '${custJson}'::jsonb, '${remJson}'::jsonb, '${p.paymentStatus}')`;
      });
      sql += pRows.join(',\n');
      sql += `\nON CONFLICT (id) DO UPDATE SET subscription_amount = EXCLUDED.subscription_amount, renewal_date = EXCLUDED.renewal_date;\n\n`;
    }

    return sql;
  };

  const handleCopySql = () => {
    navigator.clipboard.writeText(generateRestoreSql());
    setCopiedSql(true);
    showToast('SQL script copied to clipboard!', 'info');
    setTimeout(() => setCopiedSql(false), 2000);
  };

  return (
    <div className="space-y-8 max-w-5xl xl:max-w-6xl 2xl:max-w-7xl mx-auto pb-12 animate-in fade-in duration-150">
      {/* Page Header */}
      <div className="text-center space-y-3 pb-4 border-b border-dudex-border dark:border-[#3D2D24]">
        <div className="w-14 h-14 rounded-2xl bg-white dark:bg-[#EDE3D9] border border-dudex-border dark:border-[#463226] shadow-card mx-auto flex items-center justify-center p-2">
          <UploadCloud className="w-8 h-8 text-dudex-primary" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-dudex-primary dark:text-[#EDE3D9] tracking-tight">
          Restore Database from PDF Backup
        </h1>
        <p className="text-xs sm:text-sm text-dudex-muted dark:text-[#BAA79B] max-w-2xl mx-auto leading-relaxed">
          Upload any official Company Records PDF previously downloaded from the hub. If your Supabase database was cleared, corrupted, or erased, this engine automatically extracts all 5 corporate domains, technical accounts, dynamic custom services, social media profiles, and product subscriptions and restores them into Supabase and the live website.
        </p>
      </div>

      {/* Supabase Connection Status Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-xl bg-white dark:bg-[#231914] border border-dudex-border dark:border-[#3D2D24] shadow-subtle text-xs">
        <div className="flex items-center gap-2.5">
          <Database className={`w-4 h-4 ${isDbConnected ? 'text-emerald-600' : 'text-amber-500'}`} />
          <span className="text-dudex-text dark:text-[#EDE3D9]">
            Supabase Target Status:{' '}
            <strong className={isDbConnected ? 'text-emerald-600' : 'text-amber-500'}>
              {isDbConnected ? 'Connected & Ready for Database Restore' : 'Standalone / Checking Connection'}
            </strong>
          </span>
        </div>
        <div className="flex items-center gap-2 text-dudex-muted dark:text-[#BAA79B]">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>Idempotent Upsert (Safe Overwrites)</span>
        </div>
      </div>

      {/* Upload Dropzone */}
      {!parseResult && !isParsing && (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`p-10 sm:p-14 rounded-2xl border-2 border-dashed text-center cursor-pointer transition-all duration-200 ${
            isDragging
              ? 'border-dudex-secondary bg-dudex-beige/40 dark:bg-[#3D2D24]/40 scale-[1.01]'
              : 'border-dudex-border dark:border-[#463226] bg-white dark:bg-[#231914] hover:border-dudex-secondary dark:hover:border-dudex-secondary hover:bg-[#FAF7F3] dark:hover:bg-[#2D201A]'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            onChange={handleFileInputChange}
            className="hidden"
          />

          <div className="w-16 h-16 rounded-2xl bg-[#EDE3D9] dark:bg-[#3D2D24] text-dudex-primary dark:text-[#EDE3D9] flex items-center justify-center mx-auto mb-4 shadow-subtle">
            <UploadCloud className="w-8 h-8" />
          </div>

          <h3 className="text-base sm:text-lg font-bold text-dudex-primary dark:text-[#EDE3D9] mb-1">
            Click to Upload or Drag &amp; Drop PDF Backup
          </h3>
          <p className="text-xs text-dudex-muted dark:text-[#BAA79B] max-w-md mx-auto mb-4">
            Select the <strong>DudeX Innovations Complete Company Records PDF</strong> (10-page audit document or single domain export).
          </p>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-dudex-bg dark:bg-[#3D2D24] text-dudex-secondary dark:text-[#D4A373] border border-dudex-border dark:border-[#463226]">
            Supports all generated Company Hub PDFs
          </span>
        </div>
      )}

      {/* Parsing Progress Indicator */}
      {isParsing && (
        <div className="card-dudex p-10 bg-white dark:bg-[#231914] border border-dudex-border dark:border-[#3D2D24] text-center space-y-4">
          <div className="w-12 h-12 border-4 border-dudex-secondary border-t-transparent rounded-full animate-spin mx-auto" />
          <h3 className="text-base font-bold text-dudex-primary dark:text-[#EDE3D9]">
            Extracting Records from PDF Backup...
          </h3>
          <p className="text-xs text-dudex-muted dark:text-[#BAA79B] animate-pulse">
            {parseProgress || 'Reading tables and data...'}
          </p>
        </div>
      )}

      {/* Extracted Data Verification Dashboard */}
      {parseResult && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* File Card & Control Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-white dark:bg-[#231914] border border-dudex-border dark:border-[#3D2D24] shadow-subtle">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                <FileCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-dudex-primary dark:text-[#EDE3D9]">
                  {selectedFile?.name || 'Company_Records_Backup.pdf'}
                </h3>
                <span className="text-[11px] text-dudex-muted dark:text-[#BAA79B]">
                  Extraction Mode: <strong className="text-dudex-primary dark:text-[#EDE3D9]">{parseResult.source === 'embedded_metadata' ? 'Lossless Embedded Metadata' : 'Structured Page Parser'}</strong>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
              <button
                onClick={handleReset}
                className="btn-secondary text-xs py-2 px-3 flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Upload Different PDF</span>
              </button>

              <button
                onClick={() => setSqlModalOpen(true)}
                className="btn-secondary text-xs py-2 px-3 flex items-center gap-1.5 text-dudex-secondary hover:text-dudex-primary"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>View SQL Query</span>
              </button>

              <button
                onClick={() => setConfirmModalOpen(true)}
                disabled={isRestoring}
                className="btn-primary text-xs py-2 px-4 shadow-sm flex items-center gap-2 font-bold"
              >
                {isRestoring ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Restoring to Supabase...</span>
                  </>
                ) : (
                  <>
                    <Database className="w-3.5 h-3.5" />
                    <span>Restore to Supabase &amp; Live Hub</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Success Banner If Restored */}
          {restoreSuccess && (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 space-y-2 animate-in fade-in">
              <div className="flex items-center gap-2 font-bold text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>Database Restoration Successfully Executed!</span>
              </div>
              <p className="text-xs text-emerald-800 dark:text-emerald-300">
                All records from the PDF backup have been inserted and upserted into Supabase. You can now browse all domains, technical accounts, and products in the live website.
              </p>
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <button
                  onClick={() => navigate('/')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 flex items-center gap-1.5 shadow-sm"
                >
                  <span>Go to Domain Management</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => navigate('/company-emails')}
                  className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#231914] text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700 text-xs font-semibold hover:bg-emerald-50"
                >
                  View Company Emails
                </button>
                <button
                  onClick={() => navigate('/social-media')}
                  className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#231914] text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700 text-xs font-semibold hover:bg-emerald-50"
                >
                  View Social Media
                </button>
                <button
                  onClick={() => navigate('/products-reminders')}
                  className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#231914] text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700 text-xs font-semibold hover:bg-emerald-50"
                >
                  View Products &amp; Reminders
                </button>
              </div>
            </div>
          )}

          {/* Extracted Stats Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <div className="card-dudex p-4 bg-white dark:bg-[#231914] border border-dudex-border dark:border-[#3D2D24] text-center">
              <Globe className="w-5 h-5 text-dudex-secondary mx-auto mb-1" />
              <div className="text-xl font-extrabold text-dudex-primary dark:text-[#EDE3D9]">
                {parseResult.stats.domainsCount}
              </div>
              <div className="text-[11px] text-dudex-muted">Domains</div>
            </div>

            <div className="card-dudex p-4 bg-white dark:bg-[#231914] border border-dudex-border dark:border-[#3D2D24] text-center">
              <Mail className="w-5 h-5 text-dudex-secondary mx-auto mb-1" />
              <div className="text-xl font-extrabold text-dudex-primary dark:text-[#EDE3D9]">
                {parseResult.stats.emailsCount}
              </div>
              <div className="text-[11px] text-dudex-muted">Business Emails</div>
            </div>

            <div className="card-dudex p-4 bg-white dark:bg-[#231914] border border-dudex-border dark:border-[#3D2D24] text-center">
              <Share2 className="w-5 h-5 text-dudex-secondary mx-auto mb-1" />
              <div className="text-xl font-extrabold text-dudex-primary dark:text-[#EDE3D9]">
                {parseResult.stats.socialCount}
              </div>
              <div className="text-[11px] text-dudex-muted">Social Handles</div>
            </div>

            <div className="card-dudex p-4 bg-white dark:bg-[#231914] border border-dudex-border dark:border-[#3D2D24] text-center">
              <CalendarClock className="w-5 h-5 text-dudex-secondary mx-auto mb-1" />
              <div className="text-xl font-extrabold text-dudex-primary dark:text-[#EDE3D9]">
                {parseResult.stats.productsCount}
              </div>
              <div className="text-[11px] text-dudex-muted">Product Subscriptions</div>
            </div>
          </div>

          {/* Tab Navigation for Detailed Data Preview */}
          <div className="bg-white dark:bg-[#231914] rounded-xl border border-dudex-border dark:border-[#3D2D24] p-4 space-y-4">
            <div className="flex items-center gap-2 overflow-x-auto border-b border-dudex-border dark:border-[#3D2D24] pb-2 text-xs">
              <button
                onClick={() => setActiveTab('domains')}
                className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  activeTab === 'domains'
                    ? 'bg-[#5B3828] text-white'
                    : 'text-dudex-muted hover:bg-dudex-bg dark:hover:bg-[#3D2D24]'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Domains ({parseResult.data.domains.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('emails')}
                className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  activeTab === 'emails'
                    ? 'bg-[#5B3828] text-white'
                    : 'text-dudex-muted hover:bg-dudex-bg dark:hover:bg-[#3D2D24]'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Emails ({parseResult.data.emailAccounts.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('tech')}
                className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  activeTab === 'tech'
                    ? 'bg-[#5B3828] text-white'
                    : 'text-dudex-muted hover:bg-dudex-bg dark:hover:bg-[#3D2D24]'
                }`}
              >
                <Server className="w-3.5 h-3.5" />
                <span>Dev &amp; Hosting Accounts</span>
              </button>

              <button
                onClick={() => setActiveTab('custom')}
                className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  activeTab === 'custom'
                    ? 'bg-[#5B3828] text-white'
                    : 'text-dudex-muted hover:bg-dudex-bg dark:hover:bg-[#3D2D24]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Custom Portals ({parseResult.data.customSections.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('social')}
                className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  activeTab === 'social'
                    ? 'bg-[#5B3828] text-white'
                    : 'text-dudex-muted hover:bg-dudex-bg dark:hover:bg-[#3D2D24]'
                }`}
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Social Media ({parseResult.data.socialAccounts.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('products')}
                className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  activeTab === 'products'
                    ? 'bg-[#5B3828] text-white'
                    : 'text-dudex-muted hover:bg-dudex-bg dark:hover:bg-[#3D2D24]'
                }`}
              >
                <CalendarClock className="w-3.5 h-3.5" />
                <span>Products ({parseResult.data.products.length})</span>
              </button>
            </div>

            {/* TAB: DOMAINS */}
            {activeTab === 'domains' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {parseResult.data.domains.map((dom, idx) => (
                    <div
                      key={dom.id || idx}
                      className="p-3.5 rounded-xl border border-dudex-border dark:border-[#3D2D24] bg-dudex-bg/60 dark:bg-[#1E1510] space-y-1.5 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-dudex-primary dark:text-[#EDE3D9]">
                          {dom.projectName}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                          {dom.domainProvider}
                        </span>
                      </div>
                      <div className="text-dudex-secondary font-mono">{dom.domainName}</div>
                      <div className="text-dudex-muted text-[11px] flex justify-between">
                        <span>Purchased: {dom.purchaseEmail}</span>
                        {dom.purchaseAmount && (
                          <span className="font-semibold text-dudex-text dark:text-[#EDE3D9]">
                            ₹{dom.purchaseAmount}
                          </span>
                        )}
                      </div>
                      {dom.importantNotes && (
                        <div className="pt-1 mt-1 border-t border-dudex-border/50 text-[11px] text-dudex-text dark:text-[#EDE3D9] line-clamp-2">
                          <span className="font-semibold text-dudex-secondary">Important Notes: </span>
                          {dom.importantNotes}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB: BUSINESS EMAILS */}
            {activeTab === 'emails' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {parseResult.data.emailAccounts.map((em, idx) => {
                    const matchedDom = em.domainId
                      ? parseResult.data.domains.find((d) => d.id === em.domainId)
                      : undefined;
                    return (
                      <div
                        key={em.id || idx}
                        className="p-3.5 rounded-xl border border-dudex-border dark:border-[#3D2D24] bg-dudex-bg/60 dark:bg-[#1E1510] space-y-1 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-dudex-primary dark:text-[#EDE3D9] truncate">
                            {em.accountDisplayName}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 shrink-0">
                            {em.provider}
                          </span>
                        </div>
                        <div className="font-mono text-dudex-secondary font-medium break-all">{em.email}</div>
                        <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-dudex-muted">
                          <span>
                            Domain: <strong className="text-dudex-text dark:text-[#EDE3D9]">{matchedDom ? matchedDom.domainName : 'Standalone (No Domain)'}</strong>
                          </span>
                          <span>
                            Pass: <strong className="font-mono">{em.password ? '••••••••' : 'Not set'}</strong>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB: TECH ACCOUNTS */}
            {activeTab === 'tech' && (
              <div className="space-y-4 text-xs">
                <div>
                  <h4 className="font-bold text-sm text-dudex-primary dark:text-[#EDE3D9] mb-2 flex items-center gap-1.5">
                    <Github className="w-4 h-4" />
                    <span>GitHub Repositories ({parseResult.data.githubAccounts.length})</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {parseResult.data.githubAccounts.map((gh, idx) => (
                      <div key={gh.id || idx} className="p-3 rounded-lg border border-dudex-border dark:border-[#3D2D24] bg-dudex-bg/40">
                        <div className="font-bold text-dudex-primary dark:text-[#EDE3D9]">{gh.accountName}</div>
                        <div className="text-dudex-muted font-mono">{gh.repoUrl || gh.repoName}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-sm text-dudex-primary dark:text-[#EDE3D9] mb-2 flex items-center gap-1.5">
                    <Cloud className="w-4 h-4" />
                    <span>Hosting Accounts ({parseResult.data.hostingAccounts.length})</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {parseResult.data.hostingAccounts.map((h, idx) => (
                      <div key={h.id || idx} className="p-3 rounded-lg border border-dudex-border dark:border-[#3D2D24] bg-dudex-bg/40">
                        <div className="font-bold text-dudex-primary dark:text-[#EDE3D9]">{h.provider}</div>
                        <div className="text-dudex-muted">{h.accountEmail || h.websiteUrl}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB: CUSTOM SECTIONS */}
            {activeTab === 'custom' && (
              <div className="space-y-3 text-xs">
                {parseResult.data.customSections.length === 0 ? (
                  <p className="text-dudex-muted italic">No custom dynamic sections in this export.</p>
                ) : (
                  parseResult.data.customSections.map((cs, idx) => (
                    <div key={cs.id || idx} className="p-4 rounded-xl border border-dudex-border dark:border-[#3D2D24] bg-dudex-bg/40 space-y-2">
                      <div className="font-bold text-sm text-dudex-primary dark:text-[#EDE3D9]">
                        {cs.title} {cs.serviceName ? `(${cs.serviceName})` : ''}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {cs.fields.map((f, fIdx) => (
                          <div key={f.id || fIdx} className="bg-white dark:bg-[#231914] p-2.5 rounded-lg border border-dudex-border/60">
                            <span className="text-[10px] text-dudex-muted block">{f.label}</span>
                            <span className="font-mono font-semibold text-dudex-text dark:text-[#EDE3D9]">{f.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB: SOCIAL MEDIA */}
            {activeTab === 'social' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {parseResult.data.socialAccounts.map((soc, idx) => (
                  <div key={soc.id || idx} className="p-3.5 rounded-xl border border-dudex-border dark:border-[#3D2D24] bg-dudex-bg/60 dark:bg-[#1E1510] space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-dudex-primary dark:text-[#EDE3D9]">{soc.platform}</span>
                      <span className="text-[11px] text-dudex-muted">{soc.businessName}</span>
                    </div>
                    <div className="font-mono text-dudex-secondary font-semibold">@{soc.username}</div>
                    <div className="text-dudex-muted text-[11px]">Login: {soc.loginEmail}</div>
                    {soc.password && (
                      <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-mono">
                        Password: {soc.password}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* TAB: PRODUCT SUBSCRIPTIONS */}
            {activeTab === 'products' && (
              <div className="space-y-3 text-xs">
                {parseResult.data.products.map((prod, idx) => (
                  <div key={prod.id || idx} className="p-4 rounded-xl border border-dudex-border dark:border-[#3D2D24] bg-dudex-bg/60 dark:bg-[#1E1510] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-dudex-primary dark:text-[#EDE3D9]">{prod.name}</span>
                      <span className="font-bold text-emerald-600 text-sm">₹{prod.subscriptionAmount} / {prod.billingFrequency}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-dudex-muted">
                      <div>Domain: <strong className="text-dudex-text dark:text-[#EDE3D9]">{prod.associatedDomainName}</strong></div>
                      <div>Customer: <strong className="text-dudex-text dark:text-[#EDE3D9]">{prod.customer.name}</strong></div>
                      <div>Renewal: <strong className="text-red-600">{prod.renewalDate}</strong></div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white dark:bg-[#231914] rounded-2xl border border-dudex-border dark:border-[#3D2D24] shadow-elevated max-w-md w-full p-6 space-y-5 animate-in zoom-in-95">
            <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 flex items-center justify-center mx-auto">
              <Database className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-dudex-primary dark:text-[#EDE3D9]">
                Restore Company Records to Supabase?
              </h3>
              <p className="text-xs text-dudex-muted dark:text-[#BAA79B] leading-relaxed">
                This will save all extracted records ({parseResult?.stats.domainsCount} domains, {parseResult?.stats.productsCount} products, emails, technical accounts &amp; social profiles) directly into Supabase and update your live dashboard.
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setConfirmModalOpen(false)}
                className="btn-secondary text-xs py-2 px-4"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmRestore}
                className="btn-primary text-xs py-2 px-5 font-bold shadow-sm"
              >
                Yes, Restore Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SQL Script View Modal */}
      {sqlModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white dark:bg-[#231914] rounded-2xl border border-dudex-border dark:border-[#3D2D24] shadow-elevated max-w-2xl w-full p-6 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-2 border-b border-dudex-border dark:border-[#3D2D24]">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-dudex-secondary" />
                <h3 className="font-bold text-sm text-dudex-primary dark:text-[#EDE3D9]">
                  Equivalent Supabase SQL Migration
                </h3>
              </div>
              <button
                onClick={() => setSqlModalOpen(false)}
                className="text-dudex-muted hover:text-dudex-primary p-1"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-dudex-muted dark:text-[#BAA79B]">
              You can run this query directly in your <strong>Supabase SQL Editor</strong> if you prefer executing database queries manually.
            </p>

            <div className="relative">
              <pre className="p-4 rounded-xl bg-stone-900 text-stone-100 font-mono text-[11px] max-h-72 overflow-y-auto leading-relaxed border border-stone-800">
                {generateRestoreSql()}
              </pre>

              <button
                onClick={handleCopySql}
                className="absolute top-3 right-3 px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm border border-stone-700"
              >
                {copiedSql ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy SQL</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center justify-end pt-2">
              <button
                onClick={() => setSqlModalOpen(false)}
                className="btn-secondary text-xs py-2 px-4"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
