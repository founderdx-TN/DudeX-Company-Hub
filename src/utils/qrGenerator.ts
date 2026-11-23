/**
 * QR Code Generator Utilities — DudeX Innovations Company Hub
 * Generates client-side scannable QR codes for links & standard UPI payments.
 */

import QRCode from 'qrcode';

export interface UrlValidationResult {
  valid: boolean;
  normalizedUrl: string;
  error?: string;
}

export interface UpiValidationResult {
  valid: boolean;
  error?: string;
  cleanedUpiId?: string;
}

export interface AmountValidationResult {
  valid: boolean;
  amountNumber?: number;
  formattedAmount?: string;
  displayAmount?: string;
  error?: string;
}

export interface UpiUriParams {
  upiId: string;
  amount: number | string;
  payeeName?: string;
  note?: string;
}

/**
 * Normalizes and validates destination URLs (Websites, Google Forms, etc.)
 * Strictly allows http: and https: protocols.
 * Rejects javascript:, data:, file:, etc.
 */
export function normalizeAndValidateUrl(input: string): UrlValidationResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return { valid: false, normalizedUrl: '', error: 'Please enter a website or Google Form URL.' };
  }

  // Check for dangerous or forbidden protocols
  const protocolMatch = trimmed.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  if (protocolMatch) {
    const protocol = protocolMatch[1].toLowerCase();
    if (protocol !== 'http' && protocol !== 'https') {
      return {
        valid: false,
        normalizedUrl: '',
        error: `Protocol "${protocol}:" is not supported. Only secure http:// and https:// URLs are allowed.`,
      };
    }
  }

  // Normalize: if protocol is missing, prepend https://
  let normalized = trimmed;
  if (!/^https?:\/\//i.test(trimmed)) {
    normalized = `https://${trimmed}`;
  }

  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {
        valid: false,
        normalizedUrl: '',
        error: 'Only http:// and https:// URLs are allowed.',
      };
    }

    if (!parsed.hostname || parsed.hostname.length < 3) {
      return {
        valid: false,
        normalizedUrl: '',
        error: 'Please enter a valid domain name (e.g. dudexinnovations.in or forms.gle/example).',
      };
    }

    return {
      valid: true,
      normalizedUrl: parsed.href,
    };
  } catch {
    return {
      valid: false,
      normalizedUrl: '',
      error: 'Please enter a properly formatted URL (e.g. https://dudexinnovations.in).',
    };
  }
}

/**
 * Validates standard UPI ID (VPA)
 * Requirements:
 * - Must contain payee identifier and handle separated by '@'
 * - No spaces allowed
 * - Does not hardcode handles to support any valid bank/PSP
 */
export function validateUpiId(upiId: string): UpiValidationResult {
  const trimmed = upiId.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter a valid UPI ID (e.g. merchant@okaxis).' };
  }

  if (/\s/.test(trimmed)) {
    return { valid: false, error: 'UPI ID cannot contain spaces.' };
  }

  const parts = trimmed.split('@');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return {
      valid: false,
      error: 'Invalid UPI ID format. Must contain a username and handle separated by "@" (e.g. name@okaxis).',
    };
  }

  // Pattern check for alphanumeric, dot, hyphen, underscore
  const upiRegex = /^[a-zA-Z0-9_.-]+@[a-zA-Z0-9.-]+$/;
  if (!upiRegex.test(trimmed)) {
    return {
      valid: false,
      error: 'UPI ID contains invalid characters. Only alphanumeric, dots, hyphens, and underscores are allowed.',
    };
  }

  return {
    valid: true,
    cleanedUpiId: trimmed,
  };
}

/**
 * Validates amount in INR
 * Requirements:
 * - Positive number > 0
 * - Max 2 decimal places
 * - No letters or invalid characters
 */
export function validateAmount(amount: string | number): AmountValidationResult {
  const rawStr = String(amount).trim();
  if (!rawStr) {
    return { valid: false, error: 'Please enter an amount in INR (₹).' };
  }

  // Only digits and optional single decimal point with up to 2 decimal digits
  if (!/^\d+(\.\d{1,2})?$/.test(rawStr)) {
    if (/\.\d{3,}$/.test(rawStr)) {
      return { valid: false, error: 'Amount cannot have more than 2 decimal places.' };
    }
    return { valid: false, error: 'Please enter a valid numeric amount (e.g. 500 or 250.50).' };
  }

  const num = parseFloat(rawStr);
  if (isNaN(num) || !isFinite(num)) {
    return { valid: false, error: 'Please enter a valid numeric amount.' };
  }

  if (num <= 0) {
    return { valid: false, error: 'Amount must be greater than zero.' };
  }

  // Formatted string for UPI URI: if integer, use e.g. "500", if decimal, use e.g. "500.50"
  const formattedAmount = num % 1 === 0 ? num.toString() : num.toFixed(2);
  const displayAmount = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);

  return {
    valid: true,
    amountNumber: num,
    formattedAmount,
    displayAmount,
  };
}

/**
 * Builds standard UPI Payment URI
 * Structure: upi://pay?pa=UPI_ID&pn=PAYEE_NAME&am=AMOUNT&cu=INR&tn=PAYMENT_DESCRIPTION
 * Uses URLSearchParams with %20 space encoding
 */
export function buildUpiPaymentUri(params: UpiUriParams): string {
  const { upiId, amount, payeeName, note } = params;
  const searchParams = new URLSearchParams();

  // pa: Recipient UPI ID (required)
  searchParams.set('pa', upiId.trim());

  // pn: Payee Name (optional)
  if (payeeName && payeeName.trim()) {
    searchParams.set('pn', payeeName.trim());
  }

  // am: Amount (required)
  const amtStr = typeof amount === 'number'
    ? (amount % 1 === 0 ? amount.toString() : amount.toFixed(2))
    : String(amount).trim();
  searchParams.set('am', amtStr);

  // cu: Currency (INR)
  searchParams.set('cu', 'INR');

  // tn: Transaction Note / Description (optional)
  if (note && note.trim()) {
    searchParams.set('tn', note.trim());
  }

  // Use standard %20 for spaces in UPI URI instead of '+'
  const queryString = searchParams.toString().replace(/\+/g, '%20');
  return `upi://pay?${queryString}`;
}

/**
 * Creates safe sanitized filename for QR code downloads
 */
export function getSanitizedQrFilename(
  name: string | undefined,
  defaultPrefix: string,
  ext: 'png' | 'svg'
): string {
  if (name && name.trim()) {
    const slug = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (slug) {
      return `dudex-${slug}-qr.${ext}`;
    }
  }
  return `${defaultPrefix}.${ext}`;
}

/**
 * Generates high-quality client-side QR Code as a Data URL (PNG)
 */
export async function generateQrPngDataUrl(
  text: string,
  options?: {
    width?: number;
    margin?: number;
    errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
  }
): Promise<string> {
  return QRCode.toDataURL(text, {
    width: options?.width || 600,
    margin: options?.margin !== undefined ? options.margin : 4,
    errorCorrectionLevel: options?.errorCorrectionLevel || 'M',
    color: {
      dark: '#000000',
      light: '#ffffff',
    },
  });
}

/**
 * Generates pure client-side scalable Vector QR Code (SVG string)
 */
export async function generateQrSvgString(
  text: string,
  options?: {
    margin?: number;
    errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
  }
): Promise<string> {
  return QRCode.toString(text, {
    type: 'svg',
    margin: options?.margin !== undefined ? options.margin : 4,
    errorCorrectionLevel: options?.errorCorrectionLevel || 'M',
    color: {
      dark: '#000000',
      light: '#ffffff',
    },
  });
}

/**
 * Triggers client-side download of PNG QR code
 */
export function downloadQrPng(dataUrl: string, filename: string): void {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Triggers client-side download of SVG QR code
 */
export function downloadQrSvg(svgString: string, filename: string): void {
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
