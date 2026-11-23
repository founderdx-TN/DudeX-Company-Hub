-- ==============================================================================
-- 13_views_and_rpc.sql
-- DudeX Innovations Company Hub - Production Database Architecture
-- Step 13: High-Level Analytics Views & Atomic RPC Functions
-- ==============================================================================

-- 1. Security-Invoker View: Consolidated Domain Technical Portfolio
CREATE OR REPLACE VIEW public.v_domain_overview
WITH (security_invoker = true)
AS
SELECT 
    d.id AS domain_id,
    d.project_name,
    d.domain_name,
    d.status,
    d.renewal_date,
    COUNT(DISTINCT e.id) AS email_accounts_count,
    COUNT(DISTINCT g.id) AS github_accounts_count,
    COUNT(DISTINCT s.id) AS supabase_accounts_count,
    COUNT(DISTINCT h.id) AS hosting_accounts_count,
    COUNT(DISTINCT c.id) AS custom_sections_count
FROM public.domains d
LEFT JOIN public.domain_emails e ON e.domain_id = d.id
LEFT JOIN public.domain_github_accounts g ON g.domain_id = d.id
LEFT JOIN public.domain_supabase_accounts s ON s.domain_id = d.id
LEFT JOIN public.domain_hosting_accounts h ON h.domain_id = d.id
LEFT JOIN public.domain_custom_sections c ON c.domain_id = d.id
GROUP BY d.id, d.project_name, d.domain_name, d.status, d.renewal_date;

-- 2. Security-Invoker View: 30-Day Due Renewals Financial Projection
CREATE OR REPLACE VIEW public.v_due_renewals_summary
WITH (security_invoker = true)
AS
SELECT 
    p.id AS subscription_id,
    p.name AS product_name,
    p.customer->>'name' AS customer_name,
    p.customer->>'email' AS customer_email,
    p.renewal_date,
    (p.renewal_date - CURRENT_DATE) AS days_until_renewal,
    p.subscription_amount,
    p.currency,
    p.payment_status
FROM public.product_subscriptions p
WHERE p.status = 'active'
  AND p.renewal_date <= (CURRENT_DATE + INTERVAL '30 days')
ORDER BY p.renewal_date ASC;

-- 3. Secure Admin Credential Revealer RPC
CREATE OR REPLACE FUNCTION public.reveal_credential(
    p_table_name TEXT,
    p_record_id TEXT,
    p_field_name TEXT
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_cipher TEXT;
    v_query TEXT;
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Access Denied: Only authenticated administrators can reveal credentials.';
    END IF;

    -- Strict whitelist of allowed tables and fields
    IF NOT (
        (p_table_name = 'domains' AND p_field_name = 'provider_password') OR
        (p_table_name = 'domain_emails' AND p_field_name = 'password') OR
        (p_table_name = 'domain_github_accounts' AND p_field_name = 'password_or_secret') OR
        (p_table_name = 'domain_supabase_accounts' AND p_field_name IN ('password', 'service_role_key')) OR
        (p_table_name = 'domain_hosting_accounts' AND p_field_name = 'password') OR
        (p_table_name = 'social_media_accounts' AND p_field_name IN ('password', 'backup_codes'))
    ) THEN
        RAISE EXCEPTION 'Invalid parameters: Target table or field is not an authorized credential attribute.';
    END IF;

    v_query := format('SELECT %I FROM public.%I WHERE id = $1 LIMIT 1', p_field_name, p_table_name);
    EXECUTE v_query INTO v_cipher USING p_record_id;

    IF v_cipher IS NULL OR v_cipher = '' THEN
        RETURN NULL;
    END IF;

    -- Audit log access
    INSERT INTO public.activity_logs (
        action,
        entity_type,
        entity_name,
        details,
        performed_by
    )
    VALUES (
        'REVEAL_CREDENTIAL',
        'auth',
        p_table_name,
        format('Field "%s" revealed for record %s', p_field_name, p_record_id),
        auth.uid()
    );

    RETURN public.decrypt_credential(v_cipher);
END;
$$;

REVOKE ALL ON FUNCTION public.reveal_credential(TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reveal_credential(TEXT, TEXT, TEXT) TO authenticated, service_role, postgres;

-- 4. Atomic Payment Recording & Automated Billing Advance RPC
CREATE OR REPLACE FUNCTION public.record_subscription_payment(
    p_subscription_id TEXT,
    p_amount NUMERIC,
    p_method TEXT DEFAULT 'UPI',
    p_ref TEXT DEFAULT NULL,
    p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_prod RECORD;
    v_payment_id TEXT;
    v_next_date DATE;
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Access Denied: Only authenticated administrators can record payments.';
    END IF;

    SELECT * INTO v_prod
    FROM public.product_subscriptions
    WHERE id = p_subscription_id
    FOR UPDATE;

    IF v_prod.id IS NULL THEN
        RAISE EXCEPTION 'Subscription with ID % not found.', p_subscription_id;
    END IF;

    v_payment_id := 'pay-' || substr(md5(random()::text), 1, 10);

    -- 1. Insert payment record
    INSERT INTO public.subscription_payments (
        id,
        subscription_id,
        product_name,
        amount_due,
        amount_received,
        payment_date,
        payment_method,
        transaction_reference,
        notes,
        status
    )
    VALUES (
        v_payment_id,
        p_subscription_id,
        v_prod.name,
        v_prod.subscription_amount,
        p_amount,
        CURRENT_DATE,
        p_method::public.payment_method_enum,
        p_ref,
        p_notes,
        'Paid'
    );

    -- 2. Compute advanced renewal date
    v_next_date := public.calculate_next_billing_date(
        v_prod.renewal_date,
        v_prod.billing_frequency::TEXT,
        v_prod.renewal_day
    );

    -- 3. Update subscription status and renewal date
    UPDATE public.product_subscriptions
    SET renewal_date = v_next_date,
        payment_status = 'Paid',
        updated_at = NOW()
    WHERE id = p_subscription_id;

    -- 4. Audit Log
    INSERT INTO public.activity_logs (
        action,
        entity_type,
        entity_name,
        details,
        performed_by
    )
    VALUES (
        'RECORD_PAYMENT',
        'payment',
        v_prod.name,
        format('Payment of ₹%s recorded via %s. Advanced renewal date to %s.', p_amount, p_method, v_next_date),
        auth.uid()
    );

    RETURN jsonb_build_object(
        'paymentId', v_payment_id,
        'previousRenewalDate', v_prod.renewal_date,
        'nextRenewalDate', v_next_date,
        'amountReceived', p_amount,
        'status', 'Paid'
    );
END;
$$;

REVOKE ALL ON FUNCTION public.record_subscription_payment(TEXT, NUMERIC, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_subscription_payment(TEXT, NUMERIC, TEXT, TEXT, TEXT) TO authenticated, service_role, postgres;

DO $$
BEGIN
    RAISE NOTICE 'Step 13 Completed: Views and RPC functions created successfully.';
END $$;
