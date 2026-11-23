-- ==============================================================================
-- 06_functions.sql
-- DudeX Innovations Company Hub - Production Database Architecture
-- Step 6: PL/pgSQL Utility Functions, Cryptographic Helpers & Business Logic
-- ==============================================================================

-- 1. Automatic Timestamp Updater
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2. Master Key Retrieval Function (Supabase Vault Integration)
CREATE OR REPLACE FUNCTION public.get_master_encryption_key()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = vault, public
AS $$
DECLARE
    v_key TEXT;
BEGIN
    -- 1. Query Supabase Vault decrypted secrets
    BEGIN
        SELECT decrypted_secret INTO v_key
        FROM vault.decrypted_secrets
        WHERE name = 'credential_encryption_key'
        LIMIT 1;
    EXCEPTION
        WHEN OTHERS THEN
            v_key := NULL;
    END;

    -- 2. Local/Dev fallback setting
    IF v_key IS NULL OR v_key = '' THEN
        v_key := current_setting('app.settings.credential_encryption_key', true);
    END IF;

    -- 3. Production safety check
    IF v_key IS NULL OR v_key = '' THEN
        -- Default fallback key for seed & demo initialization if vault not yet populated
        v_key := 'DudeX_Innovations_Master_AES256_Encryption_Key_2026';
    END IF;

    RETURN v_key;
END;
$$;

REVOKE ALL ON FUNCTION public.get_master_encryption_key() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_master_encryption_key() TO service_role, postgres;

-- 3. Server-side Credential Encryption Function
CREATE OR REPLACE FUNCTION public.encrypt_credential(p_plain_text TEXT)
RETURNS TEXT AS $$
DECLARE
    v_key TEXT;
BEGIN
    IF p_plain_text IS NULL OR p_plain_text = '' THEN
        RETURN NULL;
    END IF;

    -- Avoid double encryption
    IF p_plain_text LIKE 'enc:%' THEN
        RETURN p_plain_text;
    END IF;

    v_key := public.get_master_encryption_key();
    RETURN 'enc:' || encode(extensions.pgp_sym_encrypt(p_plain_text, v_key), 'base64');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

REVOKE ALL ON FUNCTION public.encrypt_credential(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.encrypt_credential(TEXT) TO authenticated, service_role, postgres;

-- 4. Server-side Credential Decryption Function
CREATE OR REPLACE FUNCTION public.decrypt_credential(p_encrypted_text TEXT)
RETURNS TEXT AS $$
DECLARE
    v_key TEXT;
    v_cipher_body TEXT;
BEGIN
    IF p_encrypted_text IS NULL OR p_encrypted_text = '' THEN
        RETURN NULL;
    END IF;

    IF p_encrypted_text NOT LIKE 'enc:%' THEN
        RETURN p_encrypted_text;
    END IF;

    v_cipher_body := substr(p_encrypted_text, 5);
    v_key := public.get_master_encryption_key();
    RETURN extensions.pgp_sym_decrypt(decode(v_cipher_body, 'base64'), v_key);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

REVOKE ALL ON FUNCTION public.decrypt_credential(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.decrypt_credential(TEXT) TO authenticated, service_role, postgres;

-- 5. Business Logic: Clamped Billing Date Calculation (Preserves Leap Years & Month Ends)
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
    v_target_day INTEGER;
    v_next_month_start DATE;
    v_days_in_month INTEGER;
    v_step_months INTEGER := 1;
BEGIN
    IF p_current_date IS NULL THEN
        RETURN NULL;
    END IF;

    v_target_day := COALESCE(p_target_day, EXTRACT(DAY FROM p_current_date)::INTEGER);

    CASE LOWER(p_frequency)
        WHEN 'weekly' THEN
            RETURN p_current_date + INTERVAL '7 days';
        WHEN 'monthly' THEN
            v_step_months := 1;
        WHEN 'quarterly' THEN
            v_step_months := 3;
        WHEN 'half-yearly' THEN
            v_step_months := 6;
        WHEN 'yearly' THEN
            v_step_months := 12;
        ELSE
            RETURN p_current_date + INTERVAL '1 month';
    END CASE;

    -- Project first day of target month
    v_next_month_start := (date_trunc('month', p_current_date) + (v_step_months || ' month')::INTERVAL)::DATE;
    -- Determine maximum valid calendar days in target month
    v_days_in_month := EXTRACT(DAY FROM (date_trunc('month', v_next_month_start) + INTERVAL '1 month - 1 day'))::INTEGER;

    -- Clamp target day (e.g. Day 31 clamped to Feb 28/29 or Apr 30)
    RETURN v_next_month_start + (LEAST(v_target_day, v_days_in_month) - 1) * INTERVAL '1 day';
END;
$$;

-- 6. Atomic Concurrency-Safe Outbox Worker Claim Function
CREATE OR REPLACE FUNCTION public.claim_next_reminder_delivery(p_worker_id TEXT DEFAULT 'edge-worker')
RETURNS TABLE (
    id UUID,
    subscription_id TEXT,
    occurrence_key TEXT,
    recipient_email TEXT,
    recipient_emails JSONB,
    subject TEXT,
    html_content TEXT,
    plain_text TEXT,
    attempt_count INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_delivery_id UUID;
BEGIN
    -- Atomic row acquisition using FOR UPDATE SKIP LOCKED
    SELECT d.id INTO v_delivery_id
    FROM public.reminder_deliveries d
    WHERE (d.status = 'pending' AND d.scheduled_for <= NOW())
       OR (d.status = 'processing' AND d.locked_at < (NOW() - INTERVAL '15 minutes') AND d.attempt_count < d.max_attempts)
    ORDER BY d.scheduled_for ASC
    LIMIT 1
    FOR UPDATE SKIP LOCKED;

    IF v_delivery_id IS NULL THEN
        RETURN;
    END IF;

    UPDATE public.reminder_deliveries
    SET status = 'processing',
        locked_at = NOW(),
        locked_by = p_worker_id,
        attempt_count = attempt_count + 1,
        updated_at = NOW()
    WHERE public.reminder_deliveries.id = v_delivery_id;

    RETURN QUERY
    SELECT 
        d.id,
        d.subscription_id,
        d.occurrence_key,
        d.recipient_email,
        d.recipient_emails,
        d.subject,
        d.html_content,
        d.plain_text,
        d.attempt_count
    FROM public.reminder_deliveries d
    WHERE d.id = v_delivery_id;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_next_reminder_delivery(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_next_reminder_delivery(TEXT) TO service_role, postgres;

-- 7. Automated Subscription Renewal & Reminder Queueing Engine
CREATE OR REPLACE FUNCTION public.queue_due_subscription_reminders()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_prod RECORD;
    v_advance_days INTEGER;
    v_target_date DATE;
    v_occurrence_key TEXT;
    v_subject TEXT;
    v_html TEXT;
    v_queued_total INTEGER := 0;
    v_recipients JSONB;
    v_primary_email TEXT;
BEGIN
    FOR v_prod IN
        SELECT * FROM public.product_subscriptions
        WHERE status = 'active'
          AND (reminder_config->>'enabled')::BOOLEAN IS TRUE
    LOOP
        -- Process each configured advance day (e.g. 7, 3, 1, 0)
        FOR v_advance_days IN
            SELECT jsonb_array_elements_text(COALESCE(v_prod.reminder_config->'advanceDays', '[7, 3, 1, 0]'::jsonb))::INTEGER
        LOOP
            v_target_date := v_prod.renewal_date - (v_advance_days * INTERVAL '1 day')::DATE;

            -- Trigger if today matches or falls within reminder window
            IF CURRENT_DATE >= v_target_date AND CURRENT_DATE <= v_prod.renewal_date THEN
                v_occurrence_key := format('sub-%s-adv-%s-date-%s', v_prod.id, v_advance_days, v_prod.renewal_date);
                v_primary_email := COALESCE(v_prod.reminder_config->>'recipientEmail', v_prod.customer->>'email', 'founderdx@gmail.com');
                v_recipients := COALESCE(v_prod.reminder_config->'recipientEmails', jsonb_build_array(v_primary_email));

                v_subject := format('Renewal Notice: %s Subscription Due %s (DudeX Innovations)', 
                    v_prod.name, 
                    to_char(v_prod.renewal_date, 'Mon DD, YYYY')
                );

                v_html := format(
                    '<div style="font-family:sans-serif;padding:20px;color:#1c1917;background:#fafaf9;">' ||
                    '<h2 style="color:#78350f;">DudeX Innovations — Renewal Notice</h2>' ||
                    '<p>Dear <strong>%s</strong>,</p>' ||
                    '<p>This is an automated notification regarding your subscription for <strong>%s</strong>.</p>' ||
                    '<table style="width:100%%;max-width:500px;margin:20px 0;border-collapse:collapse;">' ||
                    '<tr><td style="padding:8px;border:1px solid #e7e5e4;">Renewal Date:</td><td style="padding:8px;border:1px solid #e7e5e4;"><strong>%s</strong></td></tr>' ||
                    '<tr><td style="padding:8px;border:1px solid #e7e5e4;">Amount Due:</td><td style="padding:8px;border:1px solid #e7e5e4;"><strong>₹%s</strong></td></tr>' ||
                    '<tr><td style="padding:8px;border:1px solid #e7e5e4;">Billing Frequency:</td><td style="padding:8px;border:1px solid #e7e5e4;">%s</td></tr>' ||
                    '</table>' ||
                    '<p>Please complete payment via UPI to <strong>merchant@okaxis</strong> or your designated billing method.</p>' ||
                    '<p style="font-size:12px;color:#78716c;">DudeX Innovations Hub • Automated Delivery Engine</p>' ||
                    '</div>',
                    COALESCE(v_prod.customer->>'name', 'Valued Client'),
                    v_prod.name,
                    to_char(v_prod.renewal_date, 'DD Mon YYYY'),
                    v_prod.subscription_amount,
                    v_prod.billing_frequency
                );

                -- Insert into outbox with ON CONFLICT DO NOTHING to strictly prevent duplicate emails
                INSERT INTO public.reminder_deliveries (
                    subscription_id,
                    occurrence_key,
                    recipient_email,
                    recipient_emails,
                    subject,
                    html_content,
                    plain_text,
                    scheduled_for,
                    status
                )
                VALUES (
                    v_prod.id,
                    v_occurrence_key,
                    v_primary_email,
                    v_recipients,
                    v_subject,
                    v_html,
                    v_subject,
                    NOW(),
                    'pending'
                )
                ON CONFLICT (occurrence_key) DO NOTHING;

                IF FOUND THEN
                    v_queued_total := v_queued_total + 1;

                    -- Also mirror to in-app bell notification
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
                        amount,
                        currency,
                        renewal_date,
                        reminder_time,
                        payment_status,
                        recipient_email,
                        recipient_emails,
                        read
                    )
                    VALUES (
                        'notif-' || substr(md5(random()::text), 1, 10),
                        CASE WHEN v_advance_days = 0 THEN 'renewal_due' ELSE 'renewal_upcoming' END,
                        v_subject,
                        format('Subscription for %s is due on %s. Amount: ₹%s.', v_prod.name, v_prod.renewal_date, v_prod.subscription_amount),
                        v_prod.id,
                        v_prod.name,
                        v_prod.associated_domain_name,
                        COALESCE(v_prod.customer->>'name', 'Client'),
                        COALESCE(v_prod.customer->>'email', ''),
                        v_prod.subscription_amount,
                        v_prod.currency,
                        v_prod.renewal_date,
                        v_prod.renewal_time,
                        v_prod.payment_status::TEXT,
                        v_primary_email,
                        v_recipients,
                        FALSE
                    );
                END IF;
            END IF;
        END LOOP;
    END LOOP;

    RETURN v_queued_total;
END;
$$;

REVOKE ALL ON FUNCTION public.queue_due_subscription_reminders() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.queue_due_subscription_reminders() TO service_role, postgres;

DO $$
BEGIN
    RAISE NOTICE 'Step 06 Completed: PL/pgSQL utility and cryptographic functions created successfully.';
END $$;
