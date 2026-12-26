import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { generateHubPDF } from '../utils/pdfGenerator';
import { supabase } from '../lib/supabase';
import {
  FileDown,
  UploadCloud,
  ArrowRight,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Globe,
  Share2,
  CalendarClock,
  Layers,
  FileCheck,
  FileText,
  Lock,
  Unlock,
  Building,
  Info,
  Mail,
} from 'lucide-react';
import { CustomSelect } from '../components/common/CustomSelect';

export const DownloadPdfPage: React.FC = () => {
  const {
    domains,
    emailAccounts,
    githubAccounts,
    supabaseAccounts,
    hostingAccounts,
    customSections,
    socialAccounts,
    products,
    simulatedDate,
    showToast,
  } = useApp();

  const [includeSensitive, setIncludeSensitive] = useState(false);
  const [selectedDomainId, setSelectedDomainId] = useState<string>(domains[0]?.id || '');
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [generating, setGenerating] = useState(false);

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setConfirmModalOpen(true);
    } else {
      setIncludeSensitive(false);
    }
  };

  const handleExport = async (
    exportType: 'complete' | 'all_domains' | 'single_domain' | 'emails' | 'social' | 'products'
  ) => {
    try {
      setGenerating(true);

      // Generate and download the PDF first. Backup events are recorded only
      // after this function completes successfully.
      const filename = generateHubPDF(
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
          includeSensitive,
          exportType,
          selectedDomainId,
          referenceDate: simulatedDate,
        }
      );

      showToast(`Exported: ${filename}`, 'success');

      // This is a complete company PDF export, not a verified full database backup.
      // Only this export type creates backup reminder events.
      if (exportType === 'complete' && products.length > 0) {
        const completedAt = new Date();

        const backupEvents = products
          .filter((product) => Boolean(product.id && product.renewalDate))
          .map((product) => {
            const [year, month, day] = String(product.renewalDate)
              .split('-')
              .map(Number);

            // Reject malformed renewal dates rather than creating incorrect reminders.
            if (
              !year ||
              !month ||
              !day ||
              month < 1 ||
              month > 12 ||
              day < 1 ||
              day > 31
            ) {
              return null;
            }

            // Seven calendar days before the renewal date.
            const dueDate = new Date(Date.UTC(year, month - 1, day));
            dueDate.setUTCDate(dueDate.getUTCDate() - 7);

            const dueYear = dueDate.getUTCFullYear();
            const dueMonth = String(dueDate.getUTCMonth() + 1).padStart(2, '0');
            const dueDay = String(dueDate.getUTCDate()).padStart(2, '0');

            // 09:00 in Asia/Kolkata (UTC+05:30).
            const reminderDueAt = `${dueYear}-${dueMonth}-${dueDay}T09:00:00+05:30`;
            const isFutureDueDate = new Date(reminderDueAt) > completedAt;

            return {
              subscription_id: product.id,
              backup_reference: `${filename}:${product.id}`,
              backup_scope: 'full_company',
              backup_completed_at: completedAt.toISOString(),
              renewal_date_snapshot: String(product.renewalDate),
              reminder_due_at: reminderDueAt,
              event_status: isFutureDueDate ? 'pending' : 'skipped',
            };
          })
          .filter((event): event is NonNullable<typeof event> => event !== null);

        if (backupEvents.length > 0) {
          const { error } = await supabase
            .from('whatsapp_backup_events')
            .upsert(backupEvents, {
              onConflict: 'backup_reference',
              ignoreDuplicates: true,
            });

          if (error) {
            console.error('[WhatsApp backup event recording]', error);
            showToast(
              'PDF exported, but WhatsApp backup reminder events could not be recorded.',
              'warning'
            );
          } else {
            showToast(
              `${backupEvents.length} backup reminder event(s) processed.`,
              'success'
            );
          }
        }
      }
    } catch (err: unknown) {
      console.error('PDF Generation error:', err);
      showToast('Error generating PDF document.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12 animate-in fade-in duration-150">
      {/* Header */}
      <div className="text-center space-y-3 pb-4 border-b border-dudex-border dark:border-[#3D2D24]">
        <div className="w-14 h-14 rounded-2xl bg-white dark:bg-[#EDE3D9] border border-dudex-border dark:border-[#463226] shadow-card mx-auto flex items-center justify-center p-1.5">
          <img
            src="/logo.png"
            alt="DudeX Innovations"
            className="w-full h-full object-contain"
          />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-dudex-primary dark:text-[#EDE3D9] tracking-tight">
          Download Complete Company PDF
        </h1>
        <p className="text-xs sm:text-sm text-dudex-muted dark:text-[#BAA79B] max-w-xl mx-auto leading-relaxed">
          Generate audit-ready, beautifully formatted A4 documentation dynamically assembled from real saved company records in the exact domain-by-domain ordered structure.
        </p>
      </div>

      {/* Restore Navigation Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-white dark:bg-[#231914] border border-dudex-border dark:border-[#3D2D24] shadow-subtle text-xs">
        <div className="flex items-center gap-2.5 text-dudex-muted dark:text-[#BAA79B]">
          <UploadCloud className="w-4 h-4 text-dudex-secondary shrink-0" />
          <span>Need to recover or restore data from a previously downloaded PDF backup?</span>
        </div>
        <Link
          to="/restore-pdf"
          className="font-bold text-dudex-secondary hover:text-dudex-primary flex items-center gap-1 transition-colors self-end sm:self-center shrink-0"
        >
          <span>Open Restore from PDF</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Sensitive Credentials Security Setting Banner */}
      <div className="card-dudex p-5 sm:p-6 bg-white dark:bg-[#231914] border border-dudex-border dark:border-[#3D2D24]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className={`p-2.5 rounded-xl border ${includeSensitive ? 'bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-950/40 dark:border-amber-800' : 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-800'}`}>
              {includeSensitive ? <Unlock className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm sm:text-base text-dudex-primary dark:text-[#EDE3D9]">
                  Sensitive Credentials Export Setting
                </h3>
                <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${includeSensitive ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'}`}>
                  {includeSensitive ? 'Unmasked' : 'Redacted by Default'}
                </span>
              </div>
              <p className="text-xs text-dudex-muted dark:text-[#BAA79B] mt-1 leading-relaxed max-w-xl">
                When unchecked, all passwords and tokens are replaced with{' '}
                <code className="text-dudex-primary dark:text-[#EDE3D9] font-bold">"Hidden for security."</code>. Check this only for authorized administrator archival.
              </p>
            </div>
          </div>

          <label className="flex items-center gap-3 cursor-pointer self-start sm:self-center bg-dudex-bg dark:bg-[#1E1510] px-4 py-2.5 rounded-xl border border-dudex-border dark:border-[#3D2D24] hover:border-dudex-secondary transition-all">
            <input
              type="checkbox"
              checked={includeSensitive}
              onChange={handleCheckboxChange}
              className="w-4 h-4 rounded text-dudex-secondary focus:ring-dudex-secondary border-dudex-border dark:border-[#463226]"
            />
            <span className="text-xs font-bold text-dudex-primary dark:text-[#EDE3D9] select-none">
              Include Passwords &amp; Secrets
            </span>
          </label>
        </div>
      </div>

      {/* Primary Export Options Grid */}
      <div className="space-y-4">
        {/* All-in-One Master Export Card */}
        <div className="card-dudex p-6 sm:p-8 bg-white dark:bg-[#231914] border border-dudex-border dark:border-[#3D2D24] text-center space-y-4 shadow-elevated relative overflow-hidden">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-[#EDE3D9] dark:bg-[#3D2D24] text-dudex-primary dark:text-[#EDE3D9] mb-1">
            <Layers className="w-3.5 h-3.5" />
            <span>ALL-IN-ONE MASTER EXPORT</span>
          </div>

          <h2 className="text-xl sm:text-2xl font-bold text-dudex-primary dark:text-[#EDE3D9]">
            Download Complete Company Records PDF
          </h2>
          <p className="text-xs sm:text-sm text-dudex-muted dark:text-[#BAA79B] max-w-2xl mx-auto leading-relaxed">
            Compiles all domains in ordered sequence (Registration Details &rarr; Zoho Accounts &rarr; Google Accounts &rarr; GitHub &rarr; Supabase &rarr; Hosting &rarr; Custom Portals &rarr; Important Notes &rarr; Subscriptions), followed by the complete Company Email Directory (with standalone emails), Social Media profiles, and Product Subscription renewal ledgers.
          </p>

          <button
            onClick={() => handleExport('complete')}
            disabled={generating}
            className="btn-primary text-sm py-3 px-6 shadow-md inline-flex items-center gap-2 mx-auto font-bold"
          >
            <FileDown className="w-4 h-4" />
            <span>Download Complete Company Records PDF</span>
          </button>
        </div>

        {/* Sectional Export Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Domains Section */}
          <div className="card-dudex p-5 bg-white dark:bg-[#231914] border border-dudex-border dark:border-[#3D2D24] flex flex-col justify-between space-y-4">
            <div>
              <div className="w-10 h-10 rounded-xl bg-dudex-bg dark:bg-[#3D2D24] flex items-center justify-center text-dudex-primary dark:text-[#EDE3D9] mb-3">
                <Globe className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base text-dudex-primary dark:text-[#EDE3D9]">
                All Domains &amp; Services
              </h3>
              <p className="text-xs text-dudex-muted dark:text-[#BAA79B] mt-1 leading-relaxed">
                Exports all company domains, email accounts, GitHub repositories, hosting, and Important Notes.
              </p>
            </div>

            <button
              onClick={() => handleExport('all_domains')}
              disabled={generating}
              className="btn-secondary text-xs py-2.5 px-3.5 w-full flex items-center justify-center gap-1.5"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Export All Domains PDF</span>
            </button>
          </div>

          {/* Company Emails Section */}
          <div className="card-dudex p-5 bg-white dark:bg-[#231914] border border-dudex-border dark:border-[#3D2D24] flex flex-col justify-between space-y-4">
            <div>
              <div className="w-10 h-10 rounded-xl bg-dudex-bg dark:bg-[#3D2D24] flex items-center justify-center text-dudex-primary dark:text-[#EDE3D9] mb-3">
                <Mail className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base text-dudex-primary dark:text-[#EDE3D9]">
                Company Emails
              </h3>
              <p className="text-xs text-dudex-muted dark:text-[#BAA79B] mt-1 leading-relaxed">
                Dedicated directory of all domain-linked and standalone company emails with passwords and domain mapping.
              </p>
            </div>

            <button
              onClick={() => handleExport('emails')}
              disabled={generating}
              className="btn-secondary text-xs py-2.5 px-3.5 w-full flex items-center justify-center gap-1.5"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Export Company Emails</span>
            </button>
          </div>

          {/* Social Media Section */}
          <div className="card-dudex p-5 bg-white dark:bg-[#231914] border border-dudex-border dark:border-[#3D2D24] flex flex-col justify-between space-y-4">
            <div>
              <div className="w-10 h-10 rounded-xl bg-dudex-bg dark:bg-[#3D2D24] flex items-center justify-center text-dudex-primary dark:text-[#EDE3D9] mb-3">
                <Share2 className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base text-dudex-primary dark:text-[#EDE3D9]">
                Social Media Directory
              </h3>
              <p className="text-xs text-dudex-muted dark:text-[#BAA79B] mt-1 leading-relaxed">
                Dedicated export of LinkedIn, Instagram, and official company channels including handles, login emails, 2FA status, and profile URLs.
              </p>
            </div>

            <button
              onClick={() => handleExport('social')}
              disabled={generating}
              className="btn-secondary text-xs py-2.5 px-3.5 w-full flex items-center justify-center gap-1.5"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Export Social Media PDF</span>
            </button>
          </div>

          {/* Products & Reminders Section */}
          <div className="card-dudex p-5 bg-white dark:bg-[#231914] border border-dudex-border dark:border-[#3D2D24] flex flex-col justify-between space-y-4">
            <div>
              <div className="w-10 h-10 rounded-xl bg-dudex-bg dark:bg-[#3D2D24] flex items-center justify-center text-dudex-primary dark:text-[#EDE3D9] mb-3">
                <CalendarClock className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base text-dudex-primary dark:text-[#EDE3D9]">
                Products &amp; Renewal Ledger
              </h3>
              <p className="text-xs text-dudex-muted dark:text-[#BAA79B] mt-1 leading-relaxed">
                Exports all client subscription products, monthly revenue schedules, next renewal dates, customer contact info, and payment records.
              </p>
            </div>

            <button
              onClick={() => handleExport('products')}
              disabled={generating}
              className="btn-secondary text-xs py-2.5 px-3.5 w-full flex items-center justify-center gap-1.5"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Export Products PDF</span>
            </button>
          </div>
        </div>

        {/* Single Domain Dedicated Export Card */}
        <div className="card-dudex p-6 bg-white dark:bg-[#231914] border border-dudex-border dark:border-[#3D2D24] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-base text-dudex-primary dark:text-[#EDE3D9] flex items-center gap-2">
                <Building className="w-4 h-4 text-dudex-secondary" />
                <span>Single Domain Audit Export</span>
              </h3>
              <p className="text-xs text-dudex-muted dark:text-[#BAA79B] mt-0.5">
                Generate a targeted, isolated audit document for a single subsidiary domain.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
              <div className="w-full sm:w-64">
                <CustomSelect
                  value={selectedDomainId}
                  onChange={setSelectedDomainId}
                  options={domains.map((d) => ({
                    value: d.id,
                    label: `${d.projectName} (${d.domainName})`,
                  }))}
                />
              </div>

              <button
                onClick={() => handleExport('single_domain')}
                disabled={generating || !selectedDomainId}
                className="btn-secondary text-xs py-2.5 px-4 whitespace-nowrap shrink-0 flex items-center gap-1.5"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>Export Selected</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Confirm Unmasking Warning Modal */}
      {confirmModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white dark:bg-[#231914] rounded-2xl border border-dudex-border dark:border-[#3D2D24] shadow-elevated max-w-md w-full p-6 space-y-5 animate-in zoom-in-95">
            <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>

            <div className="text-center space-y-2">
              <h3 className="text-base font-bold text-dudex-primary dark:text-[#EDE3D9]">
                Include Unmasked Passwords &amp; Secrets?
              </h3>
              <p className="text-xs text-dudex-muted dark:text-[#BAA79B] leading-relaxed">
                Enabling this setting will print domain registrar passwords, email account passwords, and API keys directly into the exported PDF. Ensure this document is securely stored.
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => {
                  setIncludeSensitive(false);
                  setConfirmModalOpen(false);
                }}
                className="btn-secondary text-xs py-2 px-4"
              >
                Cancel (Keep Redacted)
              </button>
              <button
                onClick={() => {
                  setIncludeSensitive(true);
                  setConfirmModalOpen(false);
                }}
                className="btn-primary text-xs py-2 px-4 bg-amber-600 hover:bg-amber-700 font-bold shadow-sm"
              >
                I Understand, Include Passwords
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
