import React, { useState, useRef } from 'react';
import { useApp } from '../context/AppContext';
import {
  QrCode,
  Link2,
  IndianRupee,
  Download,
  Copy,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  Info,
  Check,
  FileCode,
} from 'lucide-react';
import {
  normalizeAndValidateUrl,
  validateUpiId,
  validateAmount,
  buildUpiPaymentUri,
  getSanitizedQrFilename,
  generateQrPngDataUrl,
  generateQrSvgString,
  downloadQrPng,
  downloadQrSvg,
} from '../utils/qrGenerator';

type GeneratorMode = 'link' | 'upi';

export const QRGeneratorPage: React.FC = () => {
  const { showToast } = useApp();

  // Active Tab Mode
  const [activeMode, setActiveMode] = useState<GeneratorMode>('link');

  // -------------------------------------------------------------
  // MODE 1: LINK TO QR STATE
  // -------------------------------------------------------------
  const [linkUrl, setLinkUrl] = useState('');
  const [linkQrName, setLinkQrName] = useState('');
  const [linkError, setLinkError] = useState('');
  const [linkLoading, setLinkLoading] = useState(false);
  const [linkQrResult, setLinkQrResult] = useState<{
    pngDataUrl: string;
    svgString: string;
    normalizedUrl: string;
    qrName: string;
  } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const linkRequestId = useRef(0);

  // -------------------------------------------------------------
  // MODE 2: UPI ID TO QR STATE
  // -------------------------------------------------------------
  const [upiId, setUpiId] = useState('');
  const [upiAmount, setUpiAmount] = useState('');
  const [upiPayeeName, setUpiPayeeName] = useState('DudeX Innovations');
  const [upiNote, setUpiNote] = useState('');
  const [upiQrName, setUpiQrName] = useState('');
  const [upiErrors, setUpiErrors] = useState<{
    upiId?: string;
    amount?: string;
  }>({});
  const [upiLoading, setUpiLoading] = useState(false);
  const [upiQrResult, setUpiQrResult] = useState<{
    pngDataUrl: string;
    svgString: string;
    upiUri: string;
    upiId: string;
    displayAmount: string;
    payeeName: string;
    note: string;
    qrName: string;
  } | null>(null);
  const [copiedUpiUri, setCopiedUpiUri] = useState(false);
  const upiRequestId = useRef(0);

  // -------------------------------------------------------------
  // HANDLERS: LINK TO QR
  // -------------------------------------------------------------
  const handleGenerateLinkQr = async (e: React.FormEvent) => {
    e.preventDefault();
    setLinkError('');

    const validation = normalizeAndValidateUrl(linkUrl);
    if (!validation.valid) {
      setLinkError(validation.error || 'Please enter a valid URL.');
      showToast(validation.error || 'Invalid URL entered.', 'error');
      return;
    }

    const currentId = ++linkRequestId.current;
    setLinkLoading(true);

    try {
      const [pngDataUrl, svgString] = await Promise.all([
        generateQrPngDataUrl(validation.normalizedUrl, { width: 600, margin: 4 }),
        generateQrSvgString(validation.normalizedUrl, { margin: 4 }),
      ]);

      if (currentId !== linkRequestId.current) return;

      setLinkQrResult({
        pngDataUrl,
        svgString,
        normalizedUrl: validation.normalizedUrl,
        qrName: linkQrName.trim(),
      });
      showToast('QR Code generated successfully for your link!', 'success');
    } catch (err: any) {
      if (currentId !== linkRequestId.current) return;
      setLinkError(err?.message || 'Failed to generate QR code.');
      showToast('QR code generation failed. Please try again.', 'error');
    } finally {
      if (currentId === linkRequestId.current) {
        setLinkLoading(false);
      }
    }
  };

  const handleDownloadLinkPng = () => {
    if (!linkQrResult) return;
    const filename = getSanitizedQrFilename(linkQrResult.qrName, 'dudex-link-qr', 'png');
    downloadQrPng(linkQrResult.pngDataUrl, filename);
    showToast(`Downloaded PNG: ${filename}`, 'info');
  };

  const handleDownloadLinkSvg = () => {
    if (!linkQrResult) return;
    const filename = getSanitizedQrFilename(linkQrResult.qrName, 'dudex-link-qr', 'svg');
    downloadQrSvg(linkQrResult.svgString, filename);
    showToast(`Downloaded SVG: ${filename}`, 'info');
  };

  const handleCopyDestinationUrl = async () => {
    if (!linkQrResult) return;
    try {
      await navigator.clipboard.writeText(linkQrResult.normalizedUrl);
      setCopiedLink(true);
      showToast('Destination link copied to clipboard!', 'info');
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      showToast('Failed to copy link to clipboard.', 'error');
    }
  };

  const handleResetLinkMode = () => {
    linkRequestId.current++;
    setLinkUrl('');
    setLinkQrName('');
    setLinkError('');
    setLinkQrResult(null);
    setCopiedLink(false);
    showToast('Link QR generator reset.', 'info');
  };

  // -------------------------------------------------------------
  // HANDLERS: UPI ID TO QR
  // -------------------------------------------------------------
  const handleGenerateUpiQr = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: { upiId?: string; amount?: string } = {};

    const upiValidation = validateUpiId(upiId);
    if (!upiValidation.valid) {
      errors.upiId = upiValidation.error;
    }

    const amountValidation = validateAmount(upiAmount);
    if (!amountValidation.valid) {
      errors.amount = amountValidation.error;
    }

    if (Object.keys(errors).length > 0) {
      setUpiErrors(errors);
      showToast(errors.upiId || errors.amount || 'Please correct the errors in the form.', 'error');
      return;
    }

    setUpiErrors({});
    const currentId = ++upiRequestId.current;
    setUpiLoading(true);

    try {
      const upiUri = buildUpiPaymentUri({
        upiId: upiValidation.cleanedUpiId || upiId.trim(),
        amount: amountValidation.formattedAmount || upiAmount,
        payeeName: upiPayeeName.trim(),
        note: upiNote.trim(),
      });

      const [pngDataUrl, svgString] = await Promise.all([
        generateQrPngDataUrl(upiUri, { width: 600, margin: 4 }),
        generateQrSvgString(upiUri, { margin: 4 }),
      ]);

      if (currentId !== upiRequestId.current) return;

      setUpiQrResult({
        pngDataUrl,
        svgString,
        upiUri,
        upiId: upiValidation.cleanedUpiId || upiId.trim(),
        displayAmount: amountValidation.displayAmount || `₹${upiAmount}`,
        payeeName: upiPayeeName.trim(),
        note: upiNote.trim(),
        qrName: upiQrName.trim(),
      });
      showToast('UPI Payment QR code generated successfully!', 'success');
    } catch (err: any) {
      if (currentId !== upiRequestId.current) return;
      showToast('Failed to generate UPI QR code. Please check values.', 'error');
    } finally {
      if (currentId === upiRequestId.current) {
        setUpiLoading(false);
      }
    }
  };

  const handleDownloadUpiPng = () => {
    if (!upiQrResult) return;
    const filename = getSanitizedQrFilename(upiQrResult.qrName, 'dudex-upi-payment-qr', 'png');
    downloadQrPng(upiQrResult.pngDataUrl, filename);
    showToast(`Downloaded UPI PNG: ${filename}`, 'info');
  };

  const handleDownloadUpiSvg = () => {
    if (!upiQrResult) return;
    const filename = getSanitizedQrFilename(upiQrResult.qrName, 'dudex-upi-payment-qr', 'svg');
    downloadQrSvg(upiQrResult.svgString, filename);
    showToast(`Downloaded UPI SVG: ${filename}`, 'info');
  };

  const handleCopyUpiUri = async () => {
    if (!upiQrResult) return;
    try {
      await navigator.clipboard.writeText(upiQrResult.upiUri);
      setCopiedUpiUri(true);
      showToast('UPI payment link copied to clipboard!', 'info');
      setTimeout(() => setCopiedUpiUri(false), 2000);
    } catch {
      showToast('Failed to copy UPI payment link.', 'error');
    }
  };

  const handleResetUpiMode = () => {
    upiRequestId.current++;
    setUpiId('');
    setUpiAmount('');
    setUpiPayeeName('DudeX Innovations');
    setUpiNote('');
    setUpiQrName('');
    setUpiErrors({});
    setUpiQrResult(null);
    setCopiedUpiUri(false);
    showToast('UPI QR generator reset.', 'info');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150 text-xs">
      {/* Page Header */}
      <div className="pb-3 border-b border-dudex-border dark:border-[#3D2D24]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#5B3828] text-white flex items-center justify-center shadow-sm">
            <QrCode className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-dudex-primary dark:text-[#EDE3D9]">
              QR Code Generator
            </h1>
            <p className="text-xs text-dudex-muted dark:text-[#BAA79B] mt-0.5">
              Generate QR codes instantly for website links, Google Forms, and UPI payments.
            </p>
          </div>
        </div>
      </div>

      {/* Top Segmented Control (Tabs) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-1.5 bg-dudex-beige/60 dark:bg-[#231914] rounded-2xl border border-dudex-border dark:border-[#3D2D24]">
        {/* Option 1 Button */}
        <button
          type="button"
          onClick={() => setActiveMode('link')}
          className={`flex items-start gap-3 p-3.5 rounded-xl text-left transition-all ${
            activeMode === 'link'
              ? 'bg-[#5B3828] text-white shadow-elevated scale-[1.01]'
              : 'text-dudex-text dark:text-[#EDE3D9] hover:bg-white/80 dark:hover:bg-[#2A1D16]'
          }`}
        >
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
              activeMode === 'link'
                ? 'bg-white/20 text-white'
                : 'bg-dudex-bg dark:bg-[#1E1510] text-dudex-primary dark:text-[#D4A373]'
            }`}
          >
            <Link2 className="w-4 h-4" />
          </div>
          <div>
            <span className="font-bold text-sm block">Option 1: Link to QR Code</span>
            <span
              className={`text-[11px] block mt-0.5 leading-snug ${
                activeMode === 'link' ? 'text-[#EDE3D9]/90' : 'text-dudex-muted dark:text-[#BAA79B]'
              }`}
            >
              Convert any website or form URL into a downloadable QR code.
            </span>
          </div>
        </button>

        {/* Option 2 Button */}
        <button
          type="button"
          onClick={() => setActiveMode('upi')}
          className={`flex items-start gap-3 p-3.5 rounded-xl text-left transition-all ${
            activeMode === 'upi'
              ? 'bg-[#5B3828] text-white shadow-elevated scale-[1.01]'
              : 'text-dudex-text dark:text-[#EDE3D9] hover:bg-white/80 dark:hover:bg-[#2A1D16]'
          }`}
        >
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
              activeMode === 'upi'
                ? 'bg-white/20 text-white'
                : 'bg-dudex-bg dark:bg-[#1E1510] text-dudex-primary dark:text-[#D4A373]'
            }`}
          >
            <IndianRupee className="w-4 h-4" />
          </div>
          <div>
            <span className="font-bold text-sm block">Option 2: UPI ID to QR Code</span>
            <span
              className={`text-[11px] block mt-0.5 leading-snug ${
                activeMode === 'upi' ? 'text-[#EDE3D9]/90' : 'text-dudex-muted dark:text-[#BAA79B]'
              }`}
            >
              Generate a payment QR code using a UPI ID and a specified amount.
            </span>
          </div>
        </button>
      </div>

      {/* ============================================================== */}
      {/* OPTION 1 CONTENT: LINK TO QR CODE                              */}
      {/* ============================================================== */}
      {activeMode === 'link' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Form Card (7 Cols) */}
          <div className="lg:col-span-7 bg-white dark:bg-[#231914] p-5 sm:p-6 rounded-2xl border border-dudex-border dark:border-[#3D2D24] shadow-subtle space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-dudex-border dark:border-[#3D2D24]">
              <div className="flex items-center gap-2">
                <Link2 className="w-4 h-4 text-dudex-primary dark:text-[#D4A373]" />
                <h2 className="font-bold text-sm text-dudex-primary dark:text-[#EDE3D9]">
                  Link QR Configuration
                </h2>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                Safe Protocol Guaranteed
              </span>
            </div>

            {linkError && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{linkError}</span>
              </div>
            )}

            <form onSubmit={handleGenerateLinkQr} className="space-y-4">
              {/* Field 1: Website / Google Form URL */}
              <div className="space-y-1.5">
                <label className="font-semibold text-dudex-text dark:text-[#EDE3D9] flex items-center justify-between">
                  <span>
                    Website / Google Form URL <span className="text-red-600 font-bold">*</span>
                  </span>
                  <span className="text-[11px] text-dudex-muted font-normal">
                    Auto-normalizes bare domains
                  </span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={linkUrl}
                    onChange={(e) => {
                      setLinkUrl(e.target.value);
                      if (linkError) setLinkError('');
                    }}
                    placeholder="https://dudexinnovations.in or forms.gle/example123"
                    className="input-dudex w-full font-mono text-xs pr-20"
                    required
                  />
                  {linkUrl && (
                    <button
                      type="button"
                      onClick={() => setLinkUrl('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-dudex-muted hover:text-dudex-primary font-semibold px-1.5 py-0.5 bg-dudex-bg dark:bg-[#1E1510] rounded border border-dudex-border dark:border-[#3D2D24]"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* Example Quick-Pick Pills */}
                <div className="pt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-dudex-muted">
                  <span className="font-medium">Quick examples:</span>
                  <button
                    type="button"
                    onClick={() => setLinkUrl('https://dudexinnovations.in')}
                    className="px-2 py-0.5 rounded bg-dudex-bg dark:bg-[#1E1510] hover:bg-dudex-beige text-dudex-primary dark:text-[#D4A373] border border-dudex-border dark:border-[#3D2D24] transition-colors"
                  >
                    dudexinnovations.in
                  </button>
                  <button
                    type="button"
                    onClick={() => setLinkUrl('https://forms.gle/dudexFeedbackExample')}
                    className="px-2 py-0.5 rounded bg-dudex-bg dark:bg-[#1E1510] hover:bg-dudex-beige text-dudex-primary dark:text-[#D4A373] border border-dudex-border dark:border-[#3D2D24] transition-colors"
                  >
                    Google Form URL
                  </button>
                </div>
              </div>

              {/* Field 2: QR Code Name (Optional) */}
              <div className="space-y-1.5">
                <label className="font-semibold text-dudex-text dark:text-[#EDE3D9] block">
                  QR Code Name <span className="text-dudex-muted font-normal">(Optional, for download filename)</span>
                </label>
                <input
                  type="text"
                  value={linkQrName}
                  onChange={(e) => setLinkQrName(e.target.value)}
                  placeholder="e.g. DudeX Official Website or Client Survey Form"
                  className="input-dudex w-full"
                />
              </div>

              {/* Buttons */}
              <div className="pt-2 flex items-center gap-3">
                <button
                  type="submit"
                  disabled={linkLoading}
                  className="btn-primary text-xs py-2 px-5 flex items-center gap-2 font-semibold shadow-sm disabled:opacity-60"
                >
                  <QrCode className="w-4 h-4" />
                  <span>{linkLoading ? 'Generating QR Code...' : 'Generate QR Code'}</span>
                </button>

                {(linkUrl || linkQrResult) && (
                  <button
                    type="button"
                    onClick={handleResetLinkMode}
                    className="btn-secondary text-xs py-2 px-3.5 flex items-center gap-1.5 text-dudex-muted hover:text-dudex-primary"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Preview Card (5 Cols) */}
          <div className="lg:col-span-5 bg-white dark:bg-[#231914] p-5 sm:p-6 rounded-2xl border border-dudex-border dark:border-[#3D2D24] shadow-subtle space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-dudex-border dark:border-[#3D2D24]">
              <span className="font-bold text-sm text-dudex-primary dark:text-[#EDE3D9]">
                QR Code Preview
              </span>
              {linkQrResult && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  <CheckCircle2 className="w-3 h-3" /> Ready to Scan
                </span>
              )}
            </div>

            {linkQrResult ? (
              <div className="space-y-4 animate-in zoom-in-95 duration-150">
                {/* QR Code Container */}
                <div className="p-4 bg-white rounded-xl border border-dudex-border flex items-center justify-center shadow-inner max-w-[320px] mx-auto">
                  <img
                    src={linkQrResult.pngDataUrl}
                    alt={linkQrResult.qrName || 'Generated Link QR'}
                    className="w-full h-auto aspect-square object-contain rounded"
                  />
                </div>

                {/* Meta details */}
                <div className="p-3 bg-dudex-bg dark:bg-[#1E1510] rounded-xl border border-dudex-border dark:border-[#3D2D24] space-y-1.5 text-xs">
                  {linkQrResult.qrName && (
                    <div className="flex items-center justify-between">
                      <span className="text-dudex-muted">QR Name:</span>
                      <strong className="text-dudex-primary dark:text-[#EDE3D9]">
                        {linkQrResult.qrName}
                      </strong>
                    </div>
                  )}

                  <div>
                    <span className="text-dudex-muted block text-[11px]">Destination URL:</span>
                    <a
                      href={linkQrResult.normalizedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-dudex-secondary dark:text-[#D4A373] hover:underline flex items-center gap-1 break-all mt-0.5"
                    >
                      <span>{linkQrResult.normalizedUrl}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="space-y-2 pt-1">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadLinkPng}
                      className="btn-primary text-xs py-2 px-3 flex items-center justify-center gap-1.5 font-semibold"
                      title="Download sharp high-resolution PNG image"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download PNG</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadLinkSvg}
                      className="btn-secondary text-xs py-2 px-3 flex items-center justify-center gap-1.5 font-semibold text-dudex-primary dark:text-[#D4A373]"
                      title="Download scalable vector SVG format"
                    >
                      <FileCode className="w-3.5 h-3.5" />
                      <span>Download SVG</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyDestinationUrl}
                    className="w-full btn-secondary text-xs py-2 px-3 flex items-center justify-center gap-1.5"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                          Link Copied!
                        </span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Destination Link</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-12 px-4 text-center space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-dudex-bg dark:bg-[#1E1510] border border-dudex-border dark:border-[#3D2D24] flex items-center justify-center mx-auto text-dudex-muted">
                  <QrCode className="w-8 h-8 opacity-40" />
                </div>
                <div>
                  <h3 className="font-semibold text-dudex-primary dark:text-[#EDE3D9] text-sm">
                    No QR Generated Yet
                  </h3>
                  <p className="text-xs text-dudex-muted dark:text-[#BAA79B] mt-1 max-w-xs mx-auto">
                    Enter your website or Google Form link on the left and click <strong>Generate QR Code</strong> to see your preview here.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* OPTION 2 CONTENT: UPI ID TO QR CODE                            */}
      {/* ============================================================== */}
      {activeMode === 'upi' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Form Card (7 Cols) */}
          <div className="lg:col-span-7 bg-white dark:bg-[#231914] p-5 sm:p-6 rounded-2xl border border-dudex-border dark:border-[#3D2D24] shadow-subtle space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-dudex-border dark:border-[#3D2D24]">
              <div className="flex items-center gap-2">
                <IndianRupee className="w-4 h-4 text-dudex-primary dark:text-[#D4A373]" />
                <h2 className="font-bold text-sm text-dudex-primary dark:text-[#EDE3D9]">
                  UPI Payment Details
                </h2>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                Standard UPI Spec (INR)
              </span>
            </div>

            <form onSubmit={handleGenerateUpiQr} className="space-y-4">
              {/* Row 1: UPI ID & Amount */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Field 1: UPI ID */}
                <div className="space-y-1.5">
                  <label className="font-semibold text-dudex-text dark:text-[#EDE3D9] block">
                    Recipient UPI ID <span className="text-red-600 font-bold">*</span>
                  </label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => {
                      setUpiId(e.target.value);
                      if (upiErrors.upiId) setUpiErrors({ ...upiErrors, upiId: undefined });
                    }}
                    placeholder="e.g. merchant@okaxis"
                    className={`input-dudex w-full font-mono text-xs ${
                      upiErrors.upiId ? 'border-red-500 focus:border-red-500' : ''
                    }`}
                    required
                  />
                  {upiErrors.upiId ? (
                    <span className="text-[11px] text-red-600 font-medium block">
                      {upiErrors.upiId}
                    </span>
                  ) : (
                    <span className="text-[11px] text-dudex-muted block">
                      Format: identifier@handle
                    </span>
                  )}
                </div>

                {/* Field 2: Amount in INR */}
                <div className="space-y-1.5">
                  <label className="font-semibold text-dudex-text dark:text-[#EDE3D9] block">
                    Amount in INR (₹) <span className="text-red-600 font-bold">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-dudex-primary dark:text-[#EDE3D9]">
                      ₹
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={upiAmount}
                      onChange={(e) => {
                        setUpiAmount(e.target.value);
                        if (upiErrors.amount) setUpiErrors({ ...upiErrors, amount: undefined });
                      }}
                      placeholder="e.g. 500"
                      className={`input-dudex w-full !pl-7 font-bold text-xs ${
                        upiErrors.amount ? 'border-red-500 focus:border-red-500' : ''
                      }`}
                      required
                    />
                  </div>
                  {upiErrors.amount ? (
                    <span className="text-[11px] text-red-600 font-medium block">
                      {upiErrors.amount}
                    </span>
                  ) : (
                    <span className="text-[11px] text-dudex-muted block">
                      Positive value, max 2 decimals
                    </span>
                  )}
                </div>
              </div>

              {/* Quick Amount Selector Pills */}
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px]">
                <span className="text-dudex-muted font-medium">Quick Amount:</span>
                {[100, 250, 500, 1000, 2000, 5000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setUpiAmount(String(preset));
                      if (upiErrors.amount) setUpiErrors({ ...upiErrors, amount: undefined });
                    }}
                    className="px-2 py-0.5 rounded bg-dudex-bg dark:bg-[#1E1510] hover:bg-dudex-beige text-dudex-primary dark:text-[#D4A373] border border-dudex-border dark:border-[#3D2D24] font-semibold transition-colors"
                  >
                    ₹{preset}
                  </button>
                ))}
              </div>

              {/* Field 3: Payee Name (Optional) */}
              <div className="space-y-1.5">
                <label className="font-semibold text-dudex-text dark:text-[#EDE3D9] block">
                  Payee Name <span className="text-dudex-muted font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={upiPayeeName}
                  onChange={(e) => setUpiPayeeName(e.target.value)}
                  placeholder="e.g. DudeX Innovations"
                  className="input-dudex w-full"
                />
              </div>

              {/* Field 4: Payment Description / Note (Optional) */}
              <div className="space-y-1.5">
                <label className="font-semibold text-dudex-text dark:text-[#EDE3D9] block">
                  Payment Description / Note <span className="text-dudex-muted font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={upiNote}
                  onChange={(e) => setUpiNote(e.target.value)}
                  placeholder="e.g. Website Development Payment"
                  className="input-dudex w-full"
                />
              </div>

              {/* Field 5: QR Code Name (Optional, for file download) */}
              <div className="space-y-1.5">
                <label className="font-semibold text-dudex-text dark:text-[#EDE3D9] block">
                  QR Code Name <span className="text-dudex-muted font-normal">(Optional, for download filename)</span>
                </label>
                <input
                  type="text"
                  value={upiQrName}
                  onChange={(e) => setUpiQrName(e.target.value)}
                  placeholder="e.g. Client-Payment-500"
                  className="input-dudex w-full"
                />
              </div>

              {/* Buttons */}
              <div className="pt-2 flex items-center gap-3">
                <button
                  type="submit"
                  disabled={upiLoading}
                  className="btn-primary text-xs py-2 px-5 flex items-center gap-2 font-semibold shadow-sm disabled:opacity-60"
                >
                  <QrCode className="w-4 h-4" />
                  <span>{upiLoading ? 'Generating UPI QR...' : 'Generate UPI QR'}</span>
                </button>

                {(upiId || upiAmount || upiQrResult) && (
                  <button
                    type="button"
                    onClick={handleResetUpiMode}
                    className="btn-secondary text-xs py-2 px-3.5 flex items-center gap-1.5 text-dudex-muted hover:text-dudex-primary"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* UPI Preview Card (5 Cols) */}
          <div className="lg:col-span-5 bg-white dark:bg-[#231914] p-5 sm:p-6 rounded-2xl border border-dudex-border dark:border-[#3D2D24] shadow-subtle space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-dudex-border dark:border-[#3D2D24]">
              <span className="font-bold text-sm text-dudex-primary dark:text-[#EDE3D9]">
                UPI Payment Preview
              </span>
              {upiQrResult && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  <CheckCircle2 className="w-3 h-3" /> Compatible QR
                </span>
              )}
            </div>

            {upiQrResult ? (
              <div className="space-y-4 animate-in zoom-in-95 duration-150">
                {/* Formatted Bill Header */}
                <div className="text-center p-3 rounded-xl bg-dudex-bg dark:bg-[#1E1510] border border-dudex-border dark:border-[#3D2D24] space-y-1">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-dudex-secondary dark:text-[#D4A373] block">
                    UPI PAYMENT QR
                  </span>
                  {upiQrResult.payeeName && (
                    <h3 className="font-bold text-base text-dudex-primary dark:text-[#EDE3D9]">
                      {upiQrResult.payeeName}
                    </h3>
                  )}
                  <div className="font-mono text-xs text-dudex-muted">
                    {upiQrResult.upiId}
                  </div>
                  <div className="text-2xl font-black text-emerald-700 dark:text-emerald-400 pt-1">
                    {upiQrResult.displayAmount}
                  </div>
                  {upiQrResult.note && (
                    <p className="text-[11px] text-dudex-muted italic pt-0.5">
                      "{upiQrResult.note}"
                    </p>
                  )}
                </div>

                {/* QR Code Container */}
                <div className="p-4 bg-white rounded-xl border border-dudex-border flex items-center justify-center shadow-inner max-w-[320px] mx-auto">
                  <img
                    src={upiQrResult.pngDataUrl}
                    alt={upiQrResult.qrName || 'Generated UPI QR'}
                    className="w-full h-auto aspect-square object-contain rounded"
                  />
                </div>

                {/* Actions */}
                <div className="space-y-2 pt-1">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadUpiPng}
                      className="btn-primary text-xs py-2 px-3 flex items-center justify-center gap-1.5 font-semibold"
                      title="Download high-resolution PNG QR"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download PNG</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadUpiSvg}
                      className="btn-secondary text-xs py-2 px-3 flex items-center justify-center gap-1.5 font-semibold text-dudex-primary dark:text-[#D4A373]"
                      title="Download scalable SVG QR"
                    >
                      <FileCode className="w-3.5 h-3.5" />
                      <span>Download SVG</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyUpiUri}
                    className="w-full btn-secondary text-xs py-2 px-3 flex items-center justify-center gap-1.5"
                  >
                    {copiedUpiUri ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                          UPI Payment Link Copied!
                        </span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy UPI Payment Link</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Required Verification Notice */}
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-[11px] text-amber-900 dark:text-amber-300 leading-relaxed flex items-start gap-2">
                  <Info className="w-4 h-4 shrink-0 text-amber-700 dark:text-amber-400 mt-0.5" />
                  <span>
                    Scan using a compatible UPI application. Verify the recipient UPI ID and amount before completing your payment. Payment is not processed or confirmed by this QR generator.
                  </span>
                </div>
              </div>
            ) : (
              <div className="py-12 px-4 text-center space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-dudex-bg dark:bg-[#1E1510] border border-dudex-border dark:border-[#3D2D24] flex items-center justify-center mx-auto text-dudex-muted">
                  <IndianRupee className="w-8 h-8 opacity-40" />
                </div>
                <div>
                  <h3 className="font-semibold text-dudex-primary dark:text-[#EDE3D9] text-sm">
                    No UPI QR Generated
                  </h3>
                  <p className="text-xs text-dudex-muted dark:text-[#BAA79B] mt-1 max-w-xs mx-auto">
                    Enter the recipient UPI ID and amount on the left and click <strong>Generate UPI QR</strong> to create your payment QR code.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default QRGeneratorPage;
