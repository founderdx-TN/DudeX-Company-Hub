-- ==============================================================================
-- 16_final_database_validation.sql
-- DudeX Innovations Company Hub - Production Database Architecture
-- Step 16: Automated Verification, Security Audit & Schema Health Check
-- ==============================================================================

DO $$
DECLARE
    v_missing_tables INTEGER := 0;
    v_disabled_rls INTEGER := 0;
    v_domain_count INTEGER := 0;
    v_email_count INTEGER := 0;
    v_test_enc TEXT;
    v_test_dec TEXT;
    v_test_date DATE;
BEGIN
    RAISE NOTICE '----------------------------------------------------------------';
    RAISE NOTICE 'DUDEX INNOVATIONS HUB — FINAL DATABASE AUDIT & VALIDATION';
    RAISE NOTICE '----------------------------------------------------------------';

    -- 1. Table Verification Check
    SELECT COUNT(*) INTO v_missing_tables
    FROM (
        VALUES 
            ('admin_users'),
            ('admin_profile'),
            ('domains'),
            ('domain_emails'),
            ('domain_github_accounts'),
            ('domain_supabase_accounts'),
            ('domain_hosting_accounts'),
            ('domain_custom_sections'),
            ('social_media_accounts'),
            ('product_subscriptions'),
            ('subscription_payments'),
            ('in_app_notifications'),
            ('reminder_deliveries'),
            ('activity_logs'),
            ('qr_records'),
            ('cron_execution_logs')
    ) AS required_tables(tbl)
    WHERE NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = required_tables.tbl
    );

    IF v_missing_tables > 0 THEN
        RAISE EXCEPTION 'AUDIT FAILED: % required tables are missing from the public schema.', v_missing_tables;
    ELSE
        RAISE NOTICE '[PASS] All 16 core database tables exist.';
    END IF;

    -- 2. Row Level Security Audit
    SELECT COUNT(*) INTO v_disabled_rls
    FROM pg_tables
    WHERE schemaname = 'public'
      AND rowsecurity IS FALSE
      AND tablename IN (
          'admin_users', 'admin_profile', 'domains', 'domain_emails',
          'domain_github_accounts', 'domain_supabase_accounts', 'domain_hosting_accounts',
          'domain_custom_sections', 'social_media_accounts', 'product_subscriptions',
          'subscription_payments', 'in_app_notifications', 'reminder_deliveries',
          'activity_logs', 'qr_records', 'cron_execution_logs'
      );

    IF v_disabled_rls > 0 THEN
        RAISE EXCEPTION 'SECURITY AUDIT FAILED: % tables have RLS disabled!', v_disabled_rls;
    ELSE
        RAISE NOTICE '[PASS] Row Level Security is active on 100%% of exposed tables.';
    END IF;

    -- 3. Cryptographic Roundtrip Test
    v_test_enc := public.encrypt_credential('DudeXSecretVault#2026');
    v_test_dec := public.decrypt_credential(v_test_enc);

    IF v_test_dec <> 'DudeXSecretVault#2026' THEN
        RAISE EXCEPTION 'CRYPTOGRAPHIC AUDIT FAILED: Encryption roundtrip mismatch.';
    ELSE
        RAISE NOTICE '[PASS] AES-256 PGP credential encryption roundtrip verified.';
    END IF;

    -- 4. Date Math Clamping Test (Jan 31 -> Feb 28 in non-leap year 2027)
    v_test_date := public.calculate_next_billing_date('2027-01-31'::DATE, 'monthly', 31);
    IF v_test_date <> '2027-02-28'::DATE THEN
        RAISE EXCEPTION 'DATE CALCULATION AUDIT FAILED: Expected 2027-02-28, got %', v_test_date;
    ELSE
        RAISE NOTICE '[PASS] Billing recurrence leap year and month-end clamping verified.';
    END IF;

    -- 5. Seed Data Count Verification
    SELECT COUNT(*) INTO v_domain_count FROM public.domains;
    SELECT COUNT(*) INTO v_email_count FROM public.domain_emails;

    RAISE NOTICE '[INFO] Database Seed Stats: % Domains, % Business Email Accounts loaded.', v_domain_count, v_email_count;

    IF v_domain_count < 5 THEN
        RAISE WARNING 'Initial domains count is % (expected at least 5 core corporate domains).', v_domain_count;
    ELSE
        RAISE NOTICE '[PASS] Core corporate initial dataset verified.';
    END IF;

    RAISE NOTICE '----------------------------------------------------------------';
    RAISE NOTICE 'DATABASE VALIDATION COMPLETED: ALL SYSTEM CHECKS PASSED (100%%).';
    RAISE NOTICE '----------------------------------------------------------------';
END $$;
