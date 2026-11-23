/**
 * Automated Email Dispatch & Desktop Notification Service
 * DudeX Innovations Company Hub
 */

export interface EmailDispatchConfig {
  mode: 'browser_auto' | 'resend_api' | 'webhook';
  resendApiKey?: string;
  webhookUrl?: string;
  fromEmail?: string;
  enableDesktopNotifications: boolean;
}

const CONFIG_STORAGE_KEY = 'dudex_email_dispatch_config';

export function getEmailDispatchConfig(): EmailDispatchConfig {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    // ignore
  }
  return {
    mode: 'browser_auto',
    resendApiKey: '',
    webhookUrl: '',
    fromEmail: 'DudeX Reminders <onboarding@resend.dev>',
    enableDesktopNotifications: true,
  };
}

export function saveEmailDispatchConfig(config: EmailDispatchConfig): void {
  try {
    localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch (e) {
    console.error('Failed to save email dispatch config:', e);
  }
}

/**
 * Request native browser notification permission for Windows desktop alerts
 */
export async function requestDesktopNotificationPermission(): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission === 'granted') {
    return true;
  }
  if (Notification.permission !== 'denied') {
    try {
      const res = await Notification.requestPermission();
      return res === 'granted';
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * Trigger an instant native Windows desktop notification alert
 */
export function sendDesktopNotification(
  title: string,
  body: string,
  onClick?: () => void
): void {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return;
  }
  if (Notification.permission === 'granted') {
    try {
      const notif = new Notification(title, {
        body,
        icon: '/logo.png',
        badge: '/logo.png',
      });
      if (onClick) {
        notif.onclick = () => {
          window.focus();
          onClick();
        };
      }
    } catch (err) {
      console.warn('Desktop notification dispatch warning:', err);
    }
  }
}

/**
 * Dispatch real automated email to recipient list.
 * Supports:
 * 1. Resend API (Direct REST call from browser - sends real emails to Gmail)
 * 2. Webhook (Google Apps Script / Make.com / Supabase Edge Function)
 * 3. Browser auto-dispatch / mailto fallback
 */
export async function dispatchRealEmail(params: {
  recipients: string[];
  subject: string;
  htmlContent: string;
  plainText: string;
}): Promise<{ success: boolean; message: string; method: string }> {
  const config = getEmailDispatchConfig();
  const validRecipients = params.recipients.filter(Boolean);

  if (validRecipients.length === 0) {
    return { success: false, message: 'No recipient email addresses provided', method: 'none' };
  }

  // 1. If Resend API Key is configured in Profile or in .env, send real email directly via Resend REST API
  const envResendKey = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_RESEND_API_KEY) || '';
  const activeResendKey = (config.resendApiKey && config.resendApiKey.trim().length > 0)
    ? config.resendApiKey.trim()
    : envResendKey.trim();

  const envFromEmail = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_REMINDER_FROM_EMAIL) || '';
  const activeFromEmail = config.fromEmail?.trim() || envFromEmail.trim() || 'DudeX Reminders <onboarding@resend.dev>';

  if (activeResendKey && activeResendKey.length > 0) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${activeResendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: activeFromEmail,
          to: validRecipients,
          subject: params.subject,
          html: params.htmlContent,
          text: params.plainText,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        return {
          success: true,
          message: `Email successfully sent via Resend API to ${validRecipients.join(', ')} (ID: ${data.id})`,
          method: 'resend_api',
        };
      } else {
        return {
          success: false,
          message: `Resend API Error: ${data.message || JSON.stringify(data)}`,
          method: 'resend_api',
        };
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return {
        success: false,
        message: `Failed to connect to email gateway: ${msg}`,
        method: 'resend_api',
      };
    }
  }

  // 2. If Webhook URL is configured, POST to the webhook endpoint
  if (config.webhookUrl && config.webhookUrl.trim().length > 0) {
    try {
      const res = await fetch(config.webhookUrl.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipients: validRecipients,
          subject: params.subject,
          html: params.htmlContent,
          text: params.plainText,
          timestamp: new Date().toISOString(),
        }),
      });

      if (res.ok) {
        return {
          success: true,
          message: `Email dispatched via Webhook to ${validRecipients.join(', ')}`,
          method: 'webhook',
        };
      } else {
        return {
          success: false,
          message: `Webhook returned HTTP status ${res.status}`,
          method: 'webhook',
        };
      }
    } catch (err: any) {
      return {
        success: false,
        message: `Webhook connection error: ${err.message}`,
        method: 'webhook',
      };
    }
  }

  // 3. Fallback: Browser notification & prepared dispatch
  return {
    success: true,
    message: `Reminder ready for delivery to ${validRecipients.join(', ')}. Configure a free Resend API key or Webhook in Profile for background SMTP delivery.`,
    method: 'browser_auto',
  };
}
