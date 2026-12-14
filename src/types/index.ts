// Types for DudeX Innovations Company Hub

export type DomainStatus = 'active' | 'expiring_soon' | 'expired' | 'needs_verification';
export type VerificationStatus = 'Verified' | 'Needs Verification';

export interface CredentialItem {
  id: string;
  label: string;
  value: string;
  type?: 'password' | 'secret' | 'token' | 'pin';
}

export interface DomainItem {
  id: string;
  projectName: string; // e.g. "Dudexai", "DudeX Innovations", "Snaxia", "Ilm Smart Academy", "Rez1"
  businessName?: string;
  domainName: string; // e.g. "dudexai.com", "dudexinnovations.in"
  domainProvider: string; // "Namecheap", "GoDaddy", "Hostinger", "Cloudflare", "Other"
  customProviderName?: string;
  purchaseEmail: string;
  purchaseDate?: string;
  expiryDate?: string;
  renewalDate?: string;
  purchaseAmount?: number;
  currency?: string;
  autoRenew: boolean;
  providerUsername?: string;
  providerPassword?: string;
  loginUrl?: string;
  notes?: string;
  importantNotes?: string;
  status: DomainStatus;
  createdAt: string;
  updatedAt?: string;
}

export type EmailProvider = 'zoho' | 'google' | 'outlook' | 'other';

export interface BusinessEmailAccount {
  id: string;
  domainId?: string;
  provider: EmailProvider;
  customProviderName?: string;
  accountDisplayName: string; // e.g. "Account 1", "Founder Mail"
  email: string;
  username?: string;
  password?: string;
  alternateCredentials: CredentialItem[];
  recoveryEmail?: string;
  recoveryPhone?: string;
  loginUrl?: string;
  twoFactorStatus: 'Enabled' | 'Disabled' | 'SMS' | 'App' | 'Security Key';
  verificationStatus: VerificationStatus;
  notes?: string;
  createdAt: string;
}

export interface GitHubAccount {
  id: string;
  domainId: string;
  accountName?: string;
  username?: string;
  loginEmail?: string;
  passwordOrSecret?: string;
  repoName?: string;
  repoUrl?: string;
  profileUrl?: string;
  mainBranch?: string;
  verificationStatus: VerificationStatus;
  notes?: string;
  createdAt: string;
}

export interface SupabaseAccount {
  id: string;
  domainId: string;
  projectName?: string;
  loginEmail?: string;
  username?: string;
  password?: string;
  passwordType?: string; // e.g. "Database Password", "Dashboard Password", "Service Role Key"
  dashboardUrl?: string;
  projectRefId?: string;
  projectUrl?: string;
  publishableKey?: string;
  serviceRoleKey?: string;
  additionalDetails?: string;
  verificationStatus: VerificationStatus;
  createdAt: string;
}

export type HostingProviderType = 'Netlify' | 'Cloudflare' | 'Vercel' | 'Hostinger' | 'Other';

export interface HostingAccount {
  id: string;
  domainId: string;
  provider: HostingProviderType | string;
  customProviderName?: string;
  accountEmail?: string;
  username?: string;
  password?: string;
  passwordType?: string; // e.g. "Account Password", "API Access Token", "Deploy Secret"
  dashboardUrl?: string;
  websiteName?: string;
  websiteUrl?: string;
  hostingPlan?: string;
  deploymentProjectName?: string;
  deploymentStatus: 'Active' | 'Deploying' | 'Maintenance' | 'Paused';
  verificationStatus: VerificationStatus;
  notes?: string;
  createdAt: string;
}

export interface CustomField {
  id: string;
  label: string;
  value: string;
  type: 'text' | 'email' | 'url' | 'password' | 'date' | 'number';
}

export interface CustomSection {
  id: string;
  domainId: string;
  title: string; // e.g. "PhonePe Gateway", "Import & Export Portal"
  serviceName?: string;
  notes?: string;
  documentAttachmentName?: string;
  documentAttachmentUrl?: string;
  fields: CustomField[];
  createdAt: string;
}

export type SocialPlatform =
  | 'Instagram'
  | 'LinkedIn'
  | 'Facebook'
  | 'YouTube'
  | 'X'
  | 'Pinterest'
  | 'Threads'
  | 'Other';

export interface SocialMediaAccount {
  id: string;
  platform: SocialPlatform;
  customPlatform?: string;
  businessName: string; // e.g. "DudeX Innovations", "DudeX AI", "DudeX Smart Academy"
  accountName: string;
  username: string; // Handle
  loginEmail: string;
  phoneNumber?: string;
  password?: string;
  alternateCredentials: CredentialItem[];
  recoveryEmail?: string;
  recoveryPhone?: string;
  twoFactorStatus: 'Enabled' | 'Disabled' | 'SMS' | 'Authenticator' | 'Backup Codes';
  backupCodes?: string;
  profileUrl?: string;
  accountOwner?: string;
  followersCount?: number;
  verificationStatus: VerificationStatus;
  notes?: string;
  createdAt: string;
}

export type BillingFrequency =
  | 'Monthly'
  | 'Quarterly'
  | 'Half-Yearly'
  | 'Yearly'
  | 'Custom'
  | 'One-Time';

export type PaymentStatus =
  | 'Pending'
  | 'Payment Requested'
  | 'Partially Paid'
  | 'Paid'
  | 'Overdue'
  | 'Paused'
  | 'Cancelled';

export interface PaymentRecord {
  id: string;
  subscriptionId?: string;
  productName: string;
  amountDue: number;
  amountReceived: number;
  paymentDate: string;
  paymentMethod: 'UPI' | 'Bank Transfer' | 'Credit Card' | 'Debit Card' | 'Cash' | 'PayPal' | 'Other';
  transactionReference?: string;
  notes?: string;
  status: 'Paid' | 'Partially Paid' | 'Pending';
  recordedAt: string;
}

export interface ProductCustomer {
  name: string;
  companyName?: string;
  contactPerson?: string;
  email: string;
  phone?: string;
  whatsapp?: string;
}

export interface ReminderConfig {
  enabled: boolean;
  recipientEmail: string; // default: "founderdx@gmail.com"
  recipientEmails?: string[]; // Multiple recipient email IDs (e.g. 3 emails)
  reminderDate?: string;
  reminderTime?: string; // e.g. "09:00" Asia/Kolkata
  advanceDays: number[]; // [7, 3, 1, 0]
  notes?: string;
}

export interface ProductSubscription {
  id: string;
  name: string;
  description?: string;
  websiteUrl?: string;
  associatedDomainId?: string;
  associatedDomainName?: string;
  hostingProvider?: string;
  status: 'active' | 'paused' | 'development' | 'cancelled';
  subscriptionAmount: number;
  currency: string; // INR ₹ default
  subscriptionType: 'Recurring' | 'One-Time' | 'Trial';
  subscriptionStartDate: string;
  firstSubscriptionDate?: string;
  renewalDate: string; // e.g. "2026-11-15"
  renewalTime?: string; // e.g. "09:00" or "22:55"
  renewalDay: number; // 1-31
  billingFrequency: BillingFrequency;
  customer: ProductCustomer;
  reminderConfig: ReminderConfig;
  paymentStatus: PaymentStatus;
  paymentHistory: PaymentRecord[];
  createdAt: string;
}

export interface InAppNotification {
  id: string;
  type: 'renewal_due' | 'renewal_upcoming' | 'payment_received' | 'system';
  title: string;
  message: string;
  subscriptionId?: string;
  productName: string;
  domainName: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  amount: number;
  currency: string;
  renewalDate: string;
  reminderTime?: string;
  paymentStatus: PaymentStatus | string;
  recipientEmail: string;
  recipientEmails?: string[];
  read: boolean;
  createdAt: string;
}

export interface SimulatedEmailRecord {
  id: string;
  subscriptionId: string;
  productName: string;
  domainName: string;
  recipientEmail: string;
  recipientEmails?: string[];
  subject: string;
  htmlContent: string;
  plainText: string;
  renewalDate: string;
  reminderTime?: string;
  amount: number;
  currency: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  paymentStatus: string;
  sentAt: string;
  status: 'Simulated – Demo Mode' | 'Dispatched via SMTP' | 'Sent via Gmail' | 'Delivered via Resend' | 'Queued for Delivery';
}

export interface ActivityLog {
  id: string;
  action: string;
  entityType: 'domain' | 'email' | 'dev_account' | 'custom_section' | 'social' | 'product' | 'payment';
  entityName: string;
  timestamp: string;
  details?: string;
}
