import { supabase } from '../lib/supabase';

export interface WhatsAppReminderConfig {
  id: string;
  subscription_id: string;
  reminder_title: string;
  reminder_description: string;
  frequency: 'weekly' | 'monthly' | 'yearly';
  weekday: number | null;
  month_day: number | null;
  month_number: number | null;
  year_day: number | null;
  reminder_time: string;
  timezone: string;
  enabled: boolean;
  last_scheduled_at: string | null;
  next_scheduled_at: string | null;
  last_sent_at: string | null;
}

export interface WhatsAppRecipient {
  id: string;
  config_id: string;
  recipient_slot: number;
  phone_number: string;
  consent_given: boolean;
  consent_at: string | null;
  verified: boolean;
  active: boolean;
  opted_out_at: string | null;
}

export interface WhatsAppMessageLog {
  id: string;
  config_id: string | null;
  recipient_id: string | null;
  subscription_id: string | null;
  occurrence_key: string;
  message_type: 'scheduled' | 'test' | 'backup_reminder';
  delivery_status:
    | 'pending'
    | 'processing'
    | 'sent'
    | 'delivered'
    | 'read'
    | 'failed'
    | 'cancelled';
  meta_message_id: string | null;
  scheduled_for: string | null;
  sent_at: string | null;
  delivered_at: string | null;
  read_at: string | null;
  failed_at: string | null;
  error_code: string | null;
  error_message: string | null;
}

async function checkResult<T>(
  query: PromiseLike<{ data: T; error: { message: string } | null }>
): Promise<T> {
  const { data, error } = await query;

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

// Fetch reminder configuration for one subscription.
export async function getWhatsAppReminderConfig(
  subscriptionId: string
): Promise<WhatsAppReminderConfig | null> {
  const data = await checkResult(
    supabase
      .from('whatsapp_reminder_configs')
      .select('*')
      .eq('subscription_id', subscriptionId)
      .maybeSingle()
  );

  return data as WhatsAppReminderConfig | null;
}

// Save or update reminder configuration.
export async function saveWhatsAppReminderConfig(
  config: Omit<WhatsAppReminderConfig, 'id'>
): Promise<WhatsAppReminderConfig> {
  const data = await checkResult(
    supabase
      .from('whatsapp_reminder_configs')
      .upsert(
        {
          ...config,
          updated_at: new Date().toISOString()
        },
        { onConflict: 'subscription_id' }
      )
      .select()
      .single()
  );

  return data as WhatsAppReminderConfig;
}

// Fetch recipients for a reminder configuration.
export async function getWhatsAppRecipients(
  configId: string
): Promise<WhatsAppRecipient[]> {
  const data = await checkResult(
    supabase
      .from('whatsapp_reminder_recipients')
      .select('*')
      .eq('config_id', configId)
      .order('recipient_slot')
  );

  return (data ?? []) as WhatsAppRecipient[];
}

// Add a recipient.
export async function addWhatsAppRecipient(
  recipient: Omit<WhatsAppRecipient, 'id'>
): Promise<WhatsAppRecipient> {
  const data = await checkResult(
    supabase
      .from('whatsapp_reminder_recipients')
      .insert({
        ...recipient,
        updated_at: new Date().toISOString()
      })
      .select()
      .single()
  );

  return data as WhatsAppRecipient;
}

// Update recipient consent or status.
export async function updateWhatsAppRecipient(
  recipientId: string,
  updates: Partial<
    Pick<
      WhatsAppRecipient,
      'consent_given' | 'consent_at' | 'verified' | 'active' | 'opted_out_at'
    >
  >
): Promise<WhatsAppRecipient> {
  const data = await checkResult(
    supabase
      .from('whatsapp_reminder_recipients')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', recipientId)
      .select()
      .single()
  );

  return data as WhatsAppRecipient;
}

// Fetch message history for one subscription.
export async function getWhatsAppMessageHistory(
  subscriptionId: string
): Promise<WhatsAppMessageLog[]> {
  const data = await checkResult(
    supabase
      .from('whatsapp_message_logs')
      .select('*')
      .eq('subscription_id', subscriptionId)
      .order('created_at', { ascending: false })
  );

  return (data ?? []) as WhatsAppMessageLog[];
}

// Deactivate a recipient without deleting their consent or message history.
export async function deactivateWhatsAppRecipient(
  recipientId: string
): Promise<WhatsAppRecipient> {
  const data = await checkResult(
    supabase
      .from('whatsapp_reminder_recipients')
      .update({
        active: false,
        updated_at: new Date().toISOString()
      })
      .eq('id', recipientId)
      .select()
      .single()
  );

  return data as WhatsAppRecipient;
}