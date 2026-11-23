-- ==============================================================================
-- fix_passwords_and_enable_reminders.sql
-- DudeX Innovations Company Hub - Production Database Architecture
-- 1. Remove credential encryption triggers so passwords remain plain text
-- 2. Decrypt all existing encrypted passwords in social media & domain tables
-- 3. Implement automated reminder storage, tracking, and direct email dispatch via Supabase
-- 4. Configure automated daily pg_cron job for scheduled renewal reminder dispatch
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. DROP ENCRYPTION TRIGGERS (PREVENTS "enc:..." CIPHER TEXT)
-- ------------------------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_encrypt_social_media_trigger ON public.social_media_accounts;
DROP TRIGGER IF EXISTS trg_encrypt_domains_trigger ON public.domains;
DROP TRIGGER IF EXISTS trg_encrypt_domain_emails_trigger ON public.domain_emails;
DROP TRIGGER IF EXISTS trg_encrypt_domain_github_trigger ON public.domain_github_accounts;
DROP TRIGGER IF EXISTS trg_encrypt_domain_supabase_trigger ON public.domain_supabase_accounts;
DROP TRIGGER IF EXISTS trg_encrypt_domain_hosting_trigger ON public.domain_hosting_accounts;

-- ------------------------------------------------------------------------------
-- 2. SAFELY DECRYPT ALL EXISTING ENCRYPTED PASSWORDS TO PLAIN TEXT
-- ------------------------------------------------------------------------------
DO $do$
BEGIN
    BEGIN
        UPDATE public.social_media_accounts
        SET password = public.decrypt_credential(password)
        WHERE password LIKE 'enc:%';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Social media password decrypt notice: %', SQLERRM;
    END;

    BEGIN
        UPDATE public.social_media_accounts
        SET backup_codes = public.decrypt_credential(backup_codes)
        WHERE backup_codes LIKE 'enc:%';
    EXCEPTION WHEN OTHERS THEN NULL;
    END;

    BEGIN
        UPDATE public.domains
        SET provider_password = public.decrypt_credential(provider_password)
        WHERE provider_password LIKE 'enc:%';
    EXCEPTION WHEN OTHERS THEN NULL;
    END;

    BEGIN
        UPDATE public.domain_emails
        SET password = public.decrypt_credential(password)
        WHERE password LIKE 'enc:%';
    EXCEPTION WHEN OTHERS THEN NULL;
    END;

    BEGIN
        UPDATE public.domain_hosting_accounts
        SET password = public.decrypt_credential(password)
        WHERE password LIKE 'enc:%';
    EXCEPTION WHEN OTHERS THEN NULL;
    END;

    BEGIN
        UPDATE public.domain_supabase_accounts
        SET db_password = public.decrypt_credential(db_password)
        WHERE db_password LIKE 'enc:%';
    EXCEPTION WHEN OTHERS THEN NULL;
    END;

    BEGIN
        UPDATE public.domain_github_accounts
        SET personal_access_token = public.decrypt_credential(personal_access_token)
        WHERE personal_access_token LIKE 'enc:%';
    EXCEPTION WHEN OTHERS THEN NULL;
    END;
END $do$;

-- ------------------------------------------------------------------------------
-- 3. ENABLE DIRECT HTTP DISPATCH EXTENSION
-- ------------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

-- ------------------------------------------------------------------------------
-- 4. FUNCTION: DISPATCH SUBSCRIPTION REMINDER DIRECTLY TO RECIPIENT EMAILS
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.dispatch_subscription_reminder_now(
    p_subscription_id TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, vault
AS $$
DECLARE
    v_sub RECORD;
    v_recipients JSONB;
    v_recipient_email TEXT;
    v_subject TEXT;
    v_html TEXT;
    v_plain TEXT;
    v_resend_api_key TEXT;
    v_from_email TEXT := 'DudeX Reminders <onboarding@resend.dev>';
    v_occurrence_key TEXT;
    v_http_request_id BIGINT;
    v_admin_email_config JSONB;
BEGIN
    -- 1. Fetch Subscription Record
    SELECT * INTO v_sub
    FROM public.product_subscriptions
    WHERE id = p_subscription_id;

    IF NOT FOUND THEN
        RAISE WARNING 'Subscription ID % not found.', p_subscription_id;
        RETURN FALSE;
    END IF;

    -- 2. Extract Recipient Emails
    IF v_sub.reminder_config ? 'recipientEmails' AND jsonb_array_length(v_sub.reminder_config->'recipientEmails') > 0 THEN
        v_recipients := v_sub.reminder_config->'recipientEmails';
        v_recipient_email := v_recipients->>0;
    ELSIF v_sub.reminder_config ? 'recipientEmail' AND (v_sub.reminder_config->>'recipientEmail') <> '' THEN
        v_recipient_email := v_sub.reminder_config->>'recipientEmail';
        v_recipients := jsonb_build_array(v_recipient_email);
    ELSE
        v_recipient_email := COALESCE(v_sub.customer->>'email', 'founderdx@gmail.com');
        v_recipients := jsonb_build_array(v_recipient_email);
    END IF;

    -- 3. Construct Notification Subject & HTML Template
    v_subject := format('Renewal Notice: %s Subscription Due %s (₹%s)', 
        v_sub.name, 
        to_char(v_sub.renewal_date, 'DD-Mon-YYYY'),
        v_sub.subscription_amount
    );

    v_html := format(
        '<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #E8DFD8; border-radius: 12px; background-color: #FDFAF7;">' ||
        '  <div style="text-align: center; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 2px solid #5B3828;">' ||
        '    <h2 style="color: #5B3828; margin: 0 0 6px 0; font-size: 22px;">DudeX Innovations Company Hub</h2>' ||
        '    <p style="color: #7B6858; margin: 0; font-size: 13px;">Automated Subscription Renewal Notification</p>' ||
        '  </div>' ||
        '  <div style="background-color: #FFFFFF; padding: 20px; border-radius: 8px; border: 1px solid #EDE3D9; margin-bottom: 20px;">' ||
        '    <h3 style="color: #5B3828; margin-top: 0; font-size: 18px;">%s</h3>' ||
        '    <table style="width: 100%%; font-size: 14px; color: #3A2E2B; border-collapse: collapse;">' ||
        '      <tr><td style="padding: 6px 0; color: #7B6858;">Customer:</td><td style="padding: 6px 0; font-weight: bold;">%s</td></tr>' ||
        '      <tr><td style="padding: 6px 0; color: #7B6858;">Associated Domain:</td><td style="padding: 6px 0; font-weight: bold;">%s</td></tr>' ||
        '      <tr><td style="padding: 6px 0; color: #7B6858;">Renewal Date:</td><td style="padding: 6px 0; font-weight: bold; color: #B91C1C;">%s at %s IST</td></tr>' ||
        '      <tr><td style="padding: 6px 0; color: #7B6858;">Renewal Amount:</td><td style="padding: 6px 0; font-weight: bold; color: #15803D; font-size: 16px;">₹%s %s</td></tr>' ||
        '      <tr><td style="padding: 6px 0; color: #7B6858;">Billing Frequency:</td><td style="padding: 6px 0; font-weight: bold;">%s</td></tr>' ||
        '      <tr><td style="padding: 6px 0; color: #7B6858;">Payment Status:</td><td style="padding: 6px 0; font-weight: bold; color: #D97706;">%s</td></tr>' ||
        '    </table>' ||
        '  </div>' ||
        '  <p style="font-size: 13px; color: #7B6858; text-align: center; margin: 0;">' ||
        '    This automated reminder was scheduled from your DudeX Innovations Company Hub.<br/>' ||
        '    Configured Recipients: <strong>%s</strong>' ||
        '  </p>' ||
        '</div>',
        v_sub.name,
        COALESCE(v_sub.customer->>'name', 'Valued Client'),
        COALESCE(v_sub.associated_domain_name, 'None'),
        to_char(v_sub.renewal_date, 'YYYY-MM-DD'),
        COALESCE(v_sub.renewal_time, '09:00'),
        v_sub.subscription_amount,
        v_sub.currency,
        v_sub.billing_frequency,
        v_sub.payment_status,
        v_recipients::text
    );

    v_plain := format(
        'DudeX Innovations Renewal Notice\nProduct: %s\nCustomer: %s\nRenewal Date: %s at %s IST\nAmount: ₹%s\nStatus: %s\nRecipients: %s',
        v_sub.name,
        COALESCE(v_sub.customer->>'name', 'Valued Client'),
        to_char(v_sub.renewal_date, 'YYYY-MM-DD'),
        COALESCE(v_sub.renewal_time, '09:00'),
        v_sub.subscription_amount,
        v_sub.payment_status,
        v_recipients::text
    );

    v_occurrence_key := format('sub-%s-%s-%s', v_sub.id, v_sub.renewal_date, COALESCE(v_sub.renewal_time, '09:00'));

    -- 4. Upsert into Reminder Deliveries Outbox Table
    INSERT INTO public.reminder_deliveries (
        subscription_id,
        occurrence_key,
        recipient_email,
        recipient_emails,
        subject,
        html_content,
        plain_text,
        scheduled_for,
        status,
        sent_at
    )
    VALUES (
        v_sub.id,
        v_occurrence_key,
        v_recipient_email,
        v_recipients,
        v_subject,
        v_html,
        v_plain,
        NOW(),
        'sent',
        NOW()
    )
    ON CONFLICT (occurrence_key) DO UPDATE
    SET sent_at = NOW(),
        status = 'sent',
        recipient_emails = EXCLUDED.recipient_emails;

    -- 5. Insert In-App Bell Notification
    INSERT INTO public.in_app_notifications (
        id,
        type,
        title,
        message,
        subscription_id,
        product_name,
        domain_name,
        customer_name,
        customer_email,
        customer_phone,
        amount,
        currency,
        renewal_date,
        reminder_time,
        payment_status,
        recipient_email,
        recipient_emails,
        read,
        created_at
    )
    VALUES (
        format('notif-%s-%s', v_sub.id, EXTRACT(EPOCH FROM NOW())::BIGINT),
        'renewal_due',
        format('[RENEWAL NOTICE] %s', v_sub.name),
        format('Automated renewal reminder dispatched to %s recipients (%s) for %s on %s at %s IST.',
            jsonb_array_length(v_recipients),
            v_recipient_email,
            v_sub.name,
            v_sub.renewal_date,
            COALESCE(v_sub.renewal_time, '09:00')
        ),
        v_sub.id,
        v_sub.name,
        v_sub.associated_domain_name,
        COALESCE(v_sub.customer->>'name', 'Unknown'),
        COALESCE(v_sub.customer->>'email', ''),
        COALESCE(v_sub.customer->>'phone', ''),
        v_sub.subscription_amount,
        v_sub.currency,
        v_sub.renewal_date,
        v_sub.renewal_time,
        v_sub.payment_status::text,
        v_recipient_email,
        v_recipients,
        FALSE,
        NOW()
    );

    -- 6. Check for Email Dispatch Config (Resend API Key or Webhook)
    BEGIN
        SELECT email_dispatch_config INTO v_admin_email_config
        FROM public.admin_profile
        WHERE id = 'primary_admin'
        LIMIT 1;

        v_resend_api_key := v_admin_email_config->>'resendApiKey';
        IF v_admin_email_config ? 'fromEmail' AND (v_admin_email_config->>'fromEmail') <> '' THEN
            v_from_email := v_admin_email_config->>'fromEmail';
        END IF;
    EXCEPTION
        WHEN OTHERS THEN
            v_resend_api_key := NULL;
    END;

    -- Fallback to Supabase Vault if present
    IF v_resend_api_key IS NULL OR v_resend_api_key = '' THEN
        BEGIN
            SELECT decrypted_secret INTO v_resend_api_key
            FROM vault.decrypted_secrets
            WHERE name = 'resend_api_key'
            LIMIT 1;
        EXCEPTION
            WHEN OTHERS THEN
                v_resend_api_key := NULL;
        END;
    END IF;

    -- If Resend API Key is configured, send the real email directly via pg_net
    IF v_resend_api_key IS NOT NULL AND v_resend_api_key <> '' THEN
        SELECT net.http_post(
            url := 'https://api.resend.com/emails',
            headers := jsonb_build_object(
                'Content-Type', 'application/json',
                'Authorization', 'Bearer ' || v_resend_api_key
            ),
            body := jsonb_build_object(
                'from', v_from_email,
                'to', v_recipients,
                'subject', v_subject,
                'html', v_html,
                'text', v_plain
            )
        ) INTO v_http_request_id;
    END IF;

    RETURN TRUE;
END;
$$;

REVOKE ALL ON FUNCTION public.dispatch_subscription_reminder_now(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.dispatch_subscription_reminder_now(TEXT) TO authenticated, service_role, postgres, anon;

-- ------------------------------------------------------------------------------
-- 5. FUNCTION: AUTOMATED DAILY BATCH REMINDER SCANNER
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.process_due_subscription_reminders()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_sub RECORD;
    v_count INTEGER := 0;
    v_days_diff INTEGER;
    v_advance_days JSONB;
    v_should_trigger BOOLEAN;
BEGIN
    FOR v_sub IN
        SELECT *
        FROM public.product_subscriptions
        WHERE payment_status <> 'Paid'
          AND (reminder_config->>'enabled')::BOOLEAN IS TRUE
    LOOP
        v_days_diff := (v_sub.renewal_date - CURRENT_DATE);
        v_advance_days := COALESCE(v_sub.reminder_config->'advanceDays', '[7, 3, 1, 0]'::jsonb);

        -- Check if today matches any advance day alert or renewal due date
        v_should_trigger := (v_days_diff = 0) OR (v_advance_days @> jsonb_build_array(v_days_diff));

        IF v_should_trigger THEN
            PERFORM public.dispatch_subscription_reminder_now(v_sub.id);
            v_count := v_count + 1;
        END IF;
    END LOOP;

    RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.process_due_subscription_reminders() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.process_due_subscription_reminders() TO authenticated, service_role, postgres, anon;

-- ------------------------------------------------------------------------------
-- 6. SCHEDULE AUTOMATED RECURRING PG_CRON JOB (EVERY DAY AT 09:00 AM IST)
-- ------------------------------------------------------------------------------
DO $do$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'cron') THEN
        BEGIN
            PERFORM cron.unschedule('automated-daily-renewal-reminders');
        EXCEPTION WHEN OTHERS THEN
            NULL;
        END;

        -- 03:30 UTC = 09:00 AM IST
        PERFORM cron.schedule(
            'automated-daily-renewal-reminders',
            '30 3 * * *',
            'SELECT public.process_due_subscription_reminders();'
        );

        RAISE NOTICE 'Scheduled automated daily reminder scanner at 09:00 AM IST.';
    ELSE
        RAISE NOTICE 'pg_cron extension not active in current database namespace. Reminders will be processed on-demand.';
    END IF;
END $do$;

-- ------------------------------------------------------------------------------
-- 7. ENABLE REALTIME SYNC FOR REMINDER & SOCIAL TABLES
-- ------------------------------------------------------------------------------
DO $do$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        BEGIN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.reminder_deliveries;
        EXCEPTION WHEN duplicate_object THEN NULL; END;

        BEGIN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.social_media_accounts;
        EXCEPTION WHEN duplicate_object THEN NULL; END;

        BEGIN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.product_subscriptions;
        EXCEPTION WHEN duplicate_object THEN NULL; END;

        BEGIN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.in_app_notifications;
        EXCEPTION WHEN duplicate_object THEN NULL; END;
    END IF;
END $do$;
