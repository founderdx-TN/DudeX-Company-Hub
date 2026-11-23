-- ==============================================================================
-- DUDEX INNOVATIONS COMPANY HUB — FULL POSTGRESQL DATABASE SCHEMA
-- Migration: 20261118000001_initial_schema.sql (FINAL PRODUCTION AUDIT REVISION)
-- ==============================================================================

-- 1. Enable Required Security & Cryptographic Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Utility: Automatic updated_at Trigger Function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ==============================================================================
-- 3. ADMINISTRATOR AUTHORIZATION MODEL (NON-RECURSIVE SECURITY DEFINER HELPERS)
-- ==============================================================================

-- Explicit Administrator Mapping Table linked to auth.users
CREATE TABLE IF NOT EXISTS public.admin_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    auth_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'super_admin' CHECK (role IN ('super_admin', 'admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_admin_users_auth_id UNIQUE (auth_user_id),
    CONSTRAINT uq_admin_users_email UNIQUE (email)
);

CREATE TRIGGER set_admin_users_updated_at
BEFORE UPDATE ON public.admin_users
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Dedicated Super Administrator Helper Function (Eliminates RLS recursion)
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
STABLE
AS $$
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN FALSE;
    END IF;

    RETURN EXISTS (
        SELECT 1 FROM public.admin_users a
        WHERE a.auth_user_id = auth.uid()
          AND a.role = 'super_admin'
    );
END;
$$;

REVOKE ALL ON FUNCTION public.is_super_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated, service_role, postgres;

-- Standard Administrator Helper Function
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
STABLE
AS $$
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN FALSE;
    END IF;

    RETURN EXISTS (
        SELECT 1 FROM public.admin_users a
        WHERE a.auth_user_id = auth.uid()
          AND a.role IN ('super_admin', 'admin')
    );
END;
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role, postgres;

-- ==============================================================================
-- 4. REAL SERVER-SIDE CREDENTIAL ENCRYPTION & DECRYPTION (PGCRYPTO & VAULT)
-- ==============================================================================

-- Internal helper: Fetches master encryption key from Supabase Vault or server config
-- Execution strictly revoked from PUBLIC, anon, and authenticated
CREATE OR REPLACE FUNCTION public.get_master_encryption_key()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = vault, public
AS $$
DECLARE
    v_key TEXT;
BEGIN
    -- 1. Attempt retrieval from Supabase Vault
    BEGIN
        SELECT decrypted_secret INTO v_key
        FROM vault.decrypted_secrets
        WHERE name = 'credential_encryption_key'
        LIMIT 1;
    EXCEPTION
        WHEN OTHERS THEN
            v_key := NULL;
    END;

    -- 2. Fallback to server setting if vault secret not yet configured in local test environments
    IF v_key IS NULL OR v_key = '' THEN
        v_key := current_setting('app.settings.credential_encryption_key', true);
    END IF;

    -- 3. Fail visibly if key is not provisioned
    IF v_key IS NULL OR v_key = '' THEN
        RAISE EXCEPTION 'Configuration Error: Master credential encryption key is missing. Provision "credential_encryption_key" in Supabase Vault (vault.secrets).';
    END IF;

    RETURN v_key;
END;
$$;

REVOKE ALL ON FUNCTION public.get_master_encryption_key() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_master_encryption_key() TO service_role, postgres;

-- Server-side Encryption Function: Caller supplies plain text only, never the key
CREATE OR REPLACE FUNCTION public.encrypt_credential(p_plain_text TEXT)
RETURNS TEXT AS $$
DECLARE
    v_key TEXT;
BEGIN
    IF p_plain_text IS NULL OR p_plain_text = '' THEN
        RETURN NULL;
    END IF;

    -- Avoid double-encryption if already encrypted with our standard prefix
    IF p_plain_text LIKE 'enc:%' THEN
        RETURN p_plain_text;
    END IF;

    -- Restrict encryption strictly to authenticated administrators or privileged database roles
    IF NOT (public.is_admin() OR current_user IN ('postgres', 'service_role')) THEN
        RAISE EXCEPTION 'Access Denied: Only authenticated company administrators can encrypt credentials.';
    END IF;

    v_key := public.get_master_encryption_key();
    RETURN 'enc:' || encode(pgp_sym_encrypt(p_plain_text, v_key), 'base64');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

REVOKE ALL ON FUNCTION public.encrypt_credential(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.encrypt_credential(TEXT) TO authenticated, service_role, postgres;

-- Server-side Decryption Function: Caller supplies ciphertext only, never the key
CREATE OR REPLACE FUNCTION public.decrypt_credential(p_encrypted_text TEXT)
RETURNS TEXT AS $$
DECLARE
    v_key TEXT;
    v_cipher_body TEXT;
BEGIN
    IF p_encrypted_text IS NULL OR p_encrypted_text = '' THEN
        RETURN NULL;
    END IF;

    -- If not marked with encryption prefix, return as-is
    IF p_encrypted_text NOT LIKE 'enc:%' THEN
        RETURN p_encrypted_text;
    END IF;

    -- Restrict decryption strictly to authenticated administrators or privileged database roles
    IF NOT (public.is_admin() OR current_user IN ('postgres', 'service_role')) THEN
        RAISE EXCEPTION 'Access Denied: Only authenticated company administrators can decrypt sensitive credentials.';
    END IF;

    v_cipher_body := substr(p_encrypted_text, 5); -- Strip 'enc:' prefix
    v_key := public.get_master_encryption_key();
    RETURN pgp_sym_decrypt(decode(v_cipher_body, 'base64'), v_key);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

REVOKE ALL ON FUNCTION public.decrypt_credential(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.decrypt_credential(TEXT) TO authenticated, service_role, postgres;

-- Secure Credential Revealer RPC (Admin-only field on-demand reveal)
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

    RETURN public.decrypt_credential(v_cipher);
END;
$$;

REVOKE ALL ON FUNCTION public.reveal_credential(TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reveal_credential(TEXT, TEXT, TEXT) TO authenticated, service_role, postgres;

-- ==============================================================================
-- TABLE 1: DOMAINS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.domains (
    id TEXT PRIMARY KEY DEFAULT ('dom-' || substr(md5(random()::text), 1, 10)),
    project_name TEXT NOT NULL,
    business_name TEXT,
    domain_name TEXT NOT NULL UNIQUE,
    domain_provider TEXT NOT NULL,
    custom_provider_name TEXT,
    purchase_email TEXT NOT NULL,
    purchase_date DATE,
    expiry_date DATE,
    renewal_date DATE,
    purchase_amount NUMERIC(12, 2) DEFAULT 0,
    currency TEXT DEFAULT 'INR',
    auto_renew BOOLEAN DEFAULT FALSE,
    provider_username TEXT,
    provider_password TEXT, -- Automatically encrypted via trigger
    login_url TEXT,
    notes TEXT,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expiring_soon', 'expired', 'needs_verification')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER set_domains_updated_at
BEFORE UPDATE ON public.domains
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_domains_status ON public.domains(status);
CREATE INDEX IF NOT EXISTS idx_domains_renewal_date ON public.domains(renewal_date);

-- Automated Encryption Trigger for Domains
CREATE OR REPLACE FUNCTION public.trg_encrypt_domains()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.provider_password IS NOT NULL AND NEW.provider_password <> '' AND NEW.provider_password NOT LIKE 'enc:%' THEN
        NEW.provider_password := public.encrypt_credential(NEW.provider_password);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_encrypt_domains_trigger ON public.domains;
CREATE TRIGGER trg_encrypt_domains_trigger
BEFORE INSERT OR UPDATE OF provider_password ON public.domains
FOR EACH ROW EXECUTE FUNCTION public.trg_encrypt_domains();

-- ==============================================================================
-- TABLE 2: DOMAIN BUSINESS EMAIL ACCOUNTS (ZOHO / GOOGLE / OUTLOOK)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.domain_emails (
    id TEXT PRIMARY KEY DEFAULT ('em-' || substr(md5(random()::text), 1, 10)),
    domain_id TEXT NOT NULL REFERENCES public.domains(id) ON DELETE CASCADE,
    provider TEXT NOT NULL CHECK (provider IN ('zoho', 'google', 'outlook', 'other')),
    custom_provider_name TEXT,
    account_display_name TEXT NOT NULL,
    email TEXT NOT NULL,
    username TEXT,
    password TEXT, -- Automatically encrypted via trigger
    alternate_credentials JSONB DEFAULT '[]'::jsonb,
    recovery_email TEXT,
    recovery_phone TEXT,
    login_url TEXT,
    two_factor_status TEXT DEFAULT 'Disabled',
    verification_status TEXT DEFAULT 'Needs Verification',
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER set_domain_emails_updated_at
BEFORE UPDATE ON public.domain_emails
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_domain_emails_domain_id ON public.domain_emails(domain_id);
CREATE INDEX IF NOT EXISTS idx_domain_emails_email ON public.domain_emails(email);

-- Automated Encryption Trigger for Domain Emails
CREATE OR REPLACE FUNCTION public.trg_encrypt_domain_emails()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.password IS NOT NULL AND NEW.password <> '' AND NEW.password NOT LIKE 'enc:%' THEN
        NEW.password := public.encrypt_credential(NEW.password);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_encrypt_domain_emails_trigger ON public.domain_emails;
CREATE TRIGGER trg_encrypt_domain_emails_trigger
BEFORE INSERT OR UPDATE OF password ON public.domain_emails
FOR EACH ROW EXECUTE FUNCTION public.trg_encrypt_domain_emails();

-- ==============================================================================
-- TABLE 3: GITHUB REPOSITORIES & ACCOUNTS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.domain_github_accounts (
    id TEXT PRIMARY KEY DEFAULT ('gh-' || substr(md5(random()::text), 1, 10)),
    domain_id TEXT NOT NULL REFERENCES public.domains(id) ON DELETE CASCADE,
    account_name TEXT,
    username TEXT,
    login_email TEXT,
    password_or_secret TEXT, -- Automatically encrypted via trigger
    repo_name TEXT,
    repo_url TEXT,
    profile_url TEXT,
    main_branch TEXT DEFAULT 'main',
    verification_status TEXT DEFAULT 'Needs Verification',
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER set_domain_github_accounts_updated_at
BEFORE UPDATE ON public.domain_github_accounts
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_domain_github_domain_id ON public.domain_github_accounts(domain_id);

-- Automated Encryption Trigger for GitHub Accounts
CREATE OR REPLACE FUNCTION public.trg_encrypt_github_accounts()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.password_or_secret IS NOT NULL AND NEW.password_or_secret <> '' AND NEW.password_or_secret NOT LIKE 'enc:%' THEN
        NEW.password_or_secret := public.encrypt_credential(NEW.password_or_secret);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_encrypt_github_accounts_trigger ON public.domain_github_accounts;
CREATE TRIGGER trg_encrypt_github_accounts_trigger
BEFORE INSERT OR UPDATE OF password_or_secret ON public.domain_github_accounts
FOR EACH ROW EXECUTE FUNCTION public.trg_encrypt_github_accounts();

-- ==============================================================================
-- TABLE 4: SUPABASE CLUSTERS & PROJECTS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.domain_supabase_accounts (
    id TEXT PRIMARY KEY DEFAULT ('sb-' || substr(md5(random()::text), 1, 10)),
    domain_id TEXT NOT NULL REFERENCES public.domains(id) ON DELETE CASCADE,
    project_name TEXT,
    login_email TEXT,
    username TEXT,
    password TEXT, -- Automatically encrypted via trigger
    password_type TEXT DEFAULT 'Database Password',
    dashboard_url TEXT,
    project_ref_id TEXT,
    project_url TEXT,
    publishable_key TEXT,
    service_role_key TEXT, -- Automatically encrypted via trigger
    additional_details TEXT,
    verification_status TEXT DEFAULT 'Needs Verification',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER set_domain_supabase_accounts_updated_at
BEFORE UPDATE ON public.domain_supabase_accounts
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_domain_supabase_domain_id ON public.domain_supabase_accounts(domain_id);

-- Automated Encryption Trigger for Supabase Accounts
CREATE OR REPLACE FUNCTION public.trg_encrypt_supabase_accounts()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.password IS NOT NULL AND NEW.password <> '' AND NEW.password NOT LIKE 'enc:%' THEN
        NEW.password := public.encrypt_credential(NEW.password);
    END IF;
    IF NEW.service_role_key IS NOT NULL AND NEW.service_role_key <> '' AND NEW.service_role_key NOT LIKE 'enc:%' THEN
        NEW.service_role_key := public.encrypt_credential(NEW.service_role_key);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_encrypt_supabase_accounts_trigger ON public.domain_supabase_accounts;
CREATE TRIGGER trg_encrypt_supabase_accounts_trigger
BEFORE INSERT OR UPDATE OF password, service_role_key ON public.domain_supabase_accounts
FOR EACH ROW EXECUTE FUNCTION public.trg_encrypt_supabase_accounts();

-- ==============================================================================
-- TABLE 5: WEBSITE HOSTING ACCOUNTS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.domain_hosting_accounts (
    id TEXT PRIMARY KEY DEFAULT ('host-' || substr(md5(random()::text), 1, 10)),
    domain_id TEXT NOT NULL REFERENCES public.domains(id) ON DELETE CASCADE,
    provider TEXT NOT NULL,
    custom_provider_name TEXT,
    account_email TEXT,
    username TEXT,
    password TEXT, -- Automatically encrypted via trigger
    password_type TEXT DEFAULT 'Account Password',
    dashboard_url TEXT,
    website_name TEXT,
    website_url TEXT,
    hosting_plan TEXT,
    deployment_project_name TEXT,
    deployment_status TEXT DEFAULT 'Active',
    verification_status TEXT DEFAULT 'Needs Verification',
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER set_domain_hosting_accounts_updated_at
BEFORE UPDATE ON public.domain_hosting_accounts
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_domain_hosting_domain_id ON public.domain_hosting_accounts(domain_id);

-- Automated Encryption Trigger for Hosting Accounts
CREATE OR REPLACE FUNCTION public.trg_encrypt_hosting_accounts()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.password IS NOT NULL AND NEW.password <> '' AND NEW.password NOT LIKE 'enc:%' THEN
        NEW.password := public.encrypt_credential(NEW.password);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_encrypt_hosting_accounts_trigger ON public.domain_hosting_accounts;
CREATE TRIGGER trg_encrypt_hosting_accounts_trigger
BEFORE INSERT OR UPDATE OF password ON public.domain_hosting_accounts
FOR EACH ROW EXECUTE FUNCTION public.trg_encrypt_hosting_accounts();

-- ==============================================================================
-- TABLE 6: DYNAMIC CUSTOM SECTIONS (PAYMENT GATEWAYS, CERTIFICATES, ETC.)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.domain_custom_sections (
    id TEXT PRIMARY KEY DEFAULT ('sec-' || substr(md5(random()::text), 1, 10)),
    domain_id TEXT NOT NULL REFERENCES public.domains(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    service_name TEXT,
    notes TEXT,
    document_attachment_name TEXT,
    document_attachment_url TEXT,
    fields JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER set_domain_custom_sections_updated_at
BEFORE UPDATE ON public.domain_custom_sections
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_domain_custom_sections_domain_id ON public.domain_custom_sections(domain_id);

-- ==============================================================================
-- TABLE 7: SOCIAL MEDIA MANAGEMENT
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.social_media_accounts (
    id TEXT PRIMARY KEY DEFAULT ('soc-' || substr(md5(random()::text), 1, 10)),
    platform TEXT NOT NULL,
    custom_platform TEXT,
    business_name TEXT NOT NULL,
    account_name TEXT NOT NULL,
    username TEXT NOT NULL,
    login_email TEXT NOT NULL,
    phone_number TEXT,
    password TEXT, -- Automatically encrypted via trigger
    alternate_credentials JSONB DEFAULT '[]'::jsonb,
    recovery_email TEXT,
    recovery_phone TEXT,
    two_factor_status TEXT DEFAULT 'Disabled',
    backup_codes TEXT, -- Automatically encrypted via trigger
    profile_url TEXT,
    account_owner TEXT,
    followers_count INTEGER DEFAULT 0,
    verification_status TEXT DEFAULT 'Needs Verification',
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER set_social_media_accounts_updated_at
BEFORE UPDATE ON public.social_media_accounts
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_social_media_platform ON public.social_media_accounts(platform);

-- Automated Encryption Trigger for Social Media Accounts
CREATE OR REPLACE FUNCTION public.trg_encrypt_social_media_accounts()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.password IS NOT NULL AND NEW.password <> '' AND NEW.password NOT LIKE 'enc:%' THEN
        NEW.password := public.encrypt_credential(NEW.password);
    END IF;
    IF NEW.backup_codes IS NOT NULL AND NEW.backup_codes <> '' AND NEW.backup_codes NOT LIKE 'enc:%' THEN
        NEW.backup_codes := public.encrypt_credential(NEW.backup_codes);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_encrypt_social_media_accounts_trigger ON public.social_media_accounts;
CREATE TRIGGER trg_encrypt_social_media_accounts_trigger
BEFORE INSERT OR UPDATE OF password, backup_codes ON public.social_media_accounts
FOR EACH ROW EXECUTE FUNCTION public.trg_encrypt_social_media_accounts();

-- ==============================================================================
-- TABLE 8: PRODUCTS & SUBSCRIPTIONS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.product_subscriptions (
    id TEXT PRIMARY KEY DEFAULT ('prod-' || substr(md5(random()::text), 1, 10)),
    name TEXT NOT NULL,
    description TEXT,
    website_url TEXT,
    associated_domain_id TEXT REFERENCES public.domains(id) ON DELETE SET NULL,
    associated_domain_name TEXT,
    hosting_provider TEXT,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'development', 'cancelled')),
    subscription_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    currency TEXT NOT NULL DEFAULT 'INR',
    subscription_type TEXT NOT NULL DEFAULT 'Recurring',
    subscription_start_date DATE NOT NULL,
    first_subscription_date DATE,
    renewal_date DATE NOT NULL,
    renewal_time TEXT DEFAULT '09:00',
    renewal_day INTEGER NOT NULL CHECK (renewal_day BETWEEN 1 AND 31),
    billing_frequency TEXT NOT NULL DEFAULT 'Monthly',
    
    -- Customer Details
    customer_name TEXT NOT NULL,
    customer_company TEXT,
    customer_contact_person TEXT,
    customer_email TEXT NOT NULL,
    customer_phone TEXT,
    customer_whatsapp TEXT,

    -- Multi-Recipient Reminder Configuration
    reminder_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    reminder_recipient_email TEXT NOT NULL DEFAULT 'founderdx@gmail.com',
    reminder_recipient_emails JSONB DEFAULT '["founderdx@gmail.com"]'::jsonb,
    reminder_date DATE,
    reminder_time TEXT DEFAULT '09:00',
    reminder_advance_days JSONB DEFAULT '[7, 3, 1, 0]'::jsonb,
    reminder_notes TEXT,

    payment_status TEXT NOT NULL DEFAULT 'Pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER set_product_subscriptions_updated_at
BEFORE UPDATE ON public.product_subscriptions
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_products_renewal_date ON public.product_subscriptions(renewal_date);
CREATE INDEX IF NOT EXISTS idx_products_domain_id ON public.product_subscriptions(associated_domain_id);
CREATE INDEX IF NOT EXISTS idx_products_status ON public.product_subscriptions(status);

-- ==============================================================================
-- TABLE 9: SUBSCRIPTION PAYMENT HISTORY
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.subscription_payments (
    id TEXT PRIMARY KEY DEFAULT ('pay-' || substr(md5(random()::text), 1, 10)),
    subscription_id TEXT NOT NULL REFERENCES public.product_subscriptions(id) ON DELETE CASCADE,
    product_name TEXT NOT NULL,
    amount_due NUMERIC(12, 2) NOT NULL,
    amount_received NUMERIC(12, 2) NOT NULL,
    payment_date DATE NOT NULL,
    payment_method TEXT NOT NULL DEFAULT 'UPI',
    transaction_reference TEXT,
    notes TEXT,
    status TEXT NOT NULL DEFAULT 'Paid',
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subscription_payments_sub_id ON public.subscription_payments(subscription_id);

-- ==============================================================================
-- TABLE 10: IN-APP RENEWAL NOTIFICATIONS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.in_app_notifications (
    id TEXT PRIMARY KEY DEFAULT ('notif-' || substr(md5(random()::text), 1, 10)),
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    subscription_id TEXT REFERENCES public.product_subscriptions(id) ON DELETE SET NULL,
    product_name TEXT NOT NULL,
    domain_name TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    customer_phone TEXT,
    amount NUMERIC(12, 2) NOT NULL,
    currency TEXT NOT NULL DEFAULT 'INR',
    renewal_date DATE NOT NULL,
    reminder_time TEXT DEFAULT '09:00',
    payment_status TEXT NOT NULL,
    recipient_email TEXT NOT NULL,
    recipient_emails JSONB DEFAULT '["founderdx@gmail.com"]'::jsonb,
    read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_read ON public.in_app_notifications(read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.in_app_notifications(created_at DESC);

-- ==============================================================================
-- TABLE 11: AUTOMATED REMINDER OUTBOX & ATOMIC DELIVERY TRACKING
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.reminder_deliveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subscription_id TEXT NOT NULL REFERENCES public.product_subscriptions(id) ON DELETE CASCADE,
    occurrence_key TEXT NOT NULL UNIQUE, -- Unique occurrence key per interval/date/time prevents duplicate sends
    product_name TEXT NOT NULL,
    domain_name TEXT NOT NULL,
    renewal_date DATE NOT NULL,
    reminder_time TEXT NOT NULL,
    amount NUMERIC(12, 2) NOT NULL,
    currency TEXT NOT NULL DEFAULT 'INR',
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    payment_status TEXT NOT NULL,
    recipient_emails JSONB NOT NULL DEFAULT '["founderdx@gmail.com"]'::jsonb,
    subject TEXT NOT NULL,
    html_content TEXT NOT NULL,
    plain_text TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'sent', 'failed', 'retry_scheduled')),
    delivery_attempts INTEGER NOT NULL DEFAULT 0,
    max_retries INTEGER NOT NULL DEFAULT 3,
    last_attempt_at TIMESTAMPTZ,
    next_retry_at TIMESTAMPTZ,
    provider_response JSONB,
    error_message TEXT,
    sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reminder_deliveries_status ON public.reminder_deliveries(status);
CREATE INDEX IF NOT EXISTS idx_reminder_deliveries_due ON public.reminder_deliveries(status, next_retry_at);

-- ==============================================================================
-- TABLE 12: ADMIN CREDENTIALS & PROFILE DISPLAY
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.admin_profile (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL DEFAULT 'DudeX Founder',
    role TEXT NOT NULL DEFAULT 'Super Admin',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- TABLE 13: ACTIVITY AUDIT LOG (IMMUTABLE LOGS)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.activity_logs (
    id TEXT PRIMARY KEY DEFAULT ('log-' || substr(md5(random()::text), 1, 10)),
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_name TEXT NOT NULL,
    details TEXT,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_timestamp ON public.activity_logs(timestamp DESC);

-- ==============================================================================
-- TABLE 14: QR GENERATOR RECORDS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.qr_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type TEXT NOT NULL CHECK (type IN ('link', 'upi')),
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    upi_id TEXT,
    amount NUMERIC(12, 2),
    payee_name TEXT,
    transaction_note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_qr_records_created_at ON public.qr_records(created_at DESC);

-- ==============================================================================
-- TABLE 15: CRON EXECUTION & MONITORING LOGS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.cron_execution_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    status TEXT NOT NULL CHECK (status IN ('dispatched', 'success', 'failed', 'queued', 'skipped', 'http_completed', 'http_failed')),
    queued_reminders INTEGER DEFAULT 0,
    http_request_id BIGINT,
    details TEXT,
    error_message TEXT
);

CREATE INDEX IF NOT EXISTS idx_cron_logs_executed_at ON public.cron_execution_logs(executed_at DESC);

-- ==============================================================================
-- 5. RLS POLICY CLEANUP & STRICT AUTHORIZATION (ALL 15 TABLES)
-- ==============================================================================

-- Enable Row Level Security on all 15 application tables
ALTER TABLE public.domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.domain_emails ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.domain_github_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.domain_supabase_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.domain_hosting_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.domain_custom_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_media_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.in_app_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminder_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qr_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cron_execution_logs ENABLE ROW LEVEL SECURITY;

-- Documented Safe Policy Cleanup: Drop all legacy or overly permissive policies across all 15 tables
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN
        SELECT schemaname, tablename, policyname
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename IN (
              'domains', 'domain_emails', 'domain_github_accounts', 'domain_supabase_accounts',
              'domain_hosting_accounts', 'domain_custom_sections', 'social_media_accounts',
              'product_subscriptions', 'subscription_payments', 'in_app_notifications',
              'reminder_deliveries', 'admin_profile', 'admin_users', 'activity_logs',
              'qr_records', 'cron_execution_logs'
          )
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I;', r.policyname, r.schemaname, r.tablename);
    END LOOP;
END $$;

-- 5.1 DOMAINS (Strict Administrator Authorization)
CREATE POLICY "Admin full access domains" ON public.domains
FOR ALL TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 5.2 DOMAIN EMAILS
CREATE POLICY "Admin full access domain_emails" ON public.domain_emails
FOR ALL TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 5.3 GITHUB ACCOUNTS
CREATE POLICY "Admin full access domain_github_accounts" ON public.domain_github_accounts
FOR ALL TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 5.4 SUPABASE ACCOUNTS
CREATE POLICY "Admin full access domain_supabase_accounts" ON public.domain_supabase_accounts
FOR ALL TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 5.5 HOSTING ACCOUNTS
CREATE POLICY "Admin full access domain_hosting_accounts" ON public.domain_hosting_accounts
FOR ALL TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 5.6 CUSTOM SECTIONS
CREATE POLICY "Admin full access domain_custom_sections" ON public.domain_custom_sections
FOR ALL TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 5.7 SOCIAL MEDIA ACCOUNTS
CREATE POLICY "Admin full access social_media_accounts" ON public.social_media_accounts
FOR ALL TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 5.8 PRODUCT SUBSCRIPTIONS
CREATE POLICY "Admin full access product_subscriptions" ON public.product_subscriptions
FOR ALL TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 5.9 SUBSCRIPTION PAYMENTS
CREATE POLICY "Admin full access subscription_payments" ON public.subscription_payments
FOR ALL TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 5.10 IN-APP NOTIFICATIONS
CREATE POLICY "Admin full access in_app_notifications" ON public.in_app_notifications
FOR ALL TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 5.11 REMINDER DELIVERIES
CREATE POLICY "Admin full access reminder_deliveries" ON public.reminder_deliveries
FOR ALL TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 5.12 ADMIN PROFILE
CREATE POLICY "Admin full access admin_profile" ON public.admin_profile
FOR ALL TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 5.13 ADMIN USERS (Non-recursive policies: read via is_admin, mutation via is_super_admin)
CREATE POLICY "Admin read admin_users" ON public.admin_users
FOR SELECT TO authenticated
USING (public.is_admin());

CREATE POLICY "Super admin insert admin_users" ON public.admin_users
FOR INSERT TO authenticated
WITH CHECK (public.is_super_admin());

CREATE POLICY "Super admin update admin_users" ON public.admin_users
FOR UPDATE TO authenticated
USING (public.is_super_admin())
WITH CHECK (public.is_super_admin());

CREATE POLICY "Super admin delete admin_users" ON public.admin_users
FOR DELETE TO authenticated
USING (public.is_super_admin());

-- 5.14 ACTIVITY LOGS (Immutable Audit Trail: INSERT & SELECT only, NO UPDATE or DELETE)
CREATE POLICY "Admin read activity_logs" ON public.activity_logs
FOR SELECT TO authenticated
USING (public.is_admin());

CREATE POLICY "Admin insert activity_logs" ON public.activity_logs
FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

-- 5.15 QR RECORDS
CREATE POLICY "Admin full access qr_records" ON public.qr_records
FOR ALL TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 5.16 CRON LOGS (Admin read-only monitoring)
CREATE POLICY "Admin read cron_execution_logs" ON public.cron_execution_logs
FOR SELECT TO authenticated
USING (public.is_admin());

-- ==============================================================================
-- 6. IDEMPOTENT REALTIME REPLICATION CONFIGURATION
-- ==============================================================================
DO $$
DECLARE
    t TEXT;
BEGIN
    FOR t IN SELECT unnest(ARRAY['domains', 'domain_emails', 'product_subscriptions', 'in_app_notifications', 'reminder_deliveries'])
    LOOP
        IF NOT EXISTS (
            SELECT 1 FROM pg_publication_tables 
            WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = t
        ) THEN
            EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I;', t);
        END IF;
    END LOOP;
END $$;
