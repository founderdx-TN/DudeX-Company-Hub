-- ==============================================================================
-- 15_cron_jobs_and_scheduled_tasks.sql
-- DudeX Innovations Company Hub - Production Database Architecture
-- Step 15: Background Automation, pg_cron Scheduling & pg_net Worker Invocation
-- ==============================================================================

-- 1. Asynchronous Edge Function Invocation Helper
CREATE OR REPLACE FUNCTION public.invoke_process_reminders_edge_function()
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_project_ref TEXT;
    v_anon_key TEXT;
    v_function_url TEXT;
    v_request_id BIGINT;
BEGIN
    -- 1. Try reading project ref from Vault or settings
    BEGIN
        SELECT decrypted_secret INTO v_project_ref
        FROM vault.decrypted_secrets
        WHERE name = 'project_ref'
        LIMIT 1;
    EXCEPTION
        WHEN OTHERS THEN
            v_project_ref := NULL;
    END;

    IF v_project_ref IS NULL OR v_project_ref = '' THEN
        v_project_ref := current_setting('app.settings.project_ref', true);
    END IF;

    -- 2. Try reading anon key
    BEGIN
        SELECT decrypted_secret INTO v_anon_key
        FROM vault.decrypted_secrets
        WHERE name = 'anon_key'
        LIMIT 1;
    EXCEPTION
        WHEN OTHERS THEN
            v_anon_key := NULL;
    END;

    -- If project ref is available, trigger Edge Function via pg_net
    IF v_project_ref IS NOT NULL AND v_project_ref <> '' THEN
        v_function_url := format('https://%s.supabase.co/functions/v1/process-reminders', v_project_ref);

        SELECT net.http_post(
            url := v_function_url,
            headers := jsonb_build_object(
                'Content-Type', 'application/json',
                'Authorization', 'Bearer ' || COALESCE(v_anon_key, '')
            ),
            body := jsonb_build_object(
                'triggered_at', NOW(),
                'source', 'pg_cron_scheduler'
            )
        ) INTO v_request_id;

        INSERT INTO public.cron_execution_logs (
            job_name,
            status,
            edge_function_response_id
        )
        VALUES (
            'dispatch-reminders-worker',
            'completed',
            v_request_id
        );

        RETURN v_request_id;
    ELSE
        -- Log graceful standby if remote edge function URL is not set
        INSERT INTO public.cron_execution_logs (
            job_name,
            status,
            error_message
        )
        VALUES (
            'dispatch-reminders-worker',
            'completed',
            'Standby mode: project_ref not configured. Reminders queued safely in outbox table.'
        );
        RETURN NULL;
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.invoke_process_reminders_edge_function() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.invoke_process_reminders_edge_function() TO service_role, postgres;

-- 2. Schedule Idempotent Cron Jobs via DO Block
DO $$
BEGIN
    -- Only configure if cron schema exists
    IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'cron') THEN
        -- Unschedule prior jobs if present
        BEGIN
            PERFORM cron.unschedule('queue-daily-reminders');
        EXCEPTION WHEN OTHERS THEN NULL;
        END;

        BEGIN
            PERFORM cron.unschedule('dispatch-reminders-worker');
        EXCEPTION WHEN OTHERS THEN NULL;
        END;

        -- Job 1: Queue daily reminders every day at 00:05 UTC (05:35 AM IST)
        PERFORM cron.schedule(
            'queue-daily-reminders',
            '5 0 * * *',
            'SELECT public.queue_due_subscription_reminders();'
        );

        -- Job 2: Process outbox deliveries every 10 minutes
        PERFORM cron.schedule(
            'dispatch-reminders-worker',
            '*/10 * * * *',
            'SELECT public.invoke_process_reminders_edge_function();'
        );

        RAISE NOTICE 'pg_cron jobs registered: "queue-daily-reminders" and "dispatch-reminders-worker".';
    ELSE
        RAISE NOTICE 'pg_cron extension not active in current database namespace. Skipping schedule step.';
    END IF;
END $$;

DO $$
BEGIN
    RAISE NOTICE 'Step 15 Completed: Cron jobs and asynchronous workers configured.';
END $$;
