// ==============================================================================
// DUDEX INNOVATIONS — CENTRALIZED SUPABASE DATA SERVICE
// Production Database Operations: Full CRUD, Normalized Relations & Realtime
// ==============================================================================

import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  DomainItem,
  BusinessEmailAccount,
  GitHubAccount,
  SupabaseAccount,
  HostingAccount,
  CustomSection,
  SocialMediaAccount,
  ProductSubscription,
  PaymentRecord,
  InAppNotification,
  ActivityLog,
} from '../types';
import {
  INITIAL_DOMAINS,
  INITIAL_EMAIL_ACCOUNTS,
  INITIAL_GITHUB_ACCOUNTS,
  INITIAL_SUPABASE_ACCOUNTS,
  INITIAL_HOSTING_ACCOUNTS,
  INITIAL_CUSTOM_SECTIONS,
  INITIAL_SOCIAL_ACCOUNTS,
  INITIAL_PRODUCT_SUBSCRIPTIONS,
} from '../constants/initialData';

// Helper to map snake_case database rows to camelCase frontend models
function mapDomainFromDb(row: Record<string, unknown>): DomainItem {
  return {
    id: String(row.id),
    projectName: String(row.project_name || ''),
    businessName: row.business_name ? String(row.business_name) : undefined,
    domainName: String(row.domain_name || ''),
    domainProvider: String(row.domain_provider || 'Namecheap'),
    customProviderName: row.custom_provider_name ? String(row.custom_provider_name) : undefined,
    purchaseEmail: String(row.purchase_email || ''),
    purchaseDate: row.purchase_date ? String(row.purchase_date) : undefined,
    expiryDate: row.expiry_date ? String(row.expiry_date) : undefined,
    renewalDate: row.renewal_date ? String(row.renewal_date) : undefined,
    purchaseAmount: row.purchase_amount ? Number(row.purchase_amount) : undefined,
    currency: row.currency ? String(row.currency) : 'INR',
    autoRenew: Boolean(row.auto_renew),
    providerUsername: row.provider_username ? String(row.provider_username) : undefined,
    providerPassword: row.provider_password ? String(row.provider_password) : undefined,
    loginUrl: row.login_url ? String(row.login_url) : undefined,
    notes: row.notes ? String(row.notes) : undefined,
    importantNotes: row.important_notes ? String(row.important_notes) : undefined,
    status: (row.status as DomainItem['status']) || 'active',
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function mapDomainToDb(item: Partial<DomainItem>): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  if (item.id !== undefined) row.id = item.id;
  if (item.projectName !== undefined) row.project_name = item.projectName;
  if (item.businessName !== undefined) row.business_name = item.businessName;
  if (item.domainName !== undefined) row.domain_name = item.domainName;
  if (item.domainProvider !== undefined) row.domain_provider = item.domainProvider;
  if (item.customProviderName !== undefined) row.custom_provider_name = item.customProviderName;
  if (item.purchaseEmail !== undefined) row.purchase_email = item.purchaseEmail;
  if (item.purchaseDate !== undefined) row.purchase_date = item.purchaseDate;
  if (item.expiryDate !== undefined) row.expiry_date = item.expiryDate;
  if (item.renewalDate !== undefined) row.renewal_date = item.renewalDate;
  if (item.purchaseAmount !== undefined) row.purchase_amount = item.purchaseAmount;
  if (item.currency !== undefined) row.currency = item.currency;
  if (item.autoRenew !== undefined) row.auto_renew = item.autoRenew;
  if (item.providerUsername !== undefined) row.provider_username = item.providerUsername;
  if (item.providerPassword !== undefined) row.provider_password = item.providerPassword;
  if (item.loginUrl !== undefined) row.login_url = item.loginUrl;
  if (item.notes !== undefined) row.notes = item.notes;
  if (item.importantNotes !== undefined) row.important_notes = item.importantNotes;
  if (item.status !== undefined) row.status = item.status;
  return row;
}

// ==============================================================================
// 1. DOMAINS API
// ==============================================================================
export async function dbFetchDomains(): Promise<DomainItem[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase.from('domains').select('*').order('created_at', { ascending: false });
  if (error) {
    console.warn('[DudeX Supabase] dbFetchDomains error:', error);
    return [];
  }
  return (data || []).map(mapDomainFromDb);
}

export async function dbCreateDomain(
  domain: Omit<DomainItem, 'id' | 'createdAt'>,
  id: string
): Promise<DomainItem> {
  if (!isSupabaseConfigured) throw new Error('Supabase not configured');
  const dbPayload = {
    ...mapDomainToDb(domain),
    id,
  };
  const { data, error } = await supabase.from('domains').insert(dbPayload).select().single();
  if (error) throw error;
  return mapDomainFromDb(data);
}

export async function dbUpdateDomain(id: string, updates: Partial<DomainItem>): Promise<void> {
  if (!isSupabaseConfigured) return;
  const dbPayload = mapDomainToDb(updates);
  const { error } = await supabase.from('domains').update(dbPayload).eq('id', id);
  if (error) throw error;
}

export async function dbDeleteDomain(id: string): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from('domains').delete().eq('id', id);
  if (error) throw error;
}

// ==============================================================================
// 2. BUSINESS EMAIL ACCOUNTS API
// ==============================================================================
export async function dbFetchEmails(): Promise<BusinessEmailAccount[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase.from('domain_emails').select('*').order('created_at', { ascending: true });
  if (error) {
    console.warn('[DudeX Supabase] dbFetchEmails error:', error);
    return [];
  }
  return (data || []).map((row) => ({
    id: String(row.id),
    domainId: row.domain_id ? String(row.domain_id) : undefined,
    provider: row.provider as BusinessEmailAccount['provider'],
    customProviderName: row.custom_provider_name ? String(row.custom_provider_name) : undefined,
    accountDisplayName: String(row.account_display_name),
    email: String(row.email),
    username: row.username ? String(row.username) : undefined,
    password: row.password ? String(row.password) : undefined,
    alternateCredentials: row.alternate_credentials || [],
    recoveryEmail: row.recovery_email ? String(row.recovery_email) : undefined,
    recoveryPhone: row.recovery_phone ? String(row.recovery_phone) : undefined,
    loginUrl: row.login_url ? String(row.login_url) : undefined,
    twoFactorStatus: row.two_factor_status || 'Disabled',
    verificationStatus: row.verification_status || 'Needs Verification',
    notes: row.notes ? String(row.notes) : undefined,
    createdAt: String(row.created_at || new Date().toISOString()),
  }));
}

export async function dbCreateEmail(item: BusinessEmailAccount): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from('domain_emails').insert({
    id: item.id,
    domain_id: item.domainId || null,
    provider: item.provider,
    custom_provider_name: item.customProviderName,
    account_display_name: item.accountDisplayName,
    email: item.email,
    username: item.username,
    password: item.password,
    alternate_credentials: item.alternateCredentials || [],
    recovery_email: item.recoveryEmail,
    recovery_phone: item.recoveryPhone,
    login_url: item.loginUrl,
    two_factor_status: item.twoFactorStatus,
    verification_status: item.verificationStatus,
    notes: item.notes,
  });
  if (error) throw error;
}

export async function dbUpdateEmail(id: string, updates: Partial<BusinessEmailAccount>): Promise<void> {
  if (!isSupabaseConfigured) return;
  const dbPayload: Record<string, unknown> = {};
  if (updates.domainId !== undefined) dbPayload.domain_id = updates.domainId || null;
  if (updates.accountDisplayName !== undefined) dbPayload.account_display_name = updates.accountDisplayName;
  if (updates.email !== undefined) dbPayload.email = updates.email;
  if (updates.username !== undefined) dbPayload.username = updates.username;
  if (updates.password !== undefined) dbPayload.password = updates.password;
  if (updates.provider !== undefined) dbPayload.provider = updates.provider;
  if (updates.twoFactorStatus !== undefined) dbPayload.two_factor_status = updates.twoFactorStatus;
  if (updates.verificationStatus !== undefined) dbPayload.verification_status = updates.verificationStatus;
  if (updates.loginUrl !== undefined) dbPayload.login_url = updates.loginUrl;
  if (updates.recoveryEmail !== undefined) dbPayload.recovery_email = updates.recoveryEmail;
  if (updates.recoveryPhone !== undefined) dbPayload.recovery_phone = updates.recoveryPhone;
  if (updates.alternateCredentials !== undefined) dbPayload.alternate_credentials = updates.alternateCredentials;
  if (updates.notes !== undefined) dbPayload.notes = updates.notes;
  const { error } = await supabase.from('domain_emails').update(dbPayload).eq('id', id);
  if (error) throw error;
}

export async function dbDeleteEmail(id: string): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from('domain_emails').delete().eq('id', id);
  if (error) throw error;
}

// ==============================================================================
// 3. TECHNICAL ACCOUNTS (GITHUB, SUPABASE, HOSTING)
// ==============================================================================
export async function dbFetchTechnicalAccounts() {
  if (!isSupabaseConfigured) return { github: [], supabase: [], hosting: [] };
  const [ghRes, sbRes, hostRes] = await Promise.all([
    supabase.from('domain_github_accounts').select('*').order('created_at', { ascending: true }),
    supabase.from('domain_supabase_accounts').select('*').order('created_at', { ascending: true }),
    supabase.from('domain_hosting_accounts').select('*').order('created_at', { ascending: true }),
  ]);

  const github: GitHubAccount[] = (ghRes.data || []).map((r) => ({
    id: String(r.id),
    domainId: String(r.domain_id),
    accountName: r.account_name,
    username: r.username,
    loginEmail: r.login_email,
    passwordOrSecret: r.password_or_secret,
    repoName: r.repo_name,
    repoUrl: r.repo_url,
    profileUrl: r.profile_url,
    mainBranch: r.main_branch,
    verificationStatus: r.verification_status || 'Needs Verification',
    notes: r.notes,
    createdAt: r.created_at,
  }));

  const supabaseAccs: SupabaseAccount[] = (sbRes.data || []).map((r) => ({
    id: String(r.id),
    domainId: String(r.domain_id),
    projectName: r.project_name,
    loginEmail: r.login_email,
    username: r.username,
    password: r.password,
    passwordType: r.password_type,
    dashboardUrl: r.dashboard_url,
    projectRefId: r.project_ref_id,
    projectUrl: r.project_url,
    publishableKey: r.publishable_key,
    serviceRoleKey: r.service_role_key,
    additionalDetails: r.additional_details,
    verificationStatus: r.verification_status || 'Needs Verification',
    createdAt: r.created_at,
  }));

  const hosting: HostingAccount[] = (hostRes.data || []).map((r) => ({
    id: String(r.id),
    domainId: String(r.domain_id),
    provider: r.provider,
    customProviderName: r.custom_provider_name,
    accountEmail: r.account_email,
    username: r.username,
    password: r.password,
    passwordType: r.password_type,
    dashboardUrl: r.dashboard_url,
    websiteName: r.website_name,
    websiteUrl: r.website_url,
    hostingPlan: r.hosting_plan,
    deploymentProjectName: r.deployment_project_name,
    deploymentStatus: r.deployment_status || 'Active',
    verificationStatus: r.verification_status || 'Needs Verification',
    notes: r.notes,
    createdAt: r.created_at,
  }));

  return { github, supabase: supabaseAccs, hosting };
}

export async function dbCreateGitHubAccount(item: GitHubAccount): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from('domain_github_accounts').insert({
    id: item.id,
    domain_id: item.domainId,
    account_name: item.accountName,
    username: item.username,
    login_email: item.loginEmail,
    password_or_secret: item.passwordOrSecret,
    repo_name: item.repoName,
    repo_url: item.repoUrl,
    profile_url: item.profileUrl,
    main_branch: item.mainBranch,
    verification_status: item.verificationStatus,
    notes: item.notes,
  });
  if (error) throw error;
}

export async function dbUpdateGitHubAccount(id: string, updates: Partial<GitHubAccount>): Promise<void> {
  if (!isSupabaseConfigured) return;
  const dbPayload: Record<string, unknown> = {};
  if (updates.accountName !== undefined) dbPayload.account_name = updates.accountName;
  if (updates.username !== undefined) dbPayload.username = updates.username;
  if (updates.loginEmail !== undefined) dbPayload.login_email = updates.loginEmail;
  if (updates.passwordOrSecret !== undefined) dbPayload.password_or_secret = updates.passwordOrSecret;
  if (updates.repoName !== undefined) dbPayload.repo_name = updates.repoName;
  if (updates.repoUrl !== undefined) dbPayload.repo_url = updates.repoUrl;
  if (updates.profileUrl !== undefined) dbPayload.profile_url = updates.profileUrl;
  if (updates.mainBranch !== undefined) dbPayload.main_branch = updates.mainBranch;
  if (updates.verificationStatus !== undefined) dbPayload.verification_status = updates.verificationStatus;
  if (updates.notes !== undefined) dbPayload.notes = updates.notes;
  const { error } = await supabase.from('domain_github_accounts').update(dbPayload).eq('id', id);
  if (error) throw error;
}

export async function dbDeleteGitHubAccount(id: string): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from('domain_github_accounts').delete().eq('id', id);
  if (error) throw error;
}

export async function dbCreateSupabaseAccount(item: SupabaseAccount): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from('domain_supabase_accounts').insert({
    id: item.id,
    domain_id: item.domainId,
    project_name: item.projectName,
    login_email: item.loginEmail,
    username: item.username,
    password: item.password,
    password_type: item.passwordType,
    dashboard_url: item.dashboardUrl,
    project_ref_id: item.projectRefId,
    project_url: item.projectUrl,
    publishable_key: item.publishableKey,
    service_role_key: item.serviceRoleKey,
    additional_details: item.additionalDetails,
    verification_status: item.verificationStatus,
  });
  if (error) throw error;
}

export async function dbUpdateSupabaseAccount(id: string, updates: Partial<SupabaseAccount>): Promise<void> {
  if (!isSupabaseConfigured) return;
  const dbPayload: Record<string, unknown> = {};
  if (updates.projectName !== undefined) dbPayload.project_name = updates.projectName;
  if (updates.loginEmail !== undefined) dbPayload.login_email = updates.loginEmail;
  if (updates.username !== undefined) dbPayload.username = updates.username;
  if (updates.password !== undefined) dbPayload.password = updates.password;
  if (updates.passwordType !== undefined) dbPayload.password_type = updates.passwordType;
  if (updates.dashboardUrl !== undefined) dbPayload.dashboard_url = updates.dashboardUrl;
  if (updates.projectRefId !== undefined) dbPayload.project_ref_id = updates.projectRefId;
  if (updates.projectUrl !== undefined) dbPayload.project_url = updates.projectUrl;
  if (updates.publishableKey !== undefined) dbPayload.publishable_key = updates.publishableKey;
  if (updates.serviceRoleKey !== undefined) dbPayload.service_role_key = updates.serviceRoleKey;
  if (updates.additionalDetails !== undefined) dbPayload.additional_details = updates.additionalDetails;
  if (updates.verificationStatus !== undefined) dbPayload.verification_status = updates.verificationStatus;
  const { error } = await supabase.from('domain_supabase_accounts').update(dbPayload).eq('id', id);
  if (error) throw error;
}

export async function dbDeleteSupabaseAccount(id: string): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from('domain_supabase_accounts').delete().eq('id', id);
  if (error) throw error;
}

export async function dbCreateHostingAccount(item: HostingAccount): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from('domain_hosting_accounts').insert({
    id: item.id,
    domain_id: item.domainId,
    provider: item.provider,
    custom_provider_name: item.customProviderName,
    account_email: item.accountEmail,
    username: item.username,
    password: item.password,
    password_type: item.passwordType,
    dashboard_url: item.dashboardUrl,
    website_name: item.websiteName,
    website_url: item.websiteUrl,
    hosting_plan: item.hostingPlan,
    deployment_project_name: item.deploymentProjectName,
    deployment_status: item.deploymentStatus,
    verification_status: item.verificationStatus,
    notes: item.notes,
  });
  if (error) throw error;
}

export async function dbUpdateHostingAccount(id: string, updates: Partial<HostingAccount>): Promise<void> {
  if (!isSupabaseConfigured) return;
  const dbPayload: Record<string, unknown> = {};
  if (updates.provider !== undefined) dbPayload.provider = updates.provider;
  if (updates.customProviderName !== undefined) dbPayload.custom_provider_name = updates.customProviderName;
  if (updates.accountEmail !== undefined) dbPayload.account_email = updates.accountEmail;
  if (updates.username !== undefined) dbPayload.username = updates.username;
  if (updates.password !== undefined) dbPayload.password = updates.password;
  if (updates.passwordType !== undefined) dbPayload.password_type = updates.passwordType;
  if (updates.dashboardUrl !== undefined) dbPayload.dashboard_url = updates.dashboardUrl;
  if (updates.websiteName !== undefined) dbPayload.website_name = updates.websiteName;
  if (updates.websiteUrl !== undefined) dbPayload.website_url = updates.websiteUrl;
  if (updates.hostingPlan !== undefined) dbPayload.hosting_plan = updates.hostingPlan;
  if (updates.deploymentProjectName !== undefined) dbPayload.deployment_project_name = updates.deploymentProjectName;
  if (updates.deploymentStatus !== undefined) dbPayload.deployment_status = updates.deploymentStatus;
  if (updates.verificationStatus !== undefined) dbPayload.verification_status = updates.verificationStatus;
  if (updates.notes !== undefined) dbPayload.notes = updates.notes;
  const { error } = await supabase.from('domain_hosting_accounts').update(dbPayload).eq('id', id);
  if (error) throw error;
}

export async function dbDeleteHostingAccount(id: string): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from('domain_hosting_accounts').delete().eq('id', id);
  if (error) throw error;
}

// ==============================================================================
// 4. CUSTOM SECTIONS API
// ==============================================================================
export async function dbFetchCustomSections(): Promise<CustomSection[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase.from('domain_custom_sections').select('*').order('created_at', { ascending: true });
  if (error) {
    console.warn('[DudeX Supabase] dbFetchCustomSections error:', error);
    return [];
  }
  return (data || []).map((r) => ({
    id: String(r.id),
    domainId: String(r.domain_id),
    title: String(r.title),
    serviceName: r.service_name ? String(r.service_name) : undefined,
    notes: r.notes ? String(r.notes) : undefined,
    documentAttachmentName: r.document_attachment_name ? String(r.document_attachment_name) : undefined,
    documentAttachmentUrl: r.document_attachment_url ? String(r.document_attachment_url) : undefined,
    fields: r.fields || [],
    createdAt: String(r.created_at || new Date().toISOString()),
  }));
}

export async function dbCreateCustomSection(item: CustomSection): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from('domain_custom_sections').insert({
    id: item.id,
    domain_id: item.domainId,
    title: item.title,
    service_name: item.serviceName,
    notes: item.notes,
    document_attachment_name: item.documentAttachmentName,
    document_attachment_url: item.documentAttachmentUrl,
    fields: item.fields || [],
  });
  if (error) throw error;
}

export async function dbUpdateCustomSection(id: string, updates: Partial<CustomSection>): Promise<void> {
  if (!isSupabaseConfigured) return;
  const dbPayload: Record<string, unknown> = {};
  if (updates.title !== undefined) dbPayload.title = updates.title;
  if (updates.serviceName !== undefined) dbPayload.service_name = updates.serviceName;
  if (updates.notes !== undefined) dbPayload.notes = updates.notes;
  if (updates.documentAttachmentName !== undefined) dbPayload.document_attachment_name = updates.documentAttachmentName;
  if (updates.documentAttachmentUrl !== undefined) dbPayload.document_attachment_url = updates.documentAttachmentUrl;
  if (updates.fields !== undefined) dbPayload.fields = updates.fields;
  const { error } = await supabase.from('domain_custom_sections').update(dbPayload).eq('id', id);
  if (error) throw error;
}

export async function dbDeleteCustomSection(id: string): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from('domain_custom_sections').delete().eq('id', id);
  if (error) throw error;
}

// ==============================================================================
// 5. SOCIAL MEDIA ACCOUNTS API
// ==============================================================================
export async function dbFetchSocialAccounts(): Promise<SocialMediaAccount[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase.from('social_media_accounts').select('*').order('created_at', { ascending: true });
  if (error) {
    console.warn('[DudeX Supabase] dbFetchSocialAccounts error:', error);
    return [];
  }
  return (data || []).map((r) => ({
    id: String(r.id),
    platform: r.platform as SocialMediaAccount['platform'],
    customPlatform: r.custom_platform,
    businessName: String(r.business_name),
    accountName: String(r.account_name),
    username: String(r.username),
    loginEmail: String(r.login_email),
    phoneNumber: r.phone_number,
    password: r.password,
    alternateCredentials: r.alternate_credentials || [],
    recoveryEmail: r.recovery_email,
    recoveryPhone: r.recovery_phone,
    twoFactorStatus: r.two_factor_status || 'Disabled',
    backupCodes: r.backup_codes,
    profileUrl: r.profile_url,
    accountOwner: r.account_owner,
    followersCount: Number(r.followers_count || 0),
    verificationStatus: r.verification_status || 'Needs Verification',
    notes: r.notes,
    createdAt: r.created_at,
  }));
}

export async function dbCreateSocialAccount(item: SocialMediaAccount): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from('social_media_accounts').insert({
    id: item.id,
    platform: item.platform,
    custom_platform: item.customPlatform,
    business_name: item.businessName,
    account_name: item.accountName,
    username: item.username,
    login_email: item.loginEmail,
    phone_number: item.phoneNumber,
    password: item.password,
    alternate_credentials: item.alternateCredentials || [],
    recovery_email: item.recoveryEmail,
    recovery_phone: item.recoveryPhone,
    two_factor_status: item.twoFactorStatus,
    backup_codes: item.backupCodes,
    profile_url: item.profileUrl,
    account_owner: item.accountOwner,
    followers_count: item.followersCount || 0,
    verification_status: item.verificationStatus,
    notes: item.notes,
  });
  if (error) throw error;
}

export async function dbUpdateSocialAccount(id: string, updates: Partial<SocialMediaAccount>): Promise<void> {
  if (!isSupabaseConfigured) return;
  const dbPayload: Record<string, unknown> = {};
  if (updates.platform !== undefined) dbPayload.platform = updates.platform;
  if (updates.customPlatform !== undefined) dbPayload.custom_platform = updates.customPlatform;
  if (updates.businessName !== undefined) dbPayload.business_name = updates.businessName;
  if (updates.accountName !== undefined) dbPayload.account_name = updates.accountName;
  if (updates.username !== undefined) dbPayload.username = updates.username;
  if (updates.loginEmail !== undefined) dbPayload.login_email = updates.loginEmail;
  if (updates.phoneNumber !== undefined) dbPayload.phone_number = updates.phoneNumber;
  if (updates.password !== undefined) dbPayload.password = updates.password;
  if (updates.alternateCredentials !== undefined) dbPayload.alternate_credentials = updates.alternateCredentials;
  if (updates.recoveryEmail !== undefined) dbPayload.recovery_email = updates.recoveryEmail;
  if (updates.recoveryPhone !== undefined) dbPayload.recovery_phone = updates.recoveryPhone;
  if (updates.twoFactorStatus !== undefined) dbPayload.two_factor_status = updates.twoFactorStatus;
  if (updates.backupCodes !== undefined) dbPayload.backup_codes = updates.backupCodes;
  if (updates.profileUrl !== undefined) dbPayload.profile_url = updates.profileUrl;
  if (updates.accountOwner !== undefined) dbPayload.account_owner = updates.accountOwner;
  if (updates.followersCount !== undefined) dbPayload.followers_count = updates.followersCount;
  if (updates.verificationStatus !== undefined) dbPayload.verification_status = updates.verificationStatus;
  if (updates.notes !== undefined) dbPayload.notes = updates.notes;
  const { error } = await supabase.from('social_media_accounts').update(dbPayload).eq('id', id);
  if (error) throw error;
}

export async function dbDeleteSocialAccount(id: string): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from('social_media_accounts').delete().eq('id', id);
  if (error) throw error;
}

// ==============================================================================
// 6. PRODUCT SUBSCRIPTIONS API
// ==============================================================================
export async function dbFetchProducts(): Promise<ProductSubscription[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('product_subscriptions')
    .select('*, subscription_payments(*)')
    .order('created_at', { ascending: false });
  if (error) {
    console.warn('[DudeX Supabase] dbFetchProducts error:', error);
    return [];
  }
  return (data || []).map((r) => {
    const payments: PaymentRecord[] = (r.subscription_payments || []).map((p: Record<string, unknown>) => ({
      id: String(p.id),
      subscriptionId: String(p.subscription_id),
      productName: String(p.product_name),
      amountDue: Number(p.amount_due),
      amountReceived: Number(p.amount_received),
      paymentDate: String(p.payment_date),
      paymentMethod: p.payment_method as PaymentRecord['paymentMethod'],
      transactionReference: p.transaction_reference ? String(p.transaction_reference) : undefined,
      notes: p.notes ? String(p.notes) : undefined,
      status: p.status as PaymentRecord['status'],
      recordedAt: String(p.recorded_at),
    }));

    const cust = typeof r.customer === 'object' && r.customer !== null ? (r.customer as Record<string, any>) : {};
    const rem = typeof r.reminder_config === 'object' && r.reminder_config !== null ? (r.reminder_config as Record<string, any>) : {};

    return {
      id: String(r.id),
      name: String(r.name),
      description: r.description,
      websiteUrl: r.website_url,
      associatedDomainId: r.associated_domain_id,
      associatedDomainName: r.associated_domain_name,
      hostingProvider: r.hosting_provider,
      status: r.status,
      subscriptionAmount: Number(r.subscription_amount),
      currency: r.currency || 'INR',
      subscriptionType: r.subscription_type || 'Recurring',
      subscriptionStartDate: String(r.subscription_start_date),
      firstSubscriptionDate: r.first_subscription_date,
      renewalDate: String(r.renewal_date),
      renewalTime: r.renewal_time || '09:00',
      renewalDay: Number(r.renewal_day),
      billingFrequency: r.billing_frequency || 'Monthly',
      customer: {
        name: String(cust.name || 'Client'),
        companyName: cust.companyName,
        contactPerson: cust.contactPerson,
        email: String(cust.email || ''),
        phone: cust.phone,
        whatsapp: cust.whatsapp,
      },
      reminderConfig: {
        enabled: Boolean(rem.enabled !== undefined ? rem.enabled : true),
        recipientEmail: String(rem.recipientEmail || cust.email || 'founderdx@gmail.com'),
        recipientEmails: rem.recipientEmails || ['founderdx@gmail.com'],
        reminderDate: rem.reminderDate,
        reminderTime: rem.reminderTime || '09:00',
        advanceDays: rem.advanceDays || [7, 3, 1, 0],
        notes: rem.notes,
      },
      paymentStatus: r.payment_status || 'Pending',
      paymentHistory: payments,
      createdAt: String(r.created_at),
    };
  });
}

export async function dbCreateProduct(item: ProductSubscription): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from('product_subscriptions').insert({
    id: item.id,
    name: item.name,
    description: item.description,
    website_url: item.websiteUrl,
    associated_domain_id: item.associatedDomainId,
    associated_domain_name: item.associatedDomainName,
    hosting_provider: item.hostingProvider,
    status: item.status,
    subscription_amount: item.subscriptionAmount,
    currency: item.currency,
    subscription_type: item.subscriptionType,
    subscription_start_date: item.subscriptionStartDate,
    first_subscription_date: item.firstSubscriptionDate,
    renewal_date: item.renewalDate,
    renewal_time: item.renewalTime || '09:00',
    renewal_day: item.renewalDay,
    billing_frequency: item.billingFrequency,
    customer: item.customer,
    reminder_config: item.reminderConfig,
    payment_status: item.paymentStatus,
  });
  if (error) throw error;
}

export async function dbUpdateProduct(id: string, updates: Partial<ProductSubscription>): Promise<void> {
  if (!isSupabaseConfigured) return;
  const dbPayload: Record<string, unknown> = {};
  if (updates.name !== undefined) dbPayload.name = updates.name;
  if (updates.description !== undefined) dbPayload.description = updates.description;
  if (updates.websiteUrl !== undefined) dbPayload.website_url = updates.websiteUrl;
  if (updates.status !== undefined) dbPayload.status = updates.status;
  if (updates.subscriptionAmount !== undefined) dbPayload.subscription_amount = updates.subscriptionAmount;
  if (updates.renewalDate !== undefined) dbPayload.renewal_date = updates.renewalDate;
  if (updates.renewalTime !== undefined) dbPayload.renewal_time = updates.renewalTime;
  if (updates.renewalDay !== undefined) dbPayload.renewal_day = updates.renewalDay;
  if (updates.billingFrequency !== undefined) dbPayload.billing_frequency = updates.billingFrequency;
  if (updates.customer !== undefined) dbPayload.customer = updates.customer;
  if (updates.reminderConfig !== undefined) dbPayload.reminder_config = updates.reminderConfig;
  if (updates.paymentStatus !== undefined) dbPayload.payment_status = updates.paymentStatus;
  const { error } = await supabase.from('product_subscriptions').update(dbPayload).eq('id', id);
  if (error) throw error;
}

export async function dbDeleteProduct(id: string): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from('product_subscriptions').delete().eq('id', id);
  if (error) throw error;
}

export async function dbRecordPayment(payment: PaymentRecord): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from('subscription_payments').insert({
    id: payment.id,
    subscription_id: payment.subscriptionId,
    product_name: payment.productName,
    amount_due: payment.amountDue,
    amount_received: payment.amountReceived,
    payment_date: payment.paymentDate,
    payment_method: payment.paymentMethod,
    transaction_reference: payment.transactionReference,
    notes: payment.notes,
    status: payment.status,
  });
  if (error) throw error;
}

// ==============================================================================
// 7. IN-APP NOTIFICATIONS API
// ==============================================================================
export async function dbFetchNotifications(): Promise<InAppNotification[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase.from('in_app_notifications').select('*').order('created_at', { ascending: false });
  if (error) {
    console.warn('[DudeX Supabase] dbFetchNotifications error:', error);
    return [];
  }
  return (data || []).map((r) => ({
    id: String(r.id),
    type: r.type as InAppNotification['type'],
    title: String(r.title),
    message: String(r.message),
    subscriptionId: r.subscription_id,
    productName: String(r.product_name),
    domainName: String(r.domain_name || ''),
    customerName: String(r.customer_name),
    customerEmail: String(r.customer_email),
    customerPhone: r.customer_phone,
    amount: Number(r.amount),
    currency: r.currency || 'INR',
    renewalDate: String(r.renewal_date),
    reminderTime: r.reminder_time,
    paymentStatus: r.payment_status || 'Pending',
    recipientEmail: String(r.recipient_email),
    recipientEmails: r.recipient_emails || [],
    read: Boolean(r.read),
    createdAt: String(r.created_at),
  }));
}

export async function dbCreateNotification(item: InAppNotification): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from('in_app_notifications').insert({
    id: item.id,
    type: item.type,
    title: item.title,
    message: item.message,
    subscription_id: item.subscriptionId,
    product_name: item.productName,
    domain_name: item.domainName,
    customer_name: item.customerName,
    customer_email: item.customerEmail,
    customer_phone: item.customerPhone,
    amount: item.amount,
    currency: item.currency,
    renewal_date: item.renewalDate,
    reminder_time: item.reminderTime,
    payment_status: item.paymentStatus,
    recipient_email: item.recipientEmail,
    recipient_emails: item.recipientEmails,
    read: item.read,
  });
  if (error) throw error;
}

export async function dbMarkNotificationRead(id: string): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from('in_app_notifications').update({ read: true }).eq('id', id);
  if (error) throw error;
}

export async function dbMarkAllNotificationsRead(): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from('in_app_notifications').update({ read: true }).eq('read', false);
  if (error) throw error;
}

export async function dbDeleteNotification(id: string): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from('in_app_notifications').delete().eq('id', id);
  if (error) throw error;
}

export async function dbClearAllNotifications(): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from('in_app_notifications').delete().neq('id', '');
  if (error) throw error;
}

// ==============================================================================
// 8. INITIAL DATA DATABASE SEEDER (SEEDS LIVE POSTGRES TABLES ON INITIAL CONNECT)
// ==============================================================================
export async function seedInitialDatabaseIfEmpty(): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  try {
    const { count, error } = await supabase.from('domains').select('*', { count: 'exact', head: true });
    if (error) {
      console.warn('[DudeX Seeder] Table domains not yet accessible in Supabase:', error);
      return false;
    }

    if (count !== null && count === 0) {
      console.log('[DudeX Seeder] Seeding initial corporate datasets into Supabase PostgreSQL...');

      // 1. Seed Domains
      for (const dom of INITIAL_DOMAINS) {
        await supabase.from('domains').upsert(mapDomainToDb(dom), { onConflict: 'id' });
      }

      // 2. Seed Email Accounts
      for (const em of INITIAL_EMAIL_ACCOUNTS) {
        await dbCreateEmail(em);
      }

      // 3. Seed GitHub Accounts
      for (const gh of INITIAL_GITHUB_ACCOUNTS) {
        await dbCreateGitHubAccount(gh);
      }

      // 4. Seed Supabase Accounts
      for (const sb of INITIAL_SUPABASE_ACCOUNTS) {
        await dbCreateSupabaseAccount(sb);
      }

      // 5. Seed Hosting Accounts
      for (const h of INITIAL_HOSTING_ACCOUNTS) {
        await dbCreateHostingAccount(h);
      }

      // 6. Seed Custom Sections
      for (const cs of INITIAL_CUSTOM_SECTIONS) {
        await dbCreateCustomSection(cs);
      }

      // 7. Seed Social Accounts
      for (const soc of INITIAL_SOCIAL_ACCOUNTS) {
        await dbCreateSocialAccount(soc);
      }

      // 8. Seed Product Subscriptions
      for (const prod of INITIAL_PRODUCT_SUBSCRIPTIONS) {
        await dbCreateProduct(prod);

        if (prod.paymentHistory && prod.paymentHistory.length > 0) {
          for (const p of prod.paymentHistory) {
            await dbRecordPayment(p);
          }
        }
      }

      console.log('[DudeX Seeder] Successfully seeded initial corporate database records into Supabase!');
      return true;
    }
  } catch (err) {
    console.error('[DudeX Seeder] Error during database seeding check:', err);
  }
  return false;
}

/**
 * Calls the secure server-side RPC 'reveal_credential' to decrypt sensitive attributes
 * on demand for authenticated administrators only.
 */
export async function dbRevealCredential(
  tableName: 'domains' | 'domain_emails' | 'domain_github_accounts' | 'domain_supabase_accounts' | 'domain_hosting_accounts' | 'social_media_accounts',
  recordId: string,
  fieldName: string
): Promise<string | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const { data, error } = await supabase.rpc('reveal_credential', {
      p_table_name: tableName,
      p_record_id: recordId,
      p_field_name: fieldName,
    });
    if (error) {
      console.warn(`[DudeX RPC] Failed to reveal credential for ${tableName}.${fieldName}:`, error);
      return null;
    }
    return data as string;
  } catch (err) {
    console.warn(`[DudeX RPC] Exception revealing credential for ${tableName}.${fieldName}:`, err);
    return null;
  }
}

// ==============================================================================
// 9. REMINDER DELIVERIES & SUPABASE AUTOMATED EMAIL DISPATCH
// ==============================================================================
export async function dbQueueReminderDelivery(item: {
  subscriptionId: string;
  occurrenceKey: string;
  recipientEmail: string;
  recipientEmails: string[];
  subject: string;
  htmlContent: string;
  plainText?: string;
  scheduledFor: string;
  status?: 'pending' | 'sent' | 'processing' | 'failed';
}): Promise<void> {
  if (!isSupabaseConfigured) return;
  try {
    const { error } = await supabase.from('reminder_deliveries').upsert(
      {
        subscription_id: item.subscriptionId,
        occurrence_key: item.occurrenceKey,
        recipient_email: item.recipientEmail,
        recipient_emails: item.recipientEmails,
        subject: item.subject,
        html_content: item.htmlContent,
        plain_text: item.plainText || item.subject,
        scheduled_for: item.scheduledFor,
        status: item.status || 'pending',
      },
      { onConflict: 'occurrence_key' }
    );
    if (error) {
      console.warn('[DudeX Supabase] dbQueueReminderDelivery error:', error);
    }
  } catch (err) {
    console.warn('[DudeX Supabase] dbQueueReminderDelivery exception:', err);
  }
}

export async function dbTriggerSupabaseReminderDispatch(subscriptionId: string): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  try {
    const { data, error } = await supabase.rpc('dispatch_subscription_reminder_now', {
      p_subscription_id: subscriptionId,
    });
    if (error) {
      console.warn('[DudeX Supabase] dispatch_subscription_reminder_now warning:', error);
      return false;
    }
    return !!data;
  } catch (err) {
    console.warn('[DudeX Supabase] dispatch_subscription_reminder_now exception:', err);
    return false;
  }
}

export async function dbGetEmailDispatchConfig(): Promise<any | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const { data, error } = await supabase
      .from('admin_profile')
      .select('email_dispatch_config')
      .eq('id', 'primary_admin')
      .maybeSingle();
    if (error) {
      console.warn('[DudeX Supabase] dbGetEmailDispatchConfig error:', error);
      return null;
    }
    return data?.email_dispatch_config || null;
  } catch (err) {
    console.warn('[DudeX Supabase] dbGetEmailDispatchConfig exception:', err);
    return null;
  }
}

export async function dbSaveEmailDispatchConfig(config: any): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  try {
    const { error } = await supabase
      .from('admin_profile')
      .upsert(
        {
          id: 'primary_admin',
          email_dispatch_config: config,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      );
    if (error) {
      console.warn('[DudeX Supabase] dbSaveEmailDispatchConfig error:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.warn('[DudeX Supabase] dbSaveEmailDispatchConfig exception:', err);
    return false;
  }
}

/**
 * Restores all company records into Supabase from an extracted PDF backup.
 * Uses ON CONFLICT DO UPDATE so it works safely even if partial tables exist.
 */
export async function dbRestoreFullCompanyData(data: {
  domains: DomainItem[];
  emailAccounts: BusinessEmailAccount[];
  githubAccounts: GitHubAccount[];
  supabaseAccounts: SupabaseAccount[];
  hostingAccounts: HostingAccount[];
  customSections: CustomSection[];
  socialAccounts: SocialMediaAccount[];
  products: ProductSubscription[];
}): Promise<{ success: boolean; count: number; error?: string }> {
  if (!isSupabaseConfigured) {
    return { success: false, count: 0, error: 'Supabase is not configured' };
  }

  let totalUpserted = 0;
  const errors: { table: string; message: string; code?: string }[] = [];

  try {
    // 1. Domains
    if (data.domains && data.domains.length > 0) {
      for (const dom of data.domains) {
        const { error } = await supabase.from('domains').upsert(mapDomainToDb(dom), { onConflict: 'id' });
        if (!error) {
          totalUpserted++;
        } else {
          console.error('[Restore] Domain upsert error:', error);
          errors.push({ table: 'domains', message: error.message, code: error.code });
        }
      }
    }

    // 2. Email Accounts
    if (data.emailAccounts && data.emailAccounts.length > 0) {
      for (const em of data.emailAccounts) {
        const { error } = await supabase.from('domain_emails').upsert(
          {
            id: em.id,
            domain_id: em.domainId || null,
            provider: em.provider,
            custom_provider_name: em.customProviderName,
            account_display_name: em.accountDisplayName,
            email: em.email,
            username: em.username,
            password: em.password,
            alternate_credentials: em.alternateCredentials || [],
            recovery_email: em.recoveryEmail,
            recovery_phone: em.recoveryPhone,
            login_url: em.loginUrl,
            two_factor_status: em.twoFactorStatus,
            verification_status: em.verificationStatus,
            notes: em.notes,
          },
          { onConflict: 'id' }
        );
        if (!error) {
          totalUpserted++;
        } else {
          console.error('[Restore] Email upsert error:', error);
          errors.push({ table: 'domain_emails', message: error.message, code: error.code });
        }
      }
    }

    // 3. GitHub Accounts
    if (data.githubAccounts && data.githubAccounts.length > 0) {
      for (const gh of data.githubAccounts) {
        const { error } = await supabase.from('domain_github_accounts').upsert(
          {
            id: gh.id,
            domain_id: gh.domainId,
            account_name: gh.accountName,
            username: gh.username,
            login_email: gh.loginEmail,
            password_or_secret: gh.passwordOrSecret,
            repo_name: gh.repoName,
            repo_url: gh.repoUrl,
            main_branch: gh.mainBranch || 'main',
            verification_status: gh.verificationStatus,
            notes: gh.notes,
          },
          { onConflict: 'id' }
        );
        if (!error) {
          totalUpserted++;
        } else {
          console.error('[Restore] GitHub upsert error:', error);
          errors.push({ table: 'domain_github_accounts', message: error.message, code: error.code });
        }
      }
    }

    // 4. Supabase Accounts
    if (data.supabaseAccounts && data.supabaseAccounts.length > 0) {
      for (const sb of data.supabaseAccounts) {
        const { error } = await supabase.from('domain_supabase_accounts').upsert(
          {
            id: sb.id,
            domain_id: sb.domainId,
            project_name: sb.projectName,
            login_email: sb.loginEmail,
            username: sb.username,
            password: sb.password,
            dashboard_url: sb.dashboardUrl,
            project_ref_id: sb.projectRefId,
            project_url: sb.projectUrl,
            publishable_key: sb.publishableKey,
            service_role_key: sb.serviceRoleKey,
            verification_status: sb.verificationStatus,
          },
          { onConflict: 'id' }
        );
        if (!error) {
          totalUpserted++;
        } else {
          console.error('[Restore] Supabase account upsert error:', error);
          errors.push({ table: 'domain_supabase_accounts', message: error.message, code: error.code });
        }
      }
    }

    // 5. Hosting Accounts
    if (data.hostingAccounts && data.hostingAccounts.length > 0) {
      for (const h of data.hostingAccounts) {
        const { error } = await supabase.from('domain_hosting_accounts').upsert(
          {
            id: h.id,
            domain_id: h.domainId,
            provider: h.provider,
            custom_provider_name: h.customProviderName,
            account_email: h.accountEmail,
            username: h.username,
            password: h.password,
            dashboard_url: h.dashboardUrl,
            website_name: h.websiteName,
            website_url: h.websiteUrl,
            deployment_status: h.deploymentStatus || 'Active',
            verification_status: h.verificationStatus,
            notes: h.notes,
          },
          { onConflict: 'id' }
        );
        if (!error) {
          totalUpserted++;
        } else {
          console.error('[Restore] Hosting upsert error:', error);
          errors.push({ table: 'domain_hosting_accounts', message: error.message, code: error.code });
        }
      }
    }

    // 6. Custom Sections
    if (data.customSections && data.customSections.length > 0) {
      for (const cs of data.customSections) {
        const { error } = await supabase.from('domain_custom_sections').upsert(
          {
            id: cs.id,
            domain_id: cs.domainId,
            title: cs.title,
            service_name: cs.serviceName,
            notes: cs.notes,
            document_attachment_name: cs.documentAttachmentName,
            document_attachment_url: cs.documentAttachmentUrl,
            fields: cs.fields,
          },
          { onConflict: 'id' }
        );
        if (!error) {
          totalUpserted++;
        } else {
          console.error('[Restore] Custom section upsert error:', error);
          errors.push({ table: 'domain_custom_sections', message: error.message, code: error.code });
        }
      }
    }

    // 7. Social Media
    if (data.socialAccounts && data.socialAccounts.length > 0) {
      for (const soc of data.socialAccounts) {
        const { error } = await supabase.from('social_media_accounts').upsert(
          {
            id: soc.id,
            platform: soc.platform,
            custom_platform: soc.customPlatform,
            business_name: soc.businessName,
            account_name: soc.accountName,
            username: soc.username,
            login_email: soc.loginEmail,
            phone_number: soc.phoneNumber,
            password: soc.password,
            alternate_credentials: soc.alternateCredentials || [],
            recovery_email: soc.recoveryEmail,
            recovery_phone: soc.recoveryPhone,
            two_factor_status: soc.twoFactorStatus,
            backup_codes: soc.backupCodes,
            profile_url: soc.profileUrl,
            account_owner: soc.accountOwner,
            followers_count: soc.followersCount,
            verification_status: soc.verificationStatus,
            notes: soc.notes,
          },
          { onConflict: 'id' }
        );
        if (!error) {
          totalUpserted++;
        } else {
          console.error('[Restore] Social account upsert error:', error);
          errors.push({ table: 'social_media_accounts', message: error.message, code: error.code });
        }
      }
    }

    // 8. Product Subscriptions
    if (data.products && data.products.length > 0) {
      for (const prod of data.products) {
        const { error } = await supabase.from('product_subscriptions').upsert(
          {
            id: prod.id,
            name: prod.name,
            description: prod.description,
            website_url: prod.websiteUrl,
            associated_domain_id: prod.associatedDomainId,
            associated_domain_name: prod.associatedDomainName,
            hosting_provider: prod.hostingProvider,
            status: prod.status || 'active',
            subscription_amount: prod.subscriptionAmount,
            currency: prod.currency || 'INR',
            subscription_type: prod.subscriptionType || 'Recurring',
            subscription_start_date: prod.subscriptionStartDate || new Date().toISOString().split('T')[0],
            renewal_date: prod.renewalDate,
            renewal_time: prod.renewalTime || '09:00',
            renewal_day: prod.renewalDay || 15,
            billing_frequency: prod.billingFrequency || 'Monthly',
            customer: prod.customer,
            reminder_config: prod.reminderConfig,
            payment_status: prod.paymentStatus || 'Pending',
          },
          { onConflict: 'id' }
        );
        if (!error) {
          totalUpserted++;
        } else {
          console.error('[Restore] Product subscription upsert error:', error);
          errors.push({ table: 'product_subscriptions', message: error.message, code: error.code });
        }
      }
    }

    if (errors.length > 0 && totalUpserted === 0) {
      const first = errors[0];
      return {
        success: false,
        count: 0,
        error: `Supabase database rejected insert (${first.code || 'RLS'}: ${first.message}). Please execute the restoration SQL script in Supabase SQL editor to enable table permissions.`,
      };
    }

    return { success: true, count: totalUpserted };
  } catch (err: any) {
    console.error('[DudeX Supabase] Restore exception:', err);
    return { success: false, count: totalUpserted, error: err.message || 'Restoration failed' };
  }
}
