-- ==============================================================================
-- 03_create_tables.sql
-- DudeX Innovations Company Hub - Production Database Architecture
-- Step 3: Create Core Normalized Database Tables
-- ==============================================================================

-- 1. Administrative Users Mapping Table
CREATE TABLE IF NOT EXISTS public.admin_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    auth_user_id UUID NOT NULL,
    email TEXT NOT NULL,
    role public.admin_role_enum NOT NULL DEFAULT 'admin',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Administrator Corporate Profile
CREATE TABLE IF NOT EXISTS public.admin_profile (
    id TEXT PRIMARY KEY DEFAULT 'primary_admin',
    official_email TEXT NOT NULL,
    account_name TEXT NOT NULL DEFAULT 'Founder & Administrator',
    designation TEXT NOT NULL DEFAULT 'Founder & CEO',
    organization TEXT NOT NULL DEFAULT 'DudeX Innovations',
    support_phone TEXT DEFAULT '+91 9876543210',
    avatar_url TEXT,
    email_dispatch_config JSONB NOT NULL DEFAULT '{
        "provider": "gmail_client",
        "fromEmail": "billing@dudexinnovations.in",
        "resendApiKey": "",
        "smtpHost": "",
        "smtpPort": 587,
        "smtpUser": "",
        "smtpPass": ""
    }'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Corporate Domains Table
CREATE TABLE IF NOT EXISTS public.domains (
    id TEXT PRIMARY KEY,
    project_name TEXT NOT NULL,
    business_name TEXT,
    domain_name TEXT NOT NULL,
    domain_provider TEXT NOT NULL DEFAULT 'Namecheap',
    custom_provider_name TEXT,
    purchase_email TEXT NOT NULL,
    purchase_date DATE,
    expiry_date DATE,
    renewal_date DATE,
    purchase_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    currency TEXT NOT NULL DEFAULT 'INR',
    auto_renew BOOLEAN NOT NULL DEFAULT FALSE,
    provider_username TEXT,
    provider_password TEXT, -- PGP Encrypted
    login_url TEXT,
    notes TEXT,
    important_notes TEXT,
    status public.domain_status_enum NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Business Email Accounts (Zoho Mail, Google Workspace, Outlook, Custom & Standalone)
CREATE TABLE IF NOT EXISTS public.domain_emails (
    id TEXT PRIMARY KEY,
    domain_id TEXT,
    provider public.email_provider_enum NOT NULL DEFAULT 'zoho',
    custom_provider_name TEXT,
    account_display_name TEXT NOT NULL,
    email TEXT NOT NULL,
    username TEXT,
    password TEXT, -- PGP Encrypted
    alternate_credentials JSONB NOT NULL DEFAULT '[]'::jsonb,
    recovery_email TEXT,
    recovery_phone TEXT,
    login_url TEXT,
    two_factor_status public.two_factor_status_enum NOT NULL DEFAULT 'Disabled',
    verification_status public.verification_status_enum NOT NULL DEFAULT 'Needs Verification',
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. GitHub Repositories & Developer Accounts
CREATE TABLE IF NOT EXISTS public.domain_github_accounts (
    id TEXT PRIMARY KEY,
    domain_id TEXT NOT NULL,
    account_name TEXT NOT NULL DEFAULT 'Core Repository',
    username TEXT,
    login_email TEXT,
    password_or_secret TEXT, -- PGP Encrypted
    repo_name TEXT,
    repo_url TEXT,
    profile_url TEXT,
    main_branch TEXT NOT NULL DEFAULT 'main',
    verification_status public.verification_status_enum NOT NULL DEFAULT 'Needs Verification',
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Supabase Backend Infrastructure Accounts
CREATE TABLE IF NOT EXISTS public.domain_supabase_accounts (
    id TEXT PRIMARY KEY,
    domain_id TEXT NOT NULL,
    project_name TEXT NOT NULL DEFAULT 'Production Cluster',
    login_email TEXT,
    username TEXT,
    password TEXT, -- PGP Encrypted
    password_type TEXT NOT NULL DEFAULT 'Database Password',
    dashboard_url TEXT,
    project_ref_id TEXT,
    project_url TEXT,
    publishable_key TEXT,
    service_role_key TEXT, -- PGP Encrypted
    additional_details TEXT,
    verification_status public.verification_status_enum NOT NULL DEFAULT 'Needs Verification',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Web Hosting & Cloud Deployments (Netlify, Cloudflare, Vercel, Hostinger)
CREATE TABLE IF NOT EXISTS public.domain_hosting_accounts (
    id TEXT PRIMARY KEY,
    domain_id TEXT NOT NULL,
    provider TEXT NOT NULL DEFAULT 'Netlify',
    custom_provider_name TEXT,
    account_email TEXT,
    username TEXT,
    password TEXT, -- PGP Encrypted
    password_type TEXT NOT NULL DEFAULT 'Account Password',
    dashboard_url TEXT,
    website_name TEXT,
    website_url TEXT,
    hosting_plan TEXT,
    deployment_project_name TEXT,
    deployment_status TEXT NOT NULL DEFAULT 'Active' CHECK (deployment_status IN ('Active', 'Deploying', 'Maintenance', 'Paused')),
    verification_status public.verification_status_enum NOT NULL DEFAULT 'Needs Verification',
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Domain Dynamic Custom Sections (e.g. PhonePe Gateway, DGFT IEC)
CREATE TABLE IF NOT EXISTS public.domain_custom_sections (
    id TEXT PRIMARY KEY,
    domain_id TEXT NOT NULL,
    title TEXT NOT NULL,
    service_name TEXT,
    notes TEXT,
    document_attachment_name TEXT,
    document_attachment_url TEXT,
    fields JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Corporate Social Media Accounts (Instagram, LinkedIn, YouTube, X, etc.)
CREATE TABLE IF NOT EXISTS public.social_media_accounts (
    id TEXT PRIMARY KEY,
    platform public.social_platform_enum NOT NULL DEFAULT 'Instagram',
    custom_platform TEXT,
    business_name TEXT NOT NULL,
    account_name TEXT NOT NULL,
    username TEXT NOT NULL,
    login_email TEXT NOT NULL,
    phone_number TEXT,
    password TEXT, -- PGP Encrypted
    alternate_credentials JSONB NOT NULL DEFAULT '[]'::jsonb,
    recovery_email TEXT,
    recovery_phone TEXT,
    two_factor_status public.two_factor_status_enum NOT NULL DEFAULT 'Enabled',
    backup_codes TEXT, -- PGP Encrypted
    profile_url TEXT,
    account_owner TEXT DEFAULT 'DudeX Leadership',
    followers_count INTEGER NOT NULL DEFAULT 0 CHECK (followers_count >= 0),
    verification_status public.verification_status_enum NOT NULL DEFAULT 'Needs Verification',
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Product Subscriptions & Client Billing Profiles
CREATE TABLE IF NOT EXISTS public.product_subscriptions (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    website_url TEXT,
    associated_domain_id TEXT,
    associated_domain_name TEXT,
    hosting_provider TEXT,
    status public.subscription_status_enum NOT NULL DEFAULT 'active',
    subscription_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (subscription_amount >= 0),
    currency TEXT NOT NULL DEFAULT 'INR',
    subscription_type TEXT NOT NULL DEFAULT 'Recurring' CHECK (subscription_type IN ('Recurring', 'One-Time', 'Trial')),
    subscription_start_date DATE NOT NULL,
    first_subscription_date DATE,
    renewal_date DATE NOT NULL,
    renewal_time TEXT NOT NULL DEFAULT '09:00',
    renewal_day INTEGER NOT NULL DEFAULT 15 CHECK (renewal_day BETWEEN 1 AND 31),
    billing_frequency public.billing_frequency_enum NOT NULL DEFAULT 'Monthly',
    customer JSONB NOT NULL,
    reminder_config JSONB NOT NULL,
    payment_status public.payment_status_enum NOT NULL DEFAULT 'Pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Client Subscription Payments & Invoicing History
CREATE TABLE IF NOT EXISTS public.subscription_payments (
    id TEXT PRIMARY KEY,
    subscription_id TEXT NOT NULL,
    product_name TEXT NOT NULL,
    amount_due NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    amount_received NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (amount_received >= 0),
    payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
    payment_method public.payment_method_enum NOT NULL DEFAULT 'UPI',
    transaction_reference TEXT,
    notes TEXT,
    status TEXT NOT NULL DEFAULT 'Paid' CHECK (status IN ('Paid', 'Partially Paid', 'Pending')),
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. In-App Bell Notifications
CREATE TABLE IF NOT EXISTS public.in_app_notifications (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL CHECK (type IN ('renewal_due', 'renewal_upcoming', 'payment_received', 'system')),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    subscription_id TEXT,
    product_name TEXT NOT NULL,
    domain_name TEXT,
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    customer_phone TEXT,
    amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    currency TEXT NOT NULL DEFAULT 'INR',
    renewal_date DATE NOT NULL,
    reminder_time TEXT,
    payment_status TEXT NOT NULL DEFAULT 'Pending',
    recipient_email TEXT NOT NULL,
    recipient_emails JSONB DEFAULT '[]'::jsonb,
    read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. High-Reliability Reminder Deliveries (Transactional Outbox)
CREATE TABLE IF NOT EXISTS public.reminder_deliveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subscription_id TEXT NOT NULL,
    occurrence_key TEXT NOT NULL,
    recipient_email TEXT NOT NULL,
    recipient_emails JSONB DEFAULT '[]'::jsonb,
    subject TEXT NOT NULL,
    html_content TEXT NOT NULL,
    plain_text TEXT,
    scheduled_for TIMESTAMPTZ NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'sent', 'failed')),
    attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
    max_attempts INTEGER NOT NULL DEFAULT 3,
    locked_at TIMESTAMPTZ,
    locked_by TEXT,
    last_error TEXT,
    provider_message_id TEXT,
    sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Immutable Security Audit Trail & Activity Logs
CREATE TABLE IF NOT EXISTS public.activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL CHECK (entity_type IN ('domain', 'email', 'dev_account', 'custom_section', 'social', 'product', 'payment', 'auth')),
    entity_name TEXT NOT NULL,
    details TEXT,
    performed_by UUID,
    ip_address INET,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. Saved QR Generator Records
CREATE TABLE IF NOT EXISTS public.qr_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    qr_type TEXT NOT NULL CHECK (qr_type IN ('link', 'upi')),
    target_data TEXT NOT NULL,
    upi_details JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. Background Cron Job Execution Audits
CREATE TABLE IF NOT EXISTS public.cron_execution_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_name TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('started', 'completed', 'failed')),
    queued_count INTEGER NOT NULL DEFAULT 0,
    edge_function_response_id BIGINT,
    edge_function_status INTEGER,
    error_message TEXT,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$
BEGIN
    RAISE NOTICE 'Step 03 Completed: All 16 database tables created successfully.';
END $$;
