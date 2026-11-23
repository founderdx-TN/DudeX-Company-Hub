-- ==============================================================================
-- DUDEX INNOVATIONS — EXACT DATE & TIME AUTOMATED CRON REMINDER ENGINE
-- Migration: 20261118000002_cron_and_reminders.sql (FINAL PRODUCTION AUDIT REVISION)
-- ==============================================================================

-- 1. Enable Required Infrastructure Extensions
CREATE EXTENSION IF NOT EXISTS "pg_cron";
CREATE EXTENSION IF NOT EXISTS "pg_net";

-- ==============================================================================
-- 2. BILLING RECURRENCE UTILITY FUNCTION
-- ==============================================================================
-- Pure calculation function: advances dates according to frequency (monthly, yearly, weekly, quarterly)
-- Preserves intended day-of-month across shorter months (e.g. 31st -> Feb 28 -> Mar 31)
CREATE OR REPLACE FUNCTION public.calculate_next_billing_date(
    p_current_date DATE,
    p_frequency TEXT,
    p_target_day INTEGER DEFAULT NULL
)
RETURNS DATE
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
    v_clean_freq TEXT := LOWER(TRIM(COALESCE(p_frequency, 'monthly')));
    v_target_day INTEGER;
    v_year INTEGER := EXTRACT(YEAR FROM p_current_date);
    v_month INTEGER := EXTRACT(MONTH FROM p_current_date);
    v_day INTEGER := EXTRACT(DAY FROM p_current_date);
    v_next_month INTEGER;
    v_next_year INTEGER;
    v_max_days INTEGER;
    v_calc_day INTEGER;
BEGIN
    v_target_day := COALESCE(p_target_day, v_day);

    -- WEEKLY: Exact 7-day advancement
    IF v_clean_freq = 'weekly' THEN
        RETURN p_current_date + INTERVAL '7 days';

    -- YEARLY / ANNUAL: Exactly 1 year, handling leap year Feb 29
    ELSIF v_clean_freq IN ('yearly', 'annual', 'annually') THEN
        v_next_year := v_year + 1;
        -- If Feb 29 and next year is not leap year, clamp to Feb 28
        IF v_month = 2 AND v_target_day = 29 THEN
            IF (v_next_year % 4 = 0 AND v_next_year % 100 <> 0) OR (v_next_year % 400 = 0) THEN
                v_calc_day := 29;
            ELSE
                v_calc_day := 28;
            END IF;
        ELSE
            v_calc_day := v_target_day;
        END IF;
        RETURN MAKE_DATE(v_next_year, v_month, v_calc_day);

    -- QUARTERLY: 3 months advancement
    ELSIF v_clean_freq = 'quarterly' THEN
        v_next_month := v_month + 3;
        v_next_year := v_year;
        IF v_next_month > 12 THEN
            v_next_month := v_next_month - 12;
            v_next_year := v_next_year + 1;
        END IF;
        v_max_days := EXTRACT(DAY FROM (MAKE_DATE(v_next_year, v_next_month, 1) + INTERVAL '1 month' - INTERVAL '1 day'));
        v_calc_day := LEAST(v_target_day, v_max_days);
        RETURN MAKE_DATE(v_next_year, v_next_month, v_calc_day);

    -- MONTHLY (Default): 1 month advancement preserving intended day-of-month
    ELSE
        IF v_month = 12 THEN
            v_next_month := 1;
            v_next_year := v_year + 1;
        ELSE
            v_next_month := v_month + 1;
            v_next_year := v_year;
        END IF;
        -- Number of days in the target month
        v_max_days := EXTRACT(DAY FROM (MAKE_DATE(v_next_year, v_next_month, 1) + INTERVAL '1 month' - INTERVAL '1 day'));
        v_calc_day := LEAST(v_target_day, v_max_days);
        RETURN MAKE_DATE(v_next_year, v_next_month, v_calc_day);
    END IF;
END;
$$;

-- ==============================================================================
-- 3. ATOMIC CLAIM PROCEDURE (CONCURRENCY-SAFE FOR UPDATE SKIP LOCKED)
-- ==============================================================================
-- Allows worker processes to atomically claim one pending delivery without race conditions.
-- Also automatically recovers stale deliveries stuck in 'processing' for > 15 minutes.
CREATE OR REPLACE FUNCTION public.claim_next_reminder_delivery(p_worker_id TEXT DEFAULT 'edge-worker')
RETURNS SETOF public.reminder_deliveries
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- Step 1: Recover any deliveries abandoned in 'processing' status for over 15 minutes
    UPDATE public.reminder_deliveries
    SET status = 'retry_scheduled',
        next_retry_at = NOW(),
        error_message = 'Automated recovery: Worker timeout while in processing state.'
    WHERE status = 'processing'
      AND last_attempt_at < (NOW() - INTERVAL '15 minutes');

    -- Step 2: Atomically select and lock the oldest eligible delivery using SKIP LOCKED
    RETURN QUERY
    WITH claimable AS (
        SELECT id
        FROM public.reminder_deliveries
        WHERE status IN ('pending', 'retry_scheduled')
          AND (next_retry_at IS NULL OR next_retry_at <= NOW())
        ORDER BY created_at ASC
        LIMIT 1
        FOR UPDATE SKIP LOCKED
    )
    UPDATE public.reminder_deliveries rd
    SET status = 'processing',
        delivery_attempts = rd.delivery_attempts + 1,
        last_attempt_at = NOW(),
        error_message = NULL
    FROM claimable
    WHERE rd.id = claimable.id
    RETURNING rd.*;
END;
$$;

-- Permissions: Restrict execution strictly to service_role and postgres
REVOKE ALL ON FUNCTION public.claim_next_reminder_delivery(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_next_reminder_delivery(TEXT) TO service_role, postgres;

-- ==============================================================================
-- 4. EXACT-TIME REMINDER QUEUEING WITH BURST PREVENTION & TIME PRECEDENCE
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.queue_due_subscription_reminders()
RETURNS INTEGER AS $$
DECLARE
    v_queued_count INTEGER := 0;
    v_sub RECORD;
    v_now_ist TIMESTAMP := (NOW() AT TIME ZONE 'Asia/Kolkata');
    v_today_ist DATE := v_now_ist::DATE;
    v_advance_day INTEGER;
    v_target_date DATE;
    v_scheduled_ts TIMESTAMP;
    v_time_str TEXT;
    v_key TEXT;
    v_subject TEXT;
    v_html TEXT;
    v_advance_arr JSONB;
BEGIN
    FOR v_sub IN
        SELECT ps.*, d.domain_name AS associated_domain
        FROM public.product_subscriptions ps
        LEFT JOIN public.domains d ON ps.associated_domain_id = d.id
        WHERE ps.reminder_enabled = TRUE
          AND ps.status = 'active'
    LOOP
        -- Precedence rule: User's explicit reminder_time takes precedence over renewal_time
        v_time_str := COALESCE(
            NULLIF(TRIM(v_sub.reminder_time), ''),
            NULLIF(TRIM(v_sub.renewal_time), ''),
            '09:00'
        );

        -- Strict 24-hour time format validation (HH:MM)
        IF v_time_str !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' THEN
            v_time_str := '09:00';
        END IF;

        v_advance_arr := COALESCE(v_sub.reminder_advance_days, '[7, 3, 1, 0]'::jsonb);

        -- Evaluate each configured advance interval (e.g. 7, 3, 1, 0 days before renewal)
        FOR v_advance_day IN SELECT jsonb_array_elements_text(v_advance_arr)::INTEGER
        LOOP
            v_target_date := v_sub.renewal_date - (v_advance_day || ' days')::INTERVAL;
            v_scheduled_ts := (v_target_date || ' ' || v_time_str)::TIMESTAMP;

            -- Exact timing + Burst Prevention Window:
            -- 1. Must NOT trigger before the configured date and time: (v_now_ist >= v_scheduled_ts)
            -- 2. Must NOT trigger stale reminders older than 24 hours in a sudden burst when created late
            IF v_now_ist >= v_scheduled_ts AND v_now_ist <= (v_scheduled_ts + INTERVAL '24 hours') THEN
                -- Deterministic occurrence key guarantees zero duplicate deliveries
                v_key := 'sub_' || v_sub.id || '_adv' || v_advance_day || '_' || v_sub.renewal_date || '_' || v_time_str;

                IF v_advance_day = 0 THEN
                    v_subject := 'DudeX Reminder: ' || v_sub.name || ' Subscription Renewal Due Today (' || v_sub.currency || ' ' || v_sub.subscription_amount || ')';
                ELSE
                    v_subject := 'DudeX Advance Notice: ' || v_sub.name || ' Subscription Renews in ' || v_advance_day || ' Days (' || v_sub.renewal_date || ')';
                END IF;

                v_html := '<h2>DudeX Innovations — Subscription Renewal Notice</h2>' ||
                          '<p><strong>Product Name:</strong> ' || v_sub.name || '</p>' ||
                          '<p><strong>Domain:</strong> ' || COALESCE(v_sub.associated_domain_name, v_sub.associated_domain, 'dudexinnovations.in') || '</p>' ||
                          '<p><strong>Customer:</strong> ' || v_sub.customer_name || ' (' || v_sub.customer_email || ')</p>' ||
                          '<p><strong>Subscription Fee:</strong> ' || v_sub.currency || ' ' || v_sub.subscription_amount || '</p>' ||
                          '<p><strong>Renewal Date:</strong> ' || v_sub.renewal_date || ' at ' || v_time_str || ' IST</p>' ||
                          '<p><strong>Notice Type:</strong> ' || (CASE WHEN v_advance_day = 0 THEN 'Renewal Due Today' ELSE (v_advance_day || ' Days Advance Reminder') END) || '</p>';

                -- Insert atomically into outbox table
                INSERT INTO public.reminder_deliveries (
                    subscription_id,
                    occurrence_key,
                    product_name,
                    domain_name,
                    renewal_date,
                    reminder_time,
                    amount,
                    currency,
                    customer_name,
                    customer_email,
                    payment_status,
                    recipient_emails,
                    subject,
                    html_content,
                    plain_text,
                    status
                )
                VALUES (
                    v_sub.id,
                    v_key,
                    v_sub.name,
                    COALESCE(v_sub.associated_domain_name, v_sub.associated_domain, 'dudexinnovations.in'),
                    v_sub.renewal_date,
                    v_time_str,
                    v_sub.subscription_amount,
                    v_sub.currency,
                    v_sub.customer_name,
                    v_sub.customer_email,
                    v_sub.payment_status,
                    COALESCE(v_sub.reminder_recipient_emails, '["founderdx@gmail.com"]'::jsonb),
                    v_subject,
                    v_html,
                    v_subject,
                    'pending'
                )
                ON CONFLICT (occurrence_key) DO NOTHING;

                IF FOUND THEN
                    v_queued_count := v_queued_count + 1;
                END IF;
            END IF;
        END LOOP;
    END LOOP;

    RETURN v_queued_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Permissions: Restrict execution strictly to service_role and postgres
REVOKE ALL ON FUNCTION public.queue_due_subscription_reminders() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.queue_due_subscription_reminders() TO service_role, postgres;

-- ==============================================================================
-- 5. CRON EDGE FUNCTION DISPATCHER WITH VISIBLE VAULT FAILURE
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.invoke_process_reminders_edge_function()
RETURNS VOID AS $$
DECLARE
    v_service_key TEXT;
    v_project_url TEXT := 'https://xgplxxzzopisndqleqds.supabase.co';
    v_function_url TEXT := v_project_url || '/functions/v1/process-reminders';
    v_queued_count INTEGER := 0;
    v_req_id BIGINT := NULL;
BEGIN
    -- 1. Queue all due reminders
    BEGIN
        v_queued_count := public.queue_due_subscription_reminders();
    EXCEPTION WHEN OTHERS THEN
        INSERT INTO public.cron_execution_logs (status, queued_reminders, details, error_message)
        VALUES ('failed', 0, 'queue_due_subscription_reminders encountered an error', SQLERRM);
        RAISE WARNING 'Reminder Queueing Exception: %', SQLERRM;
        RETURN;
    END;

    -- 2. Retrieve service_role_key strictly from Vault
    BEGIN
        SELECT decrypted_secret INTO v_service_key 
        FROM vault.decrypted_secrets 
        WHERE name = 'service_role_key' 
        LIMIT 1;
    EXCEPTION
        WHEN OTHERS THEN
            v_service_key := NULL;
    END;

    -- 3. Fail visibly when required Vault secret is missing (Do NOT silently skip!)
    IF v_service_key IS NULL OR v_service_key = '' THEN
        INSERT INTO public.cron_execution_logs (status, queued_reminders, details, error_message)
        VALUES ('failed', v_queued_count, 'Vault secret service_role_key is missing', 'CRITICAL: Edge Function dispatch aborted because service_role_key is missing from vault.decrypted_secrets.');
        
        RAISE EXCEPTION 'CRITICAL: Supabase Vault secret "service_role_key" is missing. Edge Function cannot be dispatched.';
    END IF;

    -- 4. Invoke Edge Function via pg_net and monitor response ID
    -- Status logged as 'dispatched' (not 'success' for email delivery, because HTTP dispatch is asynchronous)
    BEGIN
        v_req_id := net.http_post(
            url := v_function_url,
            headers := jsonb_build_object(
                'Content-Type', 'application/json',
                'Authorization', 'Bearer ' || v_service_key
            ),
            body := jsonb_build_object(
                'triggered_by', 'pg_cron',
                'queued_reminders', v_queued_count,
                'executed_at', NOW()
            )
        );

        INSERT INTO public.cron_execution_logs (status, queued_reminders, http_request_id, details)
        VALUES ('dispatched', v_queued_count, v_req_id, 'Dispatched Edge Function via pg_net (Request ID: ' || v_req_id || ')');
    EXCEPTION WHEN OTHERS THEN
        INSERT INTO public.cron_execution_logs (status, queued_reminders, details, error_message)
        VALUES ('failed', v_queued_count, 'pg_net HTTP POST invocation failed', SQLERRM);
        RAISE WARNING 'net.http_post call failed: %', SQLERRM;
    END;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Permissions: Restrict execution strictly to service_role and postgres
REVOKE ALL ON FUNCTION public.invoke_process_reminders_edge_function() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.invoke_process_reminders_edge_function() TO service_role, postgres;

-- ==============================================================================
-- 6. PG_NET ASYNCHRONOUS HTTP RESPONSE SYNCHRONIZER
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.sync_cron_http_responses()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, net
AS $$
DECLARE
    v_updated INTEGER := 0;
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'net' AND table_name = '_http_response') THEN
        WITH responses AS (
            SELECT r.id AS req_id, r.status_code, r.content, r.error_msg
            FROM net._http_response r
        )
        UPDATE public.cron_execution_logs l
        SET status = (CASE WHEN resp.status_code = 200 THEN 'http_completed' ELSE 'http_failed' END),
            details = l.details || ' | HTTP Status: ' || resp.status_code,
            error_message = resp.error_msg
        FROM responses resp
        WHERE l.http_request_id = resp.req_id
          AND l.status = 'dispatched';

        GET DIAGNOSTICS v_updated = ROW_COUNT;
    END IF;
    RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_cron_http_responses() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_cron_http_responses() TO service_role, postgres;

-- ==============================================================================
-- 7. REPEATABLE & VERIFIED CRON SCHEDULE REGISTRATION (EVERY MINUTE)
-- ==============================================================================
DO $$
DECLARE
    v_job_id BIGINT;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
        RAISE EXCEPTION 'CRITICAL: pg_cron extension is not enabled or available in this PostgreSQL instance.';
    END IF;

    -- Remove existing schedule safely
    IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'dudex-auto-process-reminders') THEN
        PERFORM cron.unschedule('dudex-auto-process-reminders');
    END IF;

    -- Schedule per-minute automated reminder invocation
    v_job_id := cron.schedule(
        'dudex-auto-process-reminders',
        '* * * * *',
        $cron$
        SELECT public.invoke_process_reminders_edge_function();
        $cron$
    );

    IF v_job_id IS NULL THEN
        RAISE EXCEPTION 'CRITICAL: cron.schedule failed to register job "dudex-auto-process-reminders".';
    END IF;

    -- Strict verification: ensure the job is recorded in cron.job
    IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'dudex-auto-process-reminders') THEN
        RAISE EXCEPTION 'CRITICAL: Scheduled job "dudex-auto-process-reminders" could not be verified in cron.job table.';
    END IF;
END $$;
