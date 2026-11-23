import { ProductSubscription } from '../types';

/**
 * Generates a professional DudeX Innovations branded HTML email template
 * for monthly subscription renewals. Supports single or multiple recipient email addresses.
 */
export function generateRenewalEmailHtml(
  sub: ProductSubscription,
  recipientEmail: string | string[] = 'founderdx@gmail.com'
): {
  subject: string;
  html: string;
  text: string;
  recipientList: string[];
  gmailComposeUrl: string;
  mailtoUrl: string;
} {
  const recipientList: string[] = Array.isArray(recipientEmail)
    ? recipientEmail.map((e) => e.trim()).filter(Boolean)
    : String(recipientEmail)
        .split(',')
        .map((e) => e.trim())
        .filter(Boolean);

  const recipientDisplay = recipientList.length > 0 ? recipientList.join(', ') : 'founderdx@gmail.com';

  const subject = `Monthly Subscription Renewal Due – ${sub.name}`;
  const formattedAmount = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: sub.currency || 'INR',
    maximumFractionDigits: 0,
  }).format(sub.subscriptionAmount);

  const text = `
DUDEX INNOVATIONS — MONTHLY SUBSCRIPTION RENEWAL NOTICE
=========================================================
Product Name:        ${sub.name}
Domain Name:         ${sub.associatedDomainName || 'Not linked'}
Renewal Due Date:    ${sub.renewalDate} at ${sub.renewalTime || sub.reminderConfig?.reminderTime || '09:00'} IST
Renewal Amount:      ${formattedAmount} (${sub.billingFrequency})
Customer Name:       ${sub.customer.name}
Customer Company:    ${sub.customer.companyName || 'N/A'}
Customer Email:      ${sub.customer.email}
Customer Phone:      ${sub.customer.phone || 'N/A'}
Customer WhatsApp:   ${sub.customer.whatsapp || 'N/A'}
Payment Status:      ${sub.paymentStatus}
Reminder Recipients: ${recipientDisplay}

Notice: Monthly subscription renewal is due for ${sub.name}. The customer subscription amount is ${formattedAmount}. Please contact the customer to collect the renewal payment.

Best regards,
DudeX Innovations Billing & Governance Team
dudexinnovations@gmail.com | https://dudexinnovations.in
`.trim();

  // Gmail Web Composer URL pre-filling To:, Subject, and Body
  const toParam = recipientList.join(',');
  const gmailComposeUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(toParam)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
  const mailtoUrl = `mailto:${encodeURIComponent(toParam)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${subject}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #F8F5F1; margin: 0; padding: 20px; color: #2D241F; }
    .container { max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; overflow: hidden; border: 1px solid #E2D6CB; box-shadow: 0 4px 16px rgba(91,56,40,0.06); }
    .header { background-color: #5B3828; color: #FFFFFF; padding: 24px; text-align: center; }
    .header h1 { margin: 8px 0 0; font-size: 20px; font-weight: 600; letter-spacing: 0.5px; }
    .header p { margin: 4px 0 0; font-size: 13px; color: #EDE3D9; }
    .badge { display: inline-block; background-color: #EDE3D9; color: #5B3828; font-weight: 600; font-size: 11px; padding: 4px 10px; border-radius: 999px; text-transform: uppercase; margin-bottom: 8px; }
    .body-content { padding: 28px; }
    .alert-banner { background-color: #FEF3C7; border-left: 4px solid #D97706; padding: 14px 16px; border-radius: 6px; margin-bottom: 24px; font-size: 14px; color: #92400E; }
    .details-table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
    .details-table th, .details-table td { padding: 10px 12px; text-align: left; font-size: 14px; border-bottom: 1px solid #F4ECE4; }
    .details-table th { color: #6E5D53; font-weight: 500; width: 38%; }
    .details-table td { color: #2D241F; font-weight: 600; }
    .amount-highlight { font-size: 18px; color: #5B3828; }
    .status-badge { display: inline-block; padding: 3px 8px; border-radius: 4px; font-size: 12px; font-weight: 600; background-color: #FEE2E2; color: #991B1B; }
    .status-paid { background-color: #DCFCE7; color: #166534; }
    .btn-row { text-align: center; margin: 28px 0 16px; }
    .cta-button { display: inline-block; background-color: #5B3828; color: #FFFFFF; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-size: 14px; font-weight: 600; }
    .footer { background-color: #F8F5F1; border-top: 1px solid #E2D6CB; padding: 20px 28px; font-size: 12px; color: #6E5D53; line-height: 1.5; }
    .demo-notice { margin-top: 10px; padding: 10px; background-color: #EDE3D9; border-radius: 6px; font-size: 11px; color: #5B3828; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="badge">DudeX Innovations • Company Hub</div>
      <h1>Monthly Subscription Renewal Due</h1>
      <p>Automated Billing & Accounts Notification</p>
    </div>
    
    <div class="body-content">
      <div class="alert-banner">
        <strong>Notice:</strong> Monthly subscription renewal is due for <strong>${sub.name}</strong>. The customer subscription amount is <strong>${formattedAmount}</strong>. Please contact the customer to collect the renewal payment.
      </div>

      <table class="details-table">
        <tr>
          <th>Product Name</th>
          <td>${sub.name}</td>
        </tr>
        <tr>
          <th>Associated Domain</th>
          <td>${sub.associatedDomainName || 'Not linked'}</td>
        </tr>
        <tr>
          <th>Renewal Due Date & Time</th>
          <td>${sub.renewalDate} at ${sub.renewalTime || sub.reminderConfig?.reminderTime || '09:00'} IST</td>
        </tr>
        <tr>
          <th>Renewal Amount</th>
          <td class="amount-highlight">${formattedAmount} (${sub.billingFrequency})</td>
        </tr>
        <tr>
          <th>Customer Name</th>
          <td>${sub.customer.name}</td>
        </tr>
        <tr>
          <th>Company</th>
          <td>${sub.customer.companyName || 'Not specified'}</td>
        </tr>
        <tr>
          <th>Customer Email</th>
          <td><a href="mailto:${sub.customer.email}" style="color: #5B3828;">${sub.customer.email}</a></td>
        </tr>
        <tr>
          <th>Customer Phone</th>
          <td>${sub.customer.phone || 'Not provided'}</td>
        </tr>
        <tr>
          <th>Payment Status</th>
          <td>
            <span class="status-badge ${sub.paymentStatus === 'Paid' ? 'status-paid' : ''}">${sub.paymentStatus}</span>
          </td>
        </tr>
        <tr>
          <th>Reminder Recipients</th>
          <td>${recipientDisplay}</td>
        </tr>
      </table>

      <div class="btn-row">
        <a href="mailto:${sub.customer.email}?subject=Payment%20Renewal%20Invoice%20-%20DudeX%20Innovations" class="cta-button">
          Email Customer Invoice
        </a>
      </div>
    </div>

    <div class="footer">
      <div><strong>DudeX Innovations Private Limited</strong> — Corporate Management & Cloud Systems</div>
      <div style="margin-top: 4px;">Configured Recipients: <strong>${recipientDisplay}</strong></div>
      <div class="demo-notice">
        <strong>Direct Dispatch:</strong> Use the 1-Click "Send via Gmail" button in Company Hub to dispatch this notification to all 3 recipient addresses simultaneously.
      </div>
    </div>
  </div>
</body>
</html>
  `.trim();

  return { subject, html, text, recipientList, gmailComposeUrl, mailtoUrl };
}


