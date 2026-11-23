// ==============================================================================
// DUDEX INNOVATIONS — SUPABASE EDGE FUNCTION: process-reminders
// Production-Hardened Concurrency-Safe Transactional Delivery Engine
// ==============================================================================

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
const REMINDER_FROM_EMAIL = Deno.env.get('REMINDER_FROM_EMAIL') || 'DudeX Innovations <reminders@dudexinnovations.in>';
const SUPABASE_URL = Deno.env.get('SUPABASE_URL') || '';
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

interface ReminderDelivery {
  delivery_id: string;
  subscription_id: string;
  occurrence_key: string;
  product_name: string;
  domain_name: string;
  renewal_date: string;
  reminder_time: string;
  amount: number;
  currency: string;
  customer_name: string;
  customer_company?: string;
  customer_phone?: string;
  recipient_email: string;
  recipient_emails: string[];
  subject: string;
  html_content: string;
  plain_text?: string;
  retry_count: number;
  max_retries: number;
}

serve(async (req: Request) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  };

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const workerId = `worker-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

  try {
    // 1. Authorization Verification (Require service-role key or verified administrator session)
    const authHeader = req.headers.get('Authorization') || '';
    const incomingToken = authHeader.replace(/^Bearer\s+/i, '').trim();

    if (!SUPABASE_SERVICE_ROLE_KEY) {
      return new Response(
        JSON.stringify({ error: 'Server misconfiguration: SUPABASE_SERVICE_ROLE_KEY is not set.' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
      );
    }

    const isServiceRole = incomingToken === SUPABASE_SERVICE_ROLE_KEY;
    
    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });

    if (!isServiceRole) {
      // Validate incoming token against auth.users and public.admin_users
      const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(incomingToken);
      if (userError || !userData?.user) {
        return new Response(
          JSON.stringify({ error: 'Unauthorized: Valid credentials required.' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 }
        );
      }

      const { data: adminData } = await supabaseAdmin
        .from('admin_users')
        .select('id, role')
        .eq('user_id', userData.user.id)
        .in('role', ['super_admin', 'admin'])
        .maybeSingle();

      if (!adminData) {
        return new Response(
          JSON.stringify({ error: 'Access Denied: Caller is not a provisioned administrator in admin_users.' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 }
        );
      }
    }

    // 2. Scan and queue newly due subscription reminders
    await supabaseAdmin.rpc('queue_due_subscription_reminders');

    const results = [];
    const MAX_BATCH_SIZE = 25;

    // 3. Process records one-by-one using atomic database claiming (FOR UPDATE SKIP LOCKED)
    for (let i = 0; i < MAX_BATCH_SIZE; i++) {
      // Atomically claim next eligible record; recovers stale workers automatically
      const { data: claimedRows, error: claimError } = await supabaseAdmin
        .rpc('claim_next_reminder_delivery', { worker_id: workerId });

      if (claimError) {
        console.error('Error claiming delivery from outbox:', claimError);
        break;
      }

      // If no eligible rows were returned, outbox is clear for this minute
      if (!claimedRows || claimedRows.length === 0) {
        break;
      }

      const item: ReminderDelivery = claimedRows[0];
      const deliveryId = item.delivery_id;
      const currentAttempts = item.retry_count;
      const maxRetries = item.max_retries || 3;

      const recipients = Array.isArray(item.recipient_emails) && item.recipient_emails.length > 0
        ? item.recipient_emails
        : [item.recipient_email || 'founderdx@gmail.com'];

      let emailSuccess = false;
      let providerResponse: Record<string, unknown> | null = null;
      let errorMessage = '';

      // 4. Strict Production Email Dispatch via Resend API (NO SIMULATED SUCCESS)
      if (RESEND_API_KEY && RESEND_API_KEY.startsWith('re_')) {
        try {
          const resendRes = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${RESEND_API_KEY}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: REMINDER_FROM_EMAIL,
              to: recipients,
              subject: item.subject,
              html: item.html_content,
              text: item.plain_text || item.subject,
            }),
          });

          providerResponse = await resendRes.json().catch(() => ({ raw: 'Non-JSON response body from provider' }));
          
          if (resendRes.ok && providerResponse && typeof providerResponse === 'object' && 'id' in providerResponse && providerResponse.id) {
            emailSuccess = true;
          } else {
            emailSuccess = false;
            errorMessage = `Resend API Error (HTTP ${resendRes.status}): ${JSON.stringify(providerResponse)}`;
          }
        } catch (err: unknown) {
          emailSuccess = false;
          errorMessage = err instanceof Error ? err.message : String(err);
          providerResponse = { error: errorMessage };
        }
      } else {
        // Production safety: Missing or invalid API key is an explicit delivery failure, NEVER marked as sent
        emailSuccess = false;
        errorMessage = 'Configuration Error: RESEND_API_KEY is not configured or invalid in Edge Function environment secrets.';
        providerResponse = { error: errorMessage, code: 'RESEND_KEY_MISSING' };
      }

      // 5. Finalize delivery status with database error checking
      if (emailSuccess) {
        const providerMessageId = (providerResponse && typeof providerResponse === 'object' && 'id' in providerResponse)
          ? String(providerResponse.id)
          : null;

        const { error: updateError } = await supabaseAdmin
          .from('reminder_deliveries')
          .update({
            status: 'sent',
            delivered_at: new Date().toISOString(),
            provider_message_id: providerMessageId,
            error_message: null,
          })
          .eq('id', deliveryId);

        if (updateError) {
          console.error(`Database update error marking delivery ${deliveryId} as sent:`, updateError);
        }

        results.push({ id: deliveryId, status: 'sent', recipients, providerResponse });
      } else {
        // Exponential backoff retry: 1st retry -> 10m, 2nd retry -> 30m, 3rd retry -> 60m
        const willRetry = currentAttempts < maxRetries;
        const backoffMinutes = currentAttempts === 1 ? 10 : currentAttempts === 2 ? 30 : 60;
        const nextRetryDate = new Date(Date.now() + backoffMinutes * 60 * 1000).toISOString();

        const { error: updateError } = await supabaseAdmin
          .from('reminder_deliveries')
          .update({
            status: willRetry ? 'retry_scheduled' : 'failed',
            next_retry_at: willRetry ? nextRetryDate : null,
            error_message: errorMessage,
          })
          .eq('id', deliveryId);

        if (updateError) {
          console.error(`Database update error marking delivery ${deliveryId} as retry_scheduled/failed:`, updateError);
        }

        results.push({ id: deliveryId, status: willRetry ? 'retry_scheduled' : 'failed', error: errorMessage, providerResponse });
      }
    }

    return new Response(
      JSON.stringify({ success: true, processed: results.length, results }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return new Response(
      JSON.stringify({ success: false, error: message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
