import {
  DomainItem,
  BusinessEmailAccount,
  GitHubAccount,
  SupabaseAccount,
  HostingAccount,
  CustomSection,
  SocialMediaAccount,
  ProductSubscription,
  InAppNotification,
  SimulatedEmailRecord,
  ActivityLog,
} from '../types';

export interface CompanyHubState {
  domains: DomainItem[];
  emailAccounts: BusinessEmailAccount[];
  githubAccounts: GitHubAccount[];
  supabaseAccounts: SupabaseAccount[];
  hostingAccounts: HostingAccount[];
  customSections: CustomSection[];
  socialAccounts: SocialMediaAccount[];
  products: ProductSubscription[];
  notifications: InAppNotification[];
  simulatedEmails: SimulatedEmailRecord[];
  activityLogs: ActivityLog[];
  simulatedDate: string; // e.g. "2026-11-23"
  version: string;
}

const STORAGE_KEY = 'dudex_innovations_company_hub_v2';

const getTodayDateStr = (): string => {
  try {
    return new Date().toISOString().split('T')[0];
  } catch {
    return '2026-11-23';
  }
};

export function getEmptyHubState(): CompanyHubState {
  return {
    domains: [],
    emailAccounts: [],
    githubAccounts: [],
    supabaseAccounts: [],
    hostingAccounts: [],
    customSections: [],
    socialAccounts: [],
    products: [],
    notifications: [],
    simulatedEmails: [],
    activityLogs: [],
    simulatedDate: getTodayDateStr(),
    version: '2.0.0',
  };
}

export function getDefaultHubState(): CompanyHubState {
  return getEmptyHubState();
}

/**
 * Cleanly removes legacy local storage cache and initializes state.
 * Data is exclusively driven from Supabase PostgreSQL database.
 */
export function loadHubState(): CompanyHubState {
  try {
    // Purge legacy local storage cache completely
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem('dudex_hub_domains_cache');
  } catch (err) {
    // ignore
  }
  return getEmptyHubState();
}

const CREDENTIALS_KEY = 'dudex_auth_credentials';

export interface AdminCredentials {
  email: string;
  password: string;
  name: string;
  role: string;
}

export const DEFAULT_ADMIN_CREDENTIALS: AdminCredentials = {
  email: 'founderdx@gmail.com',
  password: 'Founder@0722',
  name: 'DudeX Founder',
  role: 'Super Admin',
};

export function getStoredCredentials(): AdminCredentials {
  try {
    const raw = localStorage.getItem(CREDENTIALS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.email && parsed.password) {
        return {
          ...DEFAULT_ADMIN_CREDENTIALS,
          ...parsed,
        };
      }
    }
  } catch (err) {
    // fallback
  }
  return DEFAULT_ADMIN_CREDENTIALS;
}

export function saveStoredCredentials(creds: AdminCredentials): void {
  try {
    localStorage.setItem(CREDENTIALS_KEY, JSON.stringify(creds));
  } catch (err) {
    console.error('Failed to save admin credentials:', err);
  }
}

/**
 * Local storage dumping of company records is completely disabled.
 * All mutations persist directly to Supabase PostgreSQL database tables.
 */
export function saveHubState(_state: CompanyHubState): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (err) {
    // ignore
  }
}

export function resetHubState(): CompanyHubState {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (err) {
    // ignore
  }
  return getEmptyHubState();
}
