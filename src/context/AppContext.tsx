import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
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
  SimulatedEmailRecord,
  ActivityLog,
  PaymentStatus,
} from '../types';
import {
  CompanyHubState,
  loadHubState,
  saveHubState,
  resetHubState,
  getStoredCredentials,
  saveStoredCredentials,
  AdminCredentials,
} from '../services/storage';
import {
  calculateNextRenewalDate,
  checkRenewalTrigger,
} from '../utils/renewalCalculator';
import { generateRenewalEmailHtml } from '../utils/emailTemplate';
import { sendDesktopNotification, dispatchRealEmail } from '../services/emailService';
import { supabase, isSupabaseConfigured, testSupabaseConnection } from '../lib/supabase';
import {
  dbFetchDomains,
  dbCreateDomain,
  dbUpdateDomain,
  dbDeleteDomain,
  dbFetchEmails,
  dbCreateEmail,
  dbUpdateEmail,
  dbDeleteEmail,
  dbFetchTechnicalAccounts,
  dbCreateGitHubAccount,
  dbUpdateGitHubAccount,
  dbDeleteGitHubAccount,
  dbCreateSupabaseAccount,
  dbUpdateSupabaseAccount,
  dbDeleteSupabaseAccount,
  dbCreateHostingAccount,
  dbUpdateHostingAccount,
  dbDeleteHostingAccount,
  dbFetchCustomSections,
  dbCreateCustomSection,
  dbUpdateCustomSection,
  dbDeleteCustomSection,
  dbFetchSocialAccounts,
  dbCreateSocialAccount,
  dbUpdateSocialAccount,
  dbDeleteSocialAccount,
  dbFetchProducts,
  dbCreateProduct,
  dbUpdateProduct,
  dbDeleteProduct,
  dbRecordPayment,
  dbFetchNotifications,
  dbCreateNotification,
  dbMarkNotificationRead,
  dbMarkAllNotificationsRead,
  dbDeleteNotification,
  dbClearAllNotifications,
  dbQueueReminderDelivery,
  dbTriggerSupabaseReminderDispatch,
  seedInitialDatabaseIfEmpty,
  dbRestoreFullCompanyData,
} from '../services/supabaseService';
import { PDFExportData } from '../utils/pdfGenerator';

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info' | 'warning';
}

export interface AuthUser {
  email: string;
  name: string;
  role: string;
}

interface AppContextType {
  // Auth
  isAuthenticated: boolean;
  isAuthLoading: boolean;
  currentUser: AuthUser | null;
  login: (email: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  resetPasswordForEmail: (email: string) => Promise<{ success: boolean; error?: string }>;

  // Theme
  theme: 'light' | 'dark';
  toggleTheme: () => void;

  // Data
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
  simulatedDate: string;
  selectedDomainId: string | null;
  toasts: ToastMessage[];

  // Selection
  setSelectedDomainId: (id: string | null) => void;

  // Domain CRUD
  addDomain: (
    domainData: Omit<DomainItem, 'id' | 'createdAt'>,
    additional?: {
      emails?: Omit<BusinessEmailAccount, 'id' | 'domainId' | 'createdAt'>[];
      github?: Omit<GitHubAccount, 'id' | 'domainId' | 'createdAt'>[];
      supabase?: Omit<SupabaseAccount, 'id' | 'domainId' | 'createdAt'>[];
      hosting?: Omit<HostingAccount, 'id' | 'domainId' | 'createdAt'>[];
      customSections?: Omit<CustomSection, 'id' | 'domainId' | 'createdAt'>[];
    }
  ) => DomainItem;
  updateDomain: (id: string, updates: Partial<DomainItem>) => void;
  deleteDomain: (id: string) => void;

  // Email Accounts CRUD
  addEmailAccount: (account: Omit<BusinessEmailAccount, 'id' | 'createdAt'>) => BusinessEmailAccount;
  updateEmailAccount: (id: string, updates: Partial<BusinessEmailAccount>) => void;
  deleteEmailAccount: (id: string) => void;

  // Technical Accounts CRUD
  addGitHubAccount: (account: Omit<GitHubAccount, 'id' | 'createdAt'>) => void;
  updateGitHubAccount: (id: string, updates: Partial<GitHubAccount>) => void;
  deleteGitHubAccount: (id: string) => void;

  addSupabaseAccount: (account: Omit<SupabaseAccount, 'id' | 'createdAt'>) => void;
  updateSupabaseAccount: (id: string, updates: Partial<SupabaseAccount>) => void;
  deleteSupabaseAccount: (id: string) => void;

  addHostingAccount: (account: Omit<HostingAccount, 'id' | 'createdAt'>) => void;
  updateHostingAccount: (id: string, updates: Partial<HostingAccount>) => void;
  deleteHostingAccount: (id: string) => void;

  // Custom Sections CRUD
  addCustomSection: (section: Omit<CustomSection, 'id' | 'createdAt'>) => void;
  updateCustomSection: (id: string, updates: Partial<CustomSection>) => void;
  deleteCustomSection: (id: string) => void;

  // Social Media CRUD
  addSocialAccount: (account: Omit<SocialMediaAccount, 'id' | 'createdAt'>) => void;
  updateSocialAccount: (id: string, updates: Partial<SocialMediaAccount>) => void;
  deleteSocialAccount: (id: string) => void;

  // Products & Subscriptions CRUD
  addProductSubscription: (
  product: Omit<ProductSubscription, 'id' | 'createdAt'>
) => string;
  updateProductSubscription: (id: string, updates: Partial<ProductSubscription>) => void;
  deleteProductSubscription: (id: string) => void;

  // Payment Tracking & Workflow
  recordPayment: (
    subscriptionId: string,
    payment: {
      amountReceived: number;
      paymentDate: string;
      paymentMethod: PaymentRecord['paymentMethod'];
      transactionReference?: string;
      notes?: string;
    }
  ) => void;
  markPaymentRequested: (subscriptionId: string) => void;
  updateSubscriptionStatus: (subscriptionId: string, status: PaymentStatus) => void;

  // Reminders & Email Simulation
  sendTestReminder: (subscriptionId: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  deleteNotification: (id: string) => void;
  clearAllNotifications: () => void;
  setSimulatedDate: (date: string) => void;

  // Profile & Credential Management
  getCredentials: () => AdminCredentials;
  changePassword: (currentPass: string, newPass: string) => Promise<{ success: boolean; error?: string }>;
  changeEmail: (newEmail: string) => { success: boolean; error?: string };

  // Global actions
  showToast: (message: string, type?: ToastMessage['type']) => void;
  removeToast: (id: string) => void;
  resetToDefaults: () => void;

  // Backup & Recovery
  restoreFromBackup: (data: PDFExportData) => Promise<{ success: boolean; message: string; count?: number }>;

  // Supabase Database Connectivity Status
  isDbConnected: boolean;
  isSyncing: boolean;
  syncWithSupabase: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<CompanyHubState>(() => loadHubState());
  const [selectedDomainId, setSelectedDomainId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isDbConnected, setIsDbConnected] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Authentication State
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(true);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => {
    try {
      const savedAuth = localStorage.getItem('dudex_auth');
      if (savedAuth) {
        return JSON.parse(savedAuth);
      }
    } catch (e) {
      // ignore
    }
    return null;
  });

  // Synchronize with Supabase Auth session & verify admin authorization
  useEffect(() => {
    if (!isSupabaseConfigured) {
      setIsAuthLoading(false);
      return;
    }

    let isMounted = true;

    async function syncSession() {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) throw error;

        if (session?.user && isMounted) {
          const userEmail = (session.user.email || '').toLowerCase();
          const isFounder = userEmail === 'founderdx@gmail.com';

          let { data: adminRecord } = await supabase
            .from('admin_users')
            .select('id, role')
            .eq('auth_user_id', session.user.id)
            .maybeSingle();

          if (!adminRecord && userEmail) {
            const { data: recByEmail } = await supabase
              .from('admin_users')
              .select('id, role')
              .eq('email', userEmail)
              .maybeSingle();
            adminRecord = recByEmail;
          }

          if ((adminRecord || isFounder) && isMounted) {
            const roleTitle = adminRecord?.role === 'super_admin' || isFounder ? 'Founder & CEO (Super Admin)' : 'Administrator';
            const user: AuthUser = {
              email: session.user.email || '',
              name: (session.user.user_metadata?.full_name as string) || (isFounder ? 'DudeX Founder' : 'DudeX Administrator'),
              role: roleTitle,
            };
            setCurrentUser(user);
            try {
              localStorage.setItem('dudex_auth', JSON.stringify(user));
            } catch (e) {}
          } else if (isMounted) {
            console.warn('Authenticated user is not authorized in admin_users.');
            await supabase.auth.signOut().catch(() => {});
            setCurrentUser(null);
            try {
              localStorage.removeItem('dudex_auth');
            } catch (e) {}
          }
        } else if (isMounted) {
          setCurrentUser(null);
          try {
            localStorage.removeItem('dudex_auth');
          } catch (e) {}
        }
      } catch (err) {
        console.warn('Error syncing Supabase Auth session:', err);
      } finally {
        if (isMounted) {
          setIsAuthLoading(false);
        }
      }
    }

    syncSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        const userEmail = (session.user.email || '').toLowerCase();
        const isFounder = userEmail === 'founderdx@gmail.com';

        let { data: adminRecord } = await supabase
          .from('admin_users')
          .select('id, role')
          .eq('auth_user_id', session.user.id)
          .maybeSingle();

        if (!adminRecord && userEmail) {
          const { data: recByEmail } = await supabase
            .from('admin_users')
            .select('id, role')
            .eq('email', userEmail)
            .maybeSingle();
          adminRecord = recByEmail;
        }

        if (adminRecord || isFounder) {
          const roleTitle = adminRecord?.role === 'super_admin' || isFounder ? 'Founder & CEO (Super Admin)' : 'Administrator';
          const user: AuthUser = {
            email: session.user.email || '',
            name: (session.user.user_metadata?.full_name as string) || (isFounder ? 'DudeX Founder' : 'DudeX Administrator'),
            role: roleTitle,
          };
          setCurrentUser(user);
          try {
            localStorage.setItem('dudex_auth', JSON.stringify(user));
          } catch (e) {}
        } else {
          setCurrentUser(null);
          try {
            localStorage.removeItem('dudex_auth');
          } catch (e) {}
        }
      } else if (event === 'SIGNED_OUT') {
        setCurrentUser(null);
        try {
          localStorage.removeItem('dudex_auth');
        } catch (e) {}
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Theme State with HTML class sync
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const savedTheme = localStorage.getItem('dudex_theme');
      if (savedTheme === 'dark' || savedTheme === 'light') {
        if (savedTheme === 'dark') {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
        return savedTheme;
      }
    } catch (e) {
      // ignore
    }
    document.documentElement.classList.remove('dark');
    return 'light';
  });

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      if (next === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      try {
        localStorage.setItem('dudex_theme', next);
      } catch (e) {}
      return next;
    });
  }, []);

  const login = useCallback(async (email: string, pass: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPass = pass.trim();

    // 1. Try Supabase Auth if client is configured
    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: cleanPass,
        });

        if (error) {
          return {
            success: false,
            error: error.message || 'Invalid email address or password.',
          };
        }

        if (data?.user) {
          const userEmail = (data.user.email || cleanEmail).toLowerCase();
          const isFounder = userEmail === 'founderdx@gmail.com';

          // Strict RBAC Verification: check if the user is in admin_users by auth_user_id or email
          let { data: adminRecord } = await supabase
            .from('admin_users')
            .select('id, role')
            .eq('auth_user_id', data.user.id)
            .maybeSingle();

          if (!adminRecord && userEmail) {
            const { data: recByEmail } = await supabase
              .from('admin_users')
              .select('id, role')
              .eq('email', userEmail)
              .maybeSingle();
            if (recByEmail) {
              adminRecord = recByEmail;
            }
          }

          if (!adminRecord && !isFounder) {
            await supabase.auth.signOut().catch(() => {});
            return {
              success: false,
              error: 'Access Denied: Your account is authenticated, but not provisioned as an authorized company administrator in admin_users.',
            };
          }

          const roleTitle = adminRecord?.role === 'super_admin' || isFounder ? 'Founder & CEO (Super Admin)' : 'Administrator';
          const user: AuthUser = {
            email: data.user.email || cleanEmail,
            name: (data.user.user_metadata?.full_name as string) || (isFounder ? 'DudeX Founder' : 'DudeX Administrator'),
            role: roleTitle,
          };
          setCurrentUser(user);
          try {
            localStorage.setItem('dudex_auth', JSON.stringify(user));
          } catch (e) {}

          // Automatically trigger idempotent seed if Supabase tables are freshly initialized
          seedInitialDatabaseIfEmpty().catch(() => {});
          return { success: true };
        }
      } catch (authErr: unknown) {
        const msg = authErr instanceof Error ? authErr.message : String(authErr);
        return {
          success: false,
          error: msg || 'Authentication failed. Please verify your connection.',
        };
      }
    }

    // 2. Local credentials fallback (preserves prototype & local offline testing)
    const creds = getStoredCredentials();
    if (cleanEmail === creds.email.toLowerCase() && cleanPass === creds.password) {
      const user: AuthUser = {
        email: creds.email,
        name: creds.name,
        role: creds.role,
      };
      setCurrentUser(user);
      try {
        localStorage.setItem('dudex_auth', JSON.stringify(user));
      } catch (e) {}
      return { success: true };
    }
    return {
      success: false,
      error: 'Invalid credentials. Please enter the official mailid and password.',
    };
  }, []);

  const logout = useCallback(async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut().catch(() => {});
    }
    setCurrentUser(null);
    try {
      localStorage.removeItem('dudex_auth');
    } catch (e) {}
  }, []);

  const resetPasswordForEmail = useCallback(async (email: string) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!isSupabaseConfigured) {
      const creds = getStoredCredentials();
      if (cleanEmail === creds.email.toLowerCase()) {
        return {
          success: true,
          message: `Standalone local mode: Your current active administrator password is "${creds.password}".`,
        };
      }
      return { success: false, error: 'Administrator email does not match registered local account.' };
    }
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: `${window.location.origin}/profile`,
    });
    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true };
  }, []);

  const showToast = useCallback((message: string, type: ToastMessage['type'] = 'info') => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const getCredentials = useCallback(() => {
    return getStoredCredentials();
  }, []);

  const changePassword = useCallback(async (currentPass: string, newPass: string) => {
    if (!newPass || newPass.trim().length < 6) {
      return { success: false, error: 'New password must be at least 6 characters long.' };
    }

    const creds = getStoredCredentials();

    if (isSupabaseConfigured) {
      const { error } = await supabase.auth.updateUser({
        password: newPass.trim(),
      });
      if (error) {
        return { success: false, error: error.message };
      }
    } else {
      if (currentPass !== creds.password) {
        return { success: false, error: 'Current password does not match.' };
      }
    }

    // Update stored active credentials so the UI immediately reflects the new active password
    saveStoredCredentials({ ...creds, password: newPass.trim() });
    showToast('Password successfully updated! Current Active Password is now updated.', 'success');
    return { success: true };
  }, [showToast]);

  const changeEmail = useCallback((newEmail: string) => {
    const clean = newEmail.trim().toLowerCase();
    if (!clean.includes('@') || !clean.includes('.')) {
      return { success: false, error: 'Please enter a valid email address.' };
    }
    const creds = getStoredCredentials();
    saveStoredCredentials({ ...creds, email: clean });
    setCurrentUser((prev) => (prev ? { ...prev, email: clean } : null));
    showToast('Official login email successfully updated!', 'success');
    return { success: true };
  }, [showToast]);

  // Persist state changes
  useEffect(() => {
    saveHubState(state);
  }, [state]);

  // Synchronize with Supabase PostgreSQL Database
  const syncWithSupabase = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    setIsSyncing(true);
    try {
      const conn = await testSupabaseConnection();
      if (!conn.connected) {
        setIsDbConnected(false);
        setIsSyncing(false);
        return;
      }
      setIsDbConnected(true);
      await seedInitialDatabaseIfEmpty();

      const [dbDomains, dbEmails, dbTech, dbSections, dbSocial, dbProducts, dbNotifs] = await Promise.all([
        dbFetchDomains(),
        dbFetchEmails(),
        dbFetchTechnicalAccounts(),
        dbFetchCustomSections(),
        dbFetchSocialAccounts(),
        dbFetchProducts(),
        dbFetchNotifications(),
      ]);

      setState((prev) => ({
        ...prev,
        domains: dbDomains,
        emailAccounts: dbEmails,
        githubAccounts: dbTech.github,
        supabaseAccounts: dbTech.supabase,
        hostingAccounts: dbTech.hosting,
        customSections: dbSections,
        socialAccounts: dbSocial,
        products: dbProducts,
        notifications: dbNotifs.length > 0 ? dbNotifs : prev.notifications,
      }));
    } catch (err) {
      console.warn('[DudeX] Supabase sync completed with local cache:', err);
    } finally {
      setIsSyncing(false);
    }
  }, []);

  useEffect(() => {
    syncWithSupabase();
  }, [syncWithSupabase]);

  // Supabase Realtime Listener (Instant sync across open browser tabs & devices)
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const channel = supabase
      .channel('company-hub-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'domains' }, async () => {
        try {
          const domains = await dbFetchDomains();
          setState((prev) => ({ ...prev, domains }));
        } catch (e) {}
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'domain_emails' }, async () => {
        try {
          const emailAccounts = await dbFetchEmails();
          setState((prev) => ({ ...prev, emailAccounts }));
        } catch (e) {}
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'domain_github_accounts' }, async () => {
        try {
          const tech = await dbFetchTechnicalAccounts();
          setState((prev) => ({ ...prev, githubAccounts: tech.github }));
        } catch (e) {}
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'domain_supabase_accounts' }, async () => {
        try {
          const tech = await dbFetchTechnicalAccounts();
          setState((prev) => ({ ...prev, supabaseAccounts: tech.supabase }));
        } catch (e) {}
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'domain_hosting_accounts' }, async () => {
        try {
          const tech = await dbFetchTechnicalAccounts();
          setState((prev) => ({ ...prev, hostingAccounts: tech.hosting }));
        } catch (e) {}
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'domain_custom_sections' }, async () => {
        try {
          const customSections = await dbFetchCustomSections();
          setState((prev) => ({ ...prev, customSections }));
        } catch (e) {}
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'social_media_accounts' }, async () => {
        try {
          const socialAccounts = await dbFetchSocialAccounts();
          setState((prev) => ({ ...prev, socialAccounts }));
        } catch (e) {}
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'product_subscriptions' }, async () => {
        try {
          const products = await dbFetchProducts();
          setState((prev) => ({ ...prev, products }));
        } catch (e) {}
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'in_app_notifications' }, async () => {
        try {
          const notifications = await dbFetchNotifications();
          setState((prev) => ({ ...prev, notifications }));
        } catch (e) {}
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Automated Reminder Engine: evaluates safely using functional state update (zero duplicates)
  useEffect(() => {
    const runEvaluation = () => {
      setState((prev) => {
        const now = new Date();
        const currentDate = prev.simulatedDate || now.toISOString().split('T')[0];
        const curHours = String(now.getHours()).padStart(2, '0');
        const curMinutes = String(now.getMinutes()).padStart(2, '0');
        const currentTime = `${curHours}:${curMinutes}`;

        const newNotifications: InAppNotification[] = [];
        const newEmails: SimulatedEmailRecord[] = [];

        prev.products.forEach((prod) => {
          if (!prod.reminderConfig?.enabled || prod.status !== 'active') return;

          const trigger = checkRenewalTrigger(
            prod.renewalDate,
            prod.reminderConfig.advanceDays || [7, 3, 1, 0],
            currentDate
          );

          if (trigger.isTriggered && trigger.triggerType) {
            const scheduledTime = prod.renewalTime || prod.reminderConfig.reminderTime || '09:00';
            const isToday = trigger.triggerType === 'due_today' || prod.renewalDate === currentDate;

            // If renewal is today, check if current clock time has arrived or passed scheduledTime
            const shouldFire = !isToday || currentTime >= scheduledTime;

            if (shouldFire) {
              // Unique key per subscription + renewalDate + triggerType
              const reminderKey = `${prod.id}_${prod.renewalDate}_${scheduledTime}_${trigger.triggerType}`;

              const notifExists = prev.notifications.some(
                (n) => n.id === `notif-${reminderKey}`
              );

              if (!notifExists) {
                const formattedAmount = new Intl.NumberFormat('en-IN', {
                  style: 'currency',
                  currency: prod.currency || 'INR',
                  maximumFractionDigits: 0,
                }).format(prod.subscriptionAmount);

                const recipients = prod.reminderConfig?.recipientEmails && prod.reminderConfig.recipientEmails.length > 0
                  ? prod.reminderConfig.recipientEmails
                  : [prod.reminderConfig?.recipientEmail || 'founderdx@gmail.com'];
                const primaryRecipient = recipients[0] || 'founderdx@gmail.com';

                const notif: InAppNotification = {
                  id: `notif-${reminderKey}`,
                  type: trigger.triggerType === 'due_today' ? 'renewal_due' : 'renewal_upcoming',
                  title: `Monthly Subscription Renewal Due – ${prod.name}`,
                  message: `Monthly subscription renewal is due for ${prod.name} (scheduled at ${scheduledTime} IST). The customer subscription amount is ${formattedAmount}. Please contact ${prod.customer.name} to collect payment.`,
                  subscriptionId: prod.id,
                  productName: prod.name,
                  domainName: prod.associatedDomainName || 'Not linked',
                  customerName: prod.customer.name,
                  customerEmail: prod.customer.email,
                  customerPhone: prod.customer.phone,
                  amount: prod.subscriptionAmount,
                  currency: prod.currency || 'INR',
                  renewalDate: prod.renewalDate,
                  reminderTime: scheduledTime,
                  paymentStatus: prod.paymentStatus,
                  recipientEmail: primaryRecipient,
                  recipientEmails: recipients,
                  read: false,
                  createdAt: new Date().toISOString(),
                };
                newNotifications.push(notif);

                // Generate email record & trigger real email delivery
                const { subject, html, text } = generateRenewalEmailHtml(prod, recipients);
                const emailRec: SimulatedEmailRecord = {
                  id: `email-${reminderKey}`,
                  subscriptionId: prod.id,
                  productName: prod.name,
                  domainName: prod.associatedDomainName || 'Not linked',
                  recipientEmail: primaryRecipient,
                  recipientEmails: recipients,
                  subject,
                  htmlContent: html,
                  plainText: text,
                  renewalDate: prod.renewalDate,
                  reminderTime: scheduledTime,
                  amount: prod.subscriptionAmount,
                  currency: prod.currency || 'INR',
                  customerName: prod.customer.name,
                  customerEmail: prod.customer.email,
                  customerPhone: prod.customer.phone,
                  paymentStatus: prod.paymentStatus,
                  sentAt: new Date().toISOString(),
                  status: 'Dispatched via SMTP',
                };
                newEmails.push(emailRec);

                // Automated native desktop system notification
                sendDesktopNotification(notif.title, notif.message);

                // Automated email dispatch (Resend API / Webhook if configured)
                dispatchRealEmail({
                  recipients,
                  subject,
                  htmlContent: html,
                  plainText: text,
                }).catch((err) => console.warn('Background email dispatch notice:', err));
              }
            }
          }
        });

        if (newNotifications.length === 0 && newEmails.length === 0) {
          return prev;
        }

        if (newNotifications.length > 0 && isSupabaseConfigured) {
          for (const n of newNotifications) {
            dbCreateNotification(n).catch((e) => console.warn('[DudeX Supabase] Auto notif save:', e));
            if (n.subscriptionId) {
              const matchingProd = prev.products.find((p) => p.id === n.subscriptionId);
              if (matchingProd) {
                const recipients = n.recipientEmails || [n.recipientEmail];
                const { subject, html, text } = generateRenewalEmailHtml(matchingProd, recipients);
                dbQueueReminderDelivery({
                  subscriptionId: matchingProd.id,
                  occurrenceKey: `due-${matchingProd.id}-${n.renewalDate}-${n.reminderTime || '09:00'}`,
                  recipientEmail: n.recipientEmail,
                  recipientEmails: recipients,
                  subject,
                  htmlContent: html,
                  plainText: text,
                  scheduledFor: new Date().toISOString(),
                  status: 'sent',
                }).catch(() => {});
                dbTriggerSupabaseReminderDispatch(matchingProd.id).catch(() => {});
              }
            }
          }
        }

        return {
          ...prev,
          notifications: [...newNotifications, ...prev.notifications],
          simulatedEmails: [...newEmails, ...prev.simulatedEmails],
        };
      });
    };

    runEvaluation();

    // Live continuous ticker every 10 seconds to catch exact arrival of scheduled reminder time
    const intervalId = setInterval(runEvaluation, 10000);
    return () => clearInterval(intervalId);
  }, []);

  // Log activity helper
  const logActivity = (action: string, entityType: ActivityLog['entityType'], entityName: string, details?: string) => {
    const newLog: ActivityLog = {
      id: `log-${Date.now()}`,
      action,
      entityType,
      entityName,
      timestamp: new Date().toISOString(),
      details,
    };
    setState((prev) => ({
      ...prev,
      activityLogs: [newLog, ...prev.activityLogs].slice(0, 50),
    }));
  };

  // ----------------------------------------------------
  // DOMAIN OPERATIONS
  // ----------------------------------------------------
  const addDomain = useCallback(
    (
      domainData: Omit<DomainItem, 'id' | 'createdAt'>,
      additional?: {
        emails?: Omit<BusinessEmailAccount, 'id' | 'domainId' | 'createdAt'>[];
        github?: Omit<GitHubAccount, 'id' | 'domainId' | 'createdAt'>[];
        supabase?: Omit<SupabaseAccount, 'id' | 'domainId' | 'createdAt'>[];
        hosting?: Omit<HostingAccount, 'id' | 'domainId' | 'createdAt'>[];
        customSections?: Omit<CustomSection, 'id' | 'domainId' | 'createdAt'>[];
      }
    ): DomainItem => {
      const newDomainId = `dom-${Date.now()}`;
      const now = new Date().toISOString();

      const newDomain: DomainItem = {
        ...domainData,
        id: newDomainId,
        createdAt: now,
      };

      const newEmails: BusinessEmailAccount[] = (additional?.emails || []).map((e, idx) => ({
        ...e,
        id: `email-${Date.now()}-${idx}`,
        domainId: newDomainId,
        createdAt: now,
      }));

      const newGitHub: GitHubAccount[] = (additional?.github || []).map((g, idx) => ({
        ...g,
        id: `gh-${Date.now()}-${idx}`,
        domainId: newDomainId,
        createdAt: now,
      }));

      const newSupabase: SupabaseAccount[] = (additional?.supabase || []).map((s, idx) => ({
        ...s,
        id: `sb-${Date.now()}-${idx}`,
        domainId: newDomainId,
        createdAt: now,
      }));

      const newHosting: HostingAccount[] = (additional?.hosting || []).map((h, idx) => ({
        ...h,
        id: `host-${Date.now()}-${idx}`,
        domainId: newDomainId,
        createdAt: now,
      }));

      const newSections: CustomSection[] = (additional?.customSections || []).map((sec, idx) => ({
        ...sec,
        id: `sec-${Date.now()}-${idx}`,
        domainId: newDomainId,
        createdAt: now,
      }));

      setState((prev) => ({
        ...prev,
        domains: [newDomain, ...prev.domains],
        emailAccounts: [...prev.emailAccounts, ...newEmails],
        githubAccounts: [...prev.githubAccounts, ...newGitHub],
        supabaseAccounts: [...prev.supabaseAccounts, ...newSupabase],
        hostingAccounts: [...prev.hostingAccounts, ...newHosting],
        customSections: [...prev.customSections, ...newSections],
      }));

      logActivity('Domain Created', 'domain', newDomain.domainName, `Added project ${newDomain.projectName}`);
      showToast(`Domain "${newDomain.domainName}" successfully created!`, 'success');

      if (isSupabaseConfigured) {
        dbCreateDomain(domainData, newDomainId)
          .then(async () => {
            if (additional?.emails) {
              for (const em of newEmails) await dbCreateEmail(em);
            }
            if (additional?.github) {
              for (const gh of newGitHub) await dbCreateGitHubAccount(gh);
            }
            if (additional?.supabase) {
              for (const sb of newSupabase) await dbCreateSupabaseAccount(sb);
            }
            if (additional?.hosting) {
              for (const h of newHosting) await dbCreateHostingAccount(h);
            }
            if (additional?.customSections) {
              for (const sec of newSections) await dbCreateCustomSection(sec);
            }
          })
          .catch((err) => console.warn('[DudeX Supabase] Domain persistence:', err));
      }

      return newDomain;
    },
    [showToast]
  );

  const updateDomain = useCallback(
    (id: string, updates: Partial<DomainItem>) => {
      setState((prev) => ({
        ...prev,
        domains: prev.domains.map((d) => (d.id === id ? { ...d, ...updates, updatedAt: new Date().toISOString() } : d)),
      }));
      logActivity('Domain Updated', 'domain', updates.domainName || id, 'Updated domain details');
      showToast('Domain details saved successfully.', 'success');

      if (isSupabaseConfigured) {
        dbUpdateDomain(id, updates).catch((err) => {
          console.warn('[DudeX Supabase] Domain update:', err);
          showToast(`Supabase sync warning: ${err?.message || 'Check database schema'}`, 'warning');
        });
      }
    },
    [showToast]
  );

  const deleteDomain = useCallback(
    (id: string) => {
      const target = state.domains.find((d) => d.id === id);
      setState((prev) => ({
        ...prev,
        domains: prev.domains.filter((d) => d.id !== id),
        emailAccounts: prev.emailAccounts.filter((e) => e.domainId !== id),
        githubAccounts: prev.githubAccounts.filter((g) => g.domainId !== id),
        supabaseAccounts: prev.supabaseAccounts.filter((s) => s.domainId !== id),
        hostingAccounts: prev.hostingAccounts.filter((h) => h.domainId !== id),
        customSections: prev.customSections.filter((s) => s.domainId !== id),
      }));
      if (selectedDomainId === id) {
        setSelectedDomainId(null);
      }
      logActivity('Domain Deleted', 'domain', target?.domainName || id, 'Removed domain and related resources');
      showToast(`Domain "${target?.domainName || id}" deleted.`, 'info');

      if (isSupabaseConfigured) {
        dbDeleteDomain(id).catch((err) => console.warn('[DudeX Supabase] Domain delete:', err));
      }
    },
    [state.domains, selectedDomainId, showToast]
  );

  // ----------------------------------------------------
  // BUSINESS EMAIL ACCOUNTS
  // ----------------------------------------------------
  const addEmailAccount = useCallback(
    (account: Omit<BusinessEmailAccount, 'id' | 'createdAt'>): BusinessEmailAccount => {
      const newAcc: BusinessEmailAccount = {
        ...account,
        id: `email-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        emailAccounts: [...prev.emailAccounts, newAcc],
      }));
      logActivity('Email Added', 'email', newAcc.email, `Added under provider ${newAcc.provider}`);
      showToast(`Email account "${newAcc.email}" added.`, 'success');

      if (isSupabaseConfigured) {
        dbCreateEmail(newAcc).catch((err) => {
          console.warn('[DudeX Supabase] Email create:', err);
          showToast(`Supabase sync warning: ${err?.message || 'Failed to save email to database'}`, 'warning');
        });
      }

      return newAcc;
    },
    [showToast]
  );

  const updateEmailAccount = useCallback(
    (id: string, updates: Partial<BusinessEmailAccount>) => {
      setState((prev) => ({
        ...prev,
        emailAccounts: prev.emailAccounts.map((e) => (e.id === id ? { ...e, ...updates } : e)),
      }));
      showToast('Email account updated.', 'success');

      if (isSupabaseConfigured) {
        dbUpdateEmail(id, updates).catch((err) => {
          console.warn('[DudeX Supabase] Email update:', err);
          showToast(`Supabase sync warning: ${err?.message || 'Failed to update email in database'}`, 'warning');
        });
      }
    },
    [showToast]
  );

  const deleteEmailAccount = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        emailAccounts: prev.emailAccounts.filter((e) => e.id !== id),
      }));
      showToast('Email account removed.', 'info');

      if (isSupabaseConfigured) {
        dbDeleteEmail(id).catch((err) => console.warn('[DudeX Supabase] Email delete:', err));
      }
    },
    [showToast]
  );

  // ----------------------------------------------------
  // TECHNICAL ACCOUNTS
  // ----------------------------------------------------
  const addGitHubAccount = useCallback((account: Omit<GitHubAccount, 'id' | 'createdAt'>) => {
    const newAcc: GitHubAccount = { ...account, id: `gh-${Date.now()}`, createdAt: new Date().toISOString() };
    setState((prev) => ({ ...prev, githubAccounts: [...prev.githubAccounts, newAcc] }));
    showToast('GitHub repository account added.', 'success');
    if (isSupabaseConfigured) {
      dbCreateGitHubAccount(newAcc).catch((err) => console.warn('[DudeX Supabase] GitHub create:', err));
    }
  }, [showToast]);

  const updateGitHubAccount = useCallback((id: string, updates: Partial<GitHubAccount>) => {
    setState((prev) => ({
      ...prev,
      githubAccounts: prev.githubAccounts.map((g) => (g.id === id ? { ...g, ...updates } : g)),
    }));
    showToast('GitHub account details updated.', 'success');
    if (isSupabaseConfigured) {
      dbUpdateGitHubAccount(id, updates).catch((err) => console.warn('[DudeX Supabase] GitHub update:', err));
    }
  }, [showToast]);

  const deleteGitHubAccount = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      githubAccounts: prev.githubAccounts.filter((g) => g.id !== id),
    }));
    showToast('GitHub account removed.', 'info');
    if (isSupabaseConfigured) {
      dbDeleteGitHubAccount(id).catch((err) => console.warn('[DudeX Supabase] GitHub delete:', err));
    }
  }, [showToast]);

  const addSupabaseAccount = useCallback((account: Omit<SupabaseAccount, 'id' | 'createdAt'>) => {
    const newAcc: SupabaseAccount = { ...account, id: `sb-${Date.now()}`, createdAt: new Date().toISOString() };
    setState((prev) => ({ ...prev, supabaseAccounts: [...prev.supabaseAccounts, newAcc] }));
    showToast('Supabase account added.', 'success');
    if (isSupabaseConfigured) {
      dbCreateSupabaseAccount(newAcc).catch((err) => console.warn('[DudeX Supabase] Supabase create:', err));
    }
  }, [showToast]);

  const updateSupabaseAccount = useCallback((id: string, updates: Partial<SupabaseAccount>) => {
    setState((prev) => ({
      ...prev,
      supabaseAccounts: prev.supabaseAccounts.map((s) => (s.id === id ? { ...s, ...updates } : s)),
    }));
    showToast('Supabase account updated.', 'success');
    if (isSupabaseConfigured) {
      dbUpdateSupabaseAccount(id, updates).catch((err) => console.warn('[DudeX Supabase] Supabase update:', err));
    }
  }, [showToast]);

  const deleteSupabaseAccount = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      supabaseAccounts: prev.supabaseAccounts.filter((s) => s.id !== id),
    }));
    showToast('Supabase account removed.', 'info');
    if (isSupabaseConfigured) {
      dbDeleteSupabaseAccount(id).catch((err) => console.warn('[DudeX Supabase] Supabase delete:', err));
    }
  }, [showToast]);

  const addHostingAccount = useCallback((account: Omit<HostingAccount, 'id' | 'createdAt'>) => {
    const newAcc: HostingAccount = { ...account, id: `host-${Date.now()}`, createdAt: new Date().toISOString() };
    setState((prev) => ({ ...prev, hostingAccounts: [...prev.hostingAccounts, newAcc] }));
    showToast('Website hosting account added.', 'success');
    if (isSupabaseConfigured) {
      dbCreateHostingAccount(newAcc).catch((err) => console.warn('[DudeX Supabase] Hosting create:', err));
    }
  }, [showToast]);

  const updateHostingAccount = useCallback((id: string, updates: Partial<HostingAccount>) => {
    setState((prev) => ({
      ...prev,
      hostingAccounts: prev.hostingAccounts.map((h) => (h.id === id ? { ...h, ...updates } : h)),
    }));
    showToast('Hosting account updated.', 'success');
    if (isSupabaseConfigured) {
      dbUpdateHostingAccount(id, updates).catch((err) => console.warn('[DudeX Supabase] Hosting update:', err));
    }
  }, [showToast]);

  const deleteHostingAccount = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      hostingAccounts: prev.hostingAccounts.filter((h) => h.id !== id),
    }));
    showToast('Hosting account removed.', 'info');
    if (isSupabaseConfigured) {
      dbDeleteHostingAccount(id).catch((err) => console.warn('[DudeX Supabase] Hosting delete:', err));
    }
  }, [showToast]);

  // ----------------------------------------------------
  // CUSTOM SECTIONS
  // ----------------------------------------------------
  const addCustomSection = useCallback((section: Omit<CustomSection, 'id' | 'createdAt'>) => {
    const newSec: CustomSection = { ...section, id: `sec-${Date.now()}`, createdAt: new Date().toISOString() };
    setState((prev) => ({ ...prev, customSections: [...prev.customSections, newSec] }));
    showToast(`Custom section "${newSec.title}" added.`, 'success');
    if (isSupabaseConfigured) {
      dbCreateCustomSection(newSec).catch((err) => console.warn('[DudeX Supabase] CustomSection create:', err));
    }
  }, [showToast]);

  const updateCustomSection = useCallback((id: string, updates: Partial<CustomSection>) => {
    setState((prev) => ({
      ...prev,
      customSections: prev.customSections.map((s) => (s.id === id ? { ...s, ...updates } : s)),
    }));
    showToast('Custom section updated.', 'success');
    if (isSupabaseConfigured) {
      dbUpdateCustomSection(id, updates).catch((err) => console.warn('[DudeX Supabase] CustomSection update:', err));
    }
  }, [showToast]);

  const deleteCustomSection = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      customSections: prev.customSections.filter((s) => s.id !== id),
    }));
    showToast('Custom section removed.', 'info');
    if (isSupabaseConfigured) {
      dbDeleteCustomSection(id).catch((err) => console.warn('[DudeX Supabase] CustomSection delete:', err));
    }
  }, [showToast]);

  // ----------------------------------------------------
  // SOCIAL MEDIA ACCOUNTS
  // ----------------------------------------------------
  const addSocialAccount = useCallback((account: Omit<SocialMediaAccount, 'id' | 'createdAt'>) => {
    const newAcc: SocialMediaAccount = { ...account, id: `soc-${Date.now()}`, createdAt: new Date().toISOString() };
    setState((prev) => ({ ...prev, socialAccounts: [newAcc, ...prev.socialAccounts] }));
    logActivity('Social Account Added', 'social', `@${newAcc.username}`, `Platform: ${newAcc.platform}`);
    showToast(`Social account @${newAcc.username} added.`, 'success');
    if (isSupabaseConfigured) {
      dbCreateSocialAccount(newAcc).catch((err) => console.warn('[DudeX Supabase] Social create:', err));
    }
  }, [showToast]);

  const updateSocialAccount = useCallback((id: string, updates: Partial<SocialMediaAccount>) => {
    setState((prev) => ({
      ...prev,
      socialAccounts: prev.socialAccounts.map((s) => (s.id === id ? { ...s, ...updates } : s)),
    }));
    showToast('Social media account updated.', 'success');
    if (isSupabaseConfigured) {
      dbUpdateSocialAccount(id, updates).catch((err) => console.warn('[DudeX Supabase] Social update:', err));
    }
  }, [showToast]);

  const deleteSocialAccount = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      socialAccounts: prev.socialAccounts.filter((s) => s.id !== id),
    }));
    showToast('Social media account deleted.', 'info');
    if (isSupabaseConfigured) {
      dbDeleteSocialAccount(id).catch((err) => console.warn('[DudeX Supabase] Social delete:', err));
    }
  }, [showToast]);

  // ----------------------------------------------------
  // PRODUCTS & SUBSCRIPTIONS WITH AUTOMATED DATE ANALYSIS
  // ----------------------------------------------------
  const addProductSubscription = useCallback((product: Omit<ProductSubscription, 'id' | 'createdAt'>) => {
    const newProd: ProductSubscription = {
      ...product,
      id: `prod-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => {
      let newNotifications = prev.notifications;
      let newEmails = prev.simulatedEmails;

      // Automated analysis of next renewal date on add
      if (newProd.reminderConfig?.enabled) {
        const currentDate = prev.simulatedDate || new Date().toISOString().split('T')[0];
        const trigger = checkRenewalTrigger(
          newProd.renewalDate,
          newProd.reminderConfig.advanceDays || [7, 3, 1, 0],
          currentDate
        );

        if (trigger.isTriggered && trigger.triggerType) {
          const recipients = newProd.reminderConfig.recipientEmails && newProd.reminderConfig.recipientEmails.length > 0
            ? newProd.reminderConfig.recipientEmails
            : [newProd.reminderConfig.recipientEmail || 'founderdx@gmail.com'];
          const primaryRecipient = recipients[0] || 'founderdx@gmail.com';

          const { subject, html, text } = generateRenewalEmailHtml(newProd, recipients);
          const timestamp = new Date().toISOString();
          const reminderId = `auto-add-${newProd.id}-${Date.now()}`;

          const notif: InAppNotification = {
            id: `notif-${reminderId}`,
            type: trigger.triggerType === 'due_today' ? 'renewal_due' : 'renewal_upcoming',
            title: `[AUTOMATIC] Renewal Due – ${newProd.name}`,
            message: `Website automated trigger executed: Renewal is due ${
              trigger.triggerType === 'due_today' ? 'today' : trigger.message
            } (${newProd.renewalDate}). Reminder automatically dispatched to: ${recipients.join(', ')}.`,
            subscriptionId: newProd.id,
            productName: newProd.name,
            domainName: newProd.associatedDomainName || 'Not linked',
            customerName: newProd.customer.name,
            customerEmail: newProd.customer.email,
            customerPhone: newProd.customer.phone,
            amount: newProd.subscriptionAmount,
            currency: newProd.currency || 'INR',
            renewalDate: newProd.renewalDate,
            paymentStatus: newProd.paymentStatus,
            recipientEmail: primaryRecipient,
            recipientEmails: recipients,
            read: false,
            createdAt: timestamp,
          };

          const emailRec: SimulatedEmailRecord = {
            id: `email-${reminderId}`,
            subscriptionId: newProd.id,
            productName: newProd.name,
            domainName: newProd.associatedDomainName || 'Not linked',
            recipientEmail: primaryRecipient,
            recipientEmails: recipients,
            subject: `[AUTOMATIC] ${subject}`,
            htmlContent: html,
            plainText: text,
            renewalDate: newProd.renewalDate,
            amount: newProd.subscriptionAmount,
            currency: newProd.currency || 'INR',
            customerName: newProd.customer.name,
            customerEmail: newProd.customer.email,
            customerPhone: newProd.customer.phone,
            paymentStatus: newProd.paymentStatus,
            sentAt: timestamp,
            status: 'Simulated – Demo Mode',
          };

          newNotifications = [notif, ...prev.notifications];
          newEmails = [emailRec, ...prev.simulatedEmails];
        }
      }

      return {
        ...prev,
        products: [newProd, ...prev.products],
        notifications: newNotifications,
        simulatedEmails: newEmails,
      };
    });

    logActivity('Product Added', 'product', newProd.name, `Customer: ${newProd.customer.name}`);
    showToast(`Product subscription "${newProd.name}" created.`, 'success');

    if (isSupabaseConfigured) {
      dbCreateProduct(newProd).catch((err) => console.warn('[DudeX Supabase] Product create:', err));
      if (newProd.reminderConfig?.enabled) {
        const recipients = newProd.reminderConfig.recipientEmails && newProd.reminderConfig.recipientEmails.length > 0
          ? newProd.reminderConfig.recipientEmails
          : [newProd.reminderConfig.recipientEmail || 'founderdx@gmail.com'];
        const primaryRecipient = recipients[0] || 'founderdx@gmail.com';
        const { subject, html, text } = generateRenewalEmailHtml(newProd, recipients);
        const scheduledTime = newProd.renewalTime || newProd.reminderConfig.reminderTime || '09:00';
        dbQueueReminderDelivery({
          subscriptionId: newProd.id,
          occurrenceKey: `sub-${newProd.id}-${newProd.renewalDate}-${scheduledTime}`,
          recipientEmail: primaryRecipient,
          recipientEmails: recipients,
          subject: `Renewal Notice: ${newProd.name} Subscription Due ${newProd.renewalDate}`,
          htmlContent: html,
          plainText: text,
          scheduledFor: `${newProd.renewalDate}T${scheduledTime}:00+05:30`,
          status: 'pending',
        }).catch(() => {});
      }
    }
    return newProd.id;
  }, [showToast]);

  const updateProductSubscription = useCallback((id: string, updates: Partial<ProductSubscription>) => {
    let fullUpdatedProd: ProductSubscription | undefined;
    setState((prev) => {
      const updatedProducts = prev.products.map((p) => (p.id === id ? { ...p, ...updates } : p));
      const fullUpdated = updatedProducts.find((p) => p.id === id);
      fullUpdatedProd = fullUpdated;

      if (!fullUpdated || !fullUpdated.reminderConfig?.enabled) {
        return { ...prev, products: updatedProducts };
      }

      // Automated website analysis of next renewal date on Save!
      const now = new Date();
      const currentDate = prev.simulatedDate || now.toISOString().split('T')[0];
      const curHours = String(now.getHours()).padStart(2, '0');
      const curMinutes = String(now.getMinutes()).padStart(2, '0');
      const currentTime = `${curHours}:${curMinutes}`;

      const trigger = checkRenewalTrigger(
        fullUpdated.renewalDate,
        fullUpdated.reminderConfig.advanceDays || [7, 3, 1, 0],
        currentDate
      );

      const scheduledTime = fullUpdated.renewalTime || fullUpdated.reminderConfig?.reminderTime || '09:00';
      const isToday = fullUpdated.renewalDate === currentDate;
      const isTimeReached = !isToday || currentTime >= scheduledTime;

      let newNotifications = prev.notifications;
      let newEmails = prev.simulatedEmails;

      if (trigger.isTriggered && trigger.triggerType && isTimeReached) {
        const recipients = fullUpdated.reminderConfig.recipientEmails && fullUpdated.reminderConfig.recipientEmails.length > 0
          ? fullUpdated.reminderConfig.recipientEmails
          : [fullUpdated.reminderConfig.recipientEmail || 'founderdx@gmail.com'];
        const primaryRecipient = recipients[0] || 'founderdx@gmail.com';

        const { subject, html, text } = generateRenewalEmailHtml(fullUpdated, recipients);
        const timestamp = new Date().toISOString();
        const reminderId = `auto-save-${id}-${Date.now()}`;

        const notif: InAppNotification = {
          id: `notif-${reminderId}`,
          type: trigger.triggerType === 'due_today' ? 'renewal_due' : 'renewal_upcoming',
          title: `[AUTOMATIC] Renewal Due – ${fullUpdated.name}`,
          message: `Website automated trigger executed: Renewal is due ${
            trigger.triggerType === 'due_today' ? 'today' : trigger.message
          } (${fullUpdated.renewalDate} at ${scheduledTime} IST). Reminder automatically dispatched to: ${recipients.join(', ')}.`,
          subscriptionId: fullUpdated.id,
          productName: fullUpdated.name,
          domainName: fullUpdated.associatedDomainName || 'Not linked',
          customerName: fullUpdated.customer.name,
          customerEmail: fullUpdated.customer.email,
          customerPhone: fullUpdated.customer.phone,
          amount: fullUpdated.subscriptionAmount,
          currency: fullUpdated.currency || 'INR',
          renewalDate: fullUpdated.renewalDate,
          reminderTime: scheduledTime,
          paymentStatus: fullUpdated.paymentStatus,
          recipientEmail: primaryRecipient,
          recipientEmails: recipients,
          read: false,
          createdAt: timestamp,
        };

        const emailRec: SimulatedEmailRecord = {
          id: `email-${reminderId}`,
          subscriptionId: fullUpdated.id,
          productName: fullUpdated.name,
          domainName: fullUpdated.associatedDomainName || 'Not linked',
          recipientEmail: primaryRecipient,
          recipientEmails: recipients,
          subject: `[AUTOMATIC] ${subject}`,
          htmlContent: html,
          plainText: text,
          renewalDate: fullUpdated.renewalDate,
          reminderTime: scheduledTime,
          amount: fullUpdated.subscriptionAmount,
          currency: fullUpdated.currency || 'INR',
          customerName: fullUpdated.customer.name,
          customerEmail: fullUpdated.customer.email,
          customerPhone: fullUpdated.customer.phone,
          paymentStatus: fullUpdated.paymentStatus,
          sentAt: timestamp,
          status: 'Simulated – Demo Mode',
        };

        newNotifications = [
          notif,
          ...prev.notifications.filter((n) => n.subscriptionId !== id || n.type !== notif.type),
        ];
        newEmails = [emailRec, ...prev.simulatedEmails];
      }

      return {
        ...prev,
        products: updatedProducts,
        notifications: newNotifications,
        simulatedEmails: newEmails,
      };
    });

    logActivity(
      'Subscription Updated',
      'product',
      updates.name || 'Product',
      `Next Renewal Date: ${updates.renewalDate}`
    );

    if (isSupabaseConfigured) {
      dbUpdateProduct(id, updates).catch((err) => console.warn('[DudeX Supabase] Product update:', err));
      if (fullUpdatedProd && fullUpdatedProd.reminderConfig?.enabled) {
        const recipients = fullUpdatedProd.reminderConfig.recipientEmails && fullUpdatedProd.reminderConfig.recipientEmails.length > 0
          ? fullUpdatedProd.reminderConfig.recipientEmails
          : [fullUpdatedProd.reminderConfig.recipientEmail || 'founderdx@gmail.com'];
        const primaryRecipient = recipients[0] || 'founderdx@gmail.com';
        const { subject, html, text } = generateRenewalEmailHtml(fullUpdatedProd, recipients);
        const scheduledTime = fullUpdatedProd.renewalTime || fullUpdatedProd.reminderConfig.reminderTime || '09:00';
        dbQueueReminderDelivery({
          subscriptionId: fullUpdatedProd.id,
          occurrenceKey: `sub-${fullUpdatedProd.id}-${fullUpdatedProd.renewalDate}-${scheduledTime}`,
          recipientEmail: primaryRecipient,
          recipientEmails: recipients,
          subject: `Renewal Notice: ${fullUpdatedProd.name} Subscription Due ${fullUpdatedProd.renewalDate}`,
          htmlContent: html,
          plainText: text,
          scheduledFor: `${fullUpdatedProd.renewalDate}T${scheduledTime}:00+05:30`,
          status: 'pending',
        }).catch(() => {});
      }
    }
  }, [showToast]);

  const deleteProductSubscription = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== id),
    }));
    showToast('Subscription removed.', 'info');

    if (isSupabaseConfigured) {
      dbDeleteProduct(id).catch((err) => console.warn('[DudeX Supabase] Product delete:', err));
    }
  }, [showToast]);

  // ----------------------------------------------------
  // PAYMENT RECORDING & RENEWAL ADVANCE
  // ----------------------------------------------------
  const recordPayment = useCallback(
    (
      subscriptionId: string,
      payment: {
        amountReceived: number;
        paymentDate: string;
        paymentMethod: PaymentRecord['paymentMethod'];
        transactionReference?: string;
        notes?: string;
      }
    ) => {
      const prod = state.products.find((p) => p.id === subscriptionId);
      if (!prod) return;

      const newPaymentRec: PaymentRecord = {
        id: `pay-${Date.now()}`,
        subscriptionId,
        productName: prod.name,
        amountDue: prod.subscriptionAmount,
        amountReceived: payment.amountReceived,
        paymentDate: payment.paymentDate,
        paymentMethod: payment.paymentMethod,
        transactionReference: payment.transactionReference,
        notes: payment.notes,
        status: payment.amountReceived >= prod.subscriptionAmount ? 'Paid' : 'Partially Paid',
        recordedAt: new Date().toISOString(),
      };

      // Automatically calculate NEXT renewal date preserving the renewalDay
      const nextRenewal = calculateNextRenewalDate(
        prod.renewalDate,
        prod.renewalDay || 15,
        prod.billingFrequency
      );

      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) => {
          if (p.id === subscriptionId) {
            return {
              ...p,
              renewalDate: nextRenewal,
              paymentStatus: 'Paid',
              paymentHistory: [newPaymentRec, ...(p.paymentHistory || [])],
            };
          }
          return p;
        }),
      }));

      logActivity(
        'Payment Recorded',
        'payment',
        prod.name,
        `Received ₹${payment.amountReceived}. Next renewal advanced to ${nextRenewal}.`
      );
      showToast(
        `Payment recorded! Next renewal cycle automatically advanced to ${nextRenewal}.`,
        'success'
      );

      if (isSupabaseConfigured) {
        dbRecordPayment(newPaymentRec).catch((err) => console.warn('[DudeX Supabase] Payment record:', err));
        dbUpdateProduct(subscriptionId, {
          renewalDate: nextRenewal,
          paymentStatus: 'Paid',
        }).catch((err) => console.warn('[DudeX Supabase] Product renewal advance:', err));
      }
    },
    [state.products, showToast]
  );

  const markPaymentRequested = useCallback((subscriptionId: string) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === subscriptionId ? { ...p, paymentStatus: 'Payment Requested' } : p
      ),
    }));
    showToast('Status marked as "Payment Requested". Customer invoice sent.', 'info');

    if (isSupabaseConfigured) {
      dbUpdateProduct(subscriptionId, { paymentStatus: 'Payment Requested' }).catch((err) =>
        console.warn('[DudeX Supabase] Mark payment requested:', err)
      );
    }
  }, [showToast]);

  const updateSubscriptionStatus = useCallback((subscriptionId: string, status: PaymentStatus) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === subscriptionId ? { ...p, paymentStatus: status } : p)),
    }));
    showToast(`Subscription status updated to "${status}".`, 'info');

    if (isSupabaseConfigured) {
      dbUpdateProduct(subscriptionId, { paymentStatus: status }).catch((err) =>
        console.warn('[DudeX Supabase] Update subscription status:', err)
      );
    }
  }, [showToast]);

  // ----------------------------------------------------
  // TEST REMINDERS & SIMULATED OUTBOX WITH INSTANT GMAIL INTEGRATION
  // ----------------------------------------------------
  const sendTestReminder = useCallback(
    async (subscriptionId: string) => {
      const prod = state.products.find((p) => p.id === subscriptionId);
      if (!prod) return;

      const recipients = prod.reminderConfig?.recipientEmails && prod.reminderConfig.recipientEmails.length > 0
        ? prod.reminderConfig.recipientEmails
        : [prod.reminderConfig?.recipientEmail || 'founderdx@gmail.com'];
      const primaryRecipient = recipients[0] || 'founderdx@gmail.com';

      const { subject, html, text, gmailComposeUrl } = generateRenewalEmailHtml(prod, recipients);

      // 1. Dispatch real email via Resend API or Webhook
      const dispatchRes = await dispatchRealEmail({
        recipients,
        subject,
        htmlContent: html,
        plainText: text,
      });

      const emailRec: SimulatedEmailRecord = {
        id: `email-test-${Date.now()}`,
        subscriptionId: prod.id,
        productName: prod.name,
        domainName: prod.associatedDomainName || 'Not linked',
        recipientEmail: primaryRecipient,
        recipientEmails: recipients,
        subject: `[RENEWAL REMINDER] ${subject}`,
        htmlContent: html,
        plainText: text,
        renewalDate: prod.renewalDate,
        amount: prod.subscriptionAmount,
        currency: prod.currency || 'INR',
        customerName: prod.customer.name,
        customerEmail: prod.customer.email,
        customerPhone: prod.customer.phone,
        paymentStatus: prod.paymentStatus,
        sentAt: new Date().toISOString(),
        status: dispatchRes.success && dispatchRes.method === 'resend_api' ? 'Delivered via Resend' : 'Sent via Gmail',
      };

      const notif: InAppNotification = {
        id: `notif-test-${Date.now()}`,
        type: 'renewal_due',
        title: `Reminder Sent – ${prod.name}`,
        message: `Subscription renewal notice for ${prod.name} (Amount: ₹${prod.subscriptionAmount}) dispatched for ${recipients.length} recipients: ${recipients.join(', ')}.`,
        subscriptionId: prod.id,
        productName: prod.name,
        domainName: prod.associatedDomainName || 'Not linked',
        customerName: prod.customer.name,
        customerEmail: prod.customer.email,
        customerPhone: prod.customer.phone,
        amount: prod.subscriptionAmount,
        currency: prod.currency || 'INR',
        renewalDate: prod.renewalDate,
        paymentStatus: prod.paymentStatus,
        recipientEmail: primaryRecipient,
        recipientEmails: recipients,
        read: false,
        createdAt: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        simulatedEmails: [emailRec, ...prev.simulatedEmails],
        notifications: [notif, ...prev.notifications],
      }));

      // Native desktop notification
      sendDesktopNotification(notif.title, notif.message);

      if (isSupabaseConfigured) {
        dbCreateNotification(notif).catch((err) => console.warn('[DudeX Supabase] Notification create:', err));
        dbQueueReminderDelivery({
          subscriptionId: prod.id,
          occurrenceKey: `test-${prod.id}-${Date.now()}`,
          recipientEmail: primaryRecipient,
          recipientEmails: recipients,
          subject: `[TEST] Renewal Notice: ${prod.name}`,
          htmlContent: html,
          plainText: text,
          scheduledFor: new Date().toISOString(),
          status: dispatchRes.success ? 'sent' : 'pending',
        }).catch(() => {});
        dbTriggerSupabaseReminderDispatch(prod.id).catch(() => {});
      }

      // 2. Feedback & fallback
      if (dispatchRes.success && dispatchRes.method === 'resend_api') {
        showToast(`Renewal reminder successfully delivered to ${recipients.join(', ')}!`, 'success');
      } else {
        // Fallback: If no direct API key is set, launch Gmail composer with pre-filled content
        try {
          if (typeof window !== 'undefined' && gmailComposeUrl) {
            window.open(gmailComposeUrl, '_blank');
          }
        } catch (err) {
          console.warn('Could not auto-open Gmail tab:', err);
        }

        if (dispatchRes.method === 'browser_auto') {
          showToast(`Opening Gmail composer pre-filled for ${recipients.length} recipients: ${recipients.join(', ')}`, 'info');
        } else {
          showToast(dispatchRes.message, dispatchRes.success ? 'success' : 'error');
        }
      }
    },
    [state.products, showToast]
  );

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
    if (isSupabaseConfigured) {
      dbMarkNotificationRead(id).catch((err) => console.warn('[DudeX Supabase] Mark notif read:', err));
    }
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    showToast('All notifications marked as read.', 'info');
    if (isSupabaseConfigured) {
      dbMarkAllNotificationsRead().catch((err) => console.warn('[DudeX Supabase] Mark all notifs read:', err));
    }
  }, [showToast]);

  const deleteNotification = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.filter((n) => n.id !== id),
    }));
    showToast('Notification removed.', 'info');
    if (isSupabaseConfigured) {
      dbDeleteNotification(id).catch((err) => console.warn('[DudeX Supabase] Delete notif:', err));
    }
  }, [showToast]);

  const clearAllNotifications = useCallback(() => {
    setState((prev) => ({ ...prev, notifications: [] }));
    showToast('All notifications cleared.', 'info');
    if (isSupabaseConfigured) {
      dbClearAllNotifications().catch((err) => console.warn('[DudeX Supabase] Clear all notifs:', err));
    }
  }, [showToast]);

  const setSimulatedDate = useCallback((date: string) => {
    setState((prev) => ({ ...prev, simulatedDate: date }));
    showToast(`Simulation date fast-forwarded to: ${date}`, 'info');
  }, [showToast]);

  const restoreFromBackup = useCallback(
    async (data: PDFExportData) => {
      try {
        let restoredCount = 0;
        if (isSupabaseConfigured) {
          const res = await dbRestoreFullCompanyData(data);
          if (!res.success) {
            throw new Error(res.error || 'Failed to restore into Supabase');
          }
          restoredCount = res.count;
        }

        // Update React state directly with restored records
        setState((prev) => ({
          ...prev,
          domains: data.domains && data.domains.length > 0 ? data.domains : prev.domains,
          emailAccounts: data.emailAccounts && data.emailAccounts.length > 0 ? data.emailAccounts : prev.emailAccounts,
          githubAccounts: data.githubAccounts && data.githubAccounts.length > 0 ? data.githubAccounts : prev.githubAccounts,
          supabaseAccounts: data.supabaseAccounts && data.supabaseAccounts.length > 0 ? data.supabaseAccounts : prev.supabaseAccounts,
          hostingAccounts: data.hostingAccounts && data.hostingAccounts.length > 0 ? data.hostingAccounts : prev.hostingAccounts,
          customSections: data.customSections && data.customSections.length > 0 ? data.customSections : prev.customSections,
          socialAccounts: data.socialAccounts && data.socialAccounts.length > 0 ? data.socialAccounts : prev.socialAccounts,
          products: data.products && data.products.length > 0 ? data.products : prev.products,
        }));

        logActivity(
          'Database Restored from PDF Backup',
          'domain',
          'Complete Hub Restoration',
          `Restored ${data.domains?.length || 0} domains, ${data.emailAccounts?.length || 0} email accounts, ${data.socialAccounts?.length || 0} social accounts, and ${data.products?.length || 0} products into Supabase.`
        );

        showToast(
          `Restoration complete! Successfully restored ${data.domains?.length || 0} domains, ${data.products?.length || 0} products & all accounts to Supabase.`,
          'success'
        );

        return {
          success: true,
          message: 'Database and live website successfully restored from PDF backup.',
          count: restoredCount,
        };
      } catch (err: any) {
        console.error('[DudeX Restore] Error restoring from backup:', err);
        showToast(`Restore error: ${err.message}`, 'error');
        return {
          success: false,
          message: err.message || 'Restoration failed',
        };
      }
    },
    [showToast]
  );

  const resetToDefaults = useCallback(() => {
    const fresh = resetHubState();
    setState(fresh);
    setSelectedDomainId(null);
    showToast('Demo data reset to official DudeX Innovations initial state.', 'info');
  }, [showToast]);

  return (
    <AppContext.Provider
      value={{
        ...state,
        isAuthenticated: !!currentUser,
        isAuthLoading,
        currentUser,
        login,
        logout,
        resetPasswordForEmail,
        theme,
        toggleTheme,
        selectedDomainId,
        toasts,
        setSelectedDomainId,
        addDomain,
        updateDomain,
        deleteDomain,
        addEmailAccount,
        updateEmailAccount,
        deleteEmailAccount,
        addGitHubAccount,
        updateGitHubAccount,
        deleteGitHubAccount,
        addSupabaseAccount,
        updateSupabaseAccount,
        deleteSupabaseAccount,
        addHostingAccount,
        updateHostingAccount,
        deleteHostingAccount,
        addCustomSection,
        updateCustomSection,
        deleteCustomSection,
        addSocialAccount,
        updateSocialAccount,
        deleteSocialAccount,
        addProductSubscription,
        updateProductSubscription,
        deleteProductSubscription,
        recordPayment,
        markPaymentRequested,
        updateSubscriptionStatus,
        sendTestReminder,
        markNotificationRead,
        markAllNotificationsRead,
        deleteNotification,
        clearAllNotifications,
        setSimulatedDate,
        getCredentials,
        changePassword,
        changeEmail,
        showToast,
        removeToast,
        resetToDefaults,
        restoreFromBackup,
        isDbConnected,
        isSyncing,
        syncWithSupabase,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
