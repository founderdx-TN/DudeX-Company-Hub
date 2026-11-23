-- ==============================================================================
-- DudeX Innovations Company Hub - Production Database Population & Realtime Sync
-- Run this script in your Supabase Project -> SQL Editor
-- This script:
-- 1. Authorizes founderdx@gmail.com in admin_users as Super Admin
-- 2. Populates all 5 official company domains and their related technical assets
-- 3. Enables Supabase Realtime live sync across all 10 application tables
-- ==============================================================================

-- STEP 1: PROVISION FOUNDER IN ADMIN_USERS & ADMIN_PROFILE
-- Ensures auth user ba091c88-5da8-4fda-9d63-47e29374cde4 / founderdx@gmail.com has full access
INSERT INTO public.admin_users (auth_user_id, email, role, is_active)
SELECT id, email, 'super_admin'::public.admin_role_enum, true
FROM auth.users
WHERE LOWER(email) = 'founderdx@gmail.com'
ON CONFLICT (auth_user_id) DO UPDATE 
SET role = 'super_admin', is_active = true, updated_at = NOW();

-- If the user was registered with a specific UUID, ensure the record is present:
INSERT INTO public.admin_users (auth_user_id, email, role, is_active)
VALUES ('ba091c88-5da8-4fda-9d63-47e29374cde4'::uuid, 'founderdx@gmail.com', 'super_admin', true)
ON CONFLICT (auth_user_id) DO UPDATE 
SET role = 'super_admin', is_active = true, updated_at = NOW();

INSERT INTO public.admin_profile (id, official_email, account_name, designation, organization)
VALUES ('primary_admin', 'founderdx@gmail.com', 'DudeX Founder', 'Founder & CEO', 'DudeX Innovations Private Limited')
ON CONFLICT (id) DO UPDATE 
SET official_email = EXCLUDED.official_email, organization = EXCLUDED.organization;

-- Fix RLS policy on admin_users so authenticated users can read their own row
DROP POLICY IF EXISTS "admin_users_select" ON public.admin_users;
CREATE POLICY "admin_users_select" ON public.admin_users
FOR SELECT TO authenticated
USING (public.is_admin() OR auth.uid() = auth_user_id);


-- STEP 2: POPULATE 5 OFFICIAL CORPORATE DOMAINS
INSERT INTO public.domains (
    id,
    project_name,
    business_name,
    domain_name,
    domain_provider,
    purchase_email,
    purchase_amount,
    currency,
    auto_renew,
    login_url,
    notes,
    status
)
VALUES 
(
    'dom-dudexai',
    'Dudexai',
    'DudeX AI Platforms',
    'dudexai.com',
    'Namecheap',
    'thoufiq2005ahamed@gmail.com',
    1200.00,
    'INR',
    FALSE,
    'https://www.namecheap.com/myaccount/login/',
    'Primary SaaS product domain for DudeX AI applications and client portals.',
    'needs_verification'
),
(
    'dom-dudexinnovations',
    'DudeX Innovations',
    'DudeX Innovations Private Limited',
    'dudexinnovations.in',
    'GoDaddy',
    'team@dudexai.com',
    950.00,
    'INR',
    FALSE,
    'https://sso.godaddy.com/',
    'Official corporate parent domain for DudeX Innovations.',
    'needs_verification'
),
(
    'dom-snaxia',
    'Snaxia',
    'Snaxia Cloud Services',
    'snaxia.in',
    'GoDaddy',
    'thoufiq2005ahamed@gmail.com',
    899.00,
    'INR',
    FALSE,
    'https://sso.godaddy.com/',
    'E-commerce and cloud service brand domain.',
    'needs_verification'
),
(
    'dom-ilmsmartacademy',
    'Ilm Smart Academy',
    'Ilm Smart Academy',
    'ilmsmartacademy.com',
    'GoDaddy',
    'thoufiq2005ahamed@gmail.com',
    1450.00,
    'INR',
    FALSE,
    'https://sso.godaddy.com/',
    'Educational learning management portal and student academy platform.',
    'needs_verification'
),
(
    'dom-rez1',
    'Rez1',
    'Rez1 Solutions',
    'rez1.in',
    'GoDaddy',
    'naveenjk.0701@gmail.com',
    799.00,
    'INR',
    FALSE,
    'https://sso.godaddy.com/',
    'High-volume transactional gateway and client service domain.',
    'needs_verification'
)
ON CONFLICT (domain_name) DO UPDATE
SET project_name = EXCLUDED.project_name,
    business_name = EXCLUDED.business_name,
    domain_provider = EXCLUDED.domain_provider,
    purchase_email = EXCLUDED.purchase_email,
    purchase_amount = EXCLUDED.purchase_amount,
    currency = EXCLUDED.currency,
    login_url = EXCLUDED.login_url,
    notes = EXCLUDED.notes,
    status = EXCLUDED.status;


-- STEP 3: POPULATE BUSINESS EMAIL ACCOUNTS (ZOHO & GOOGLE WORKSPACE SEPARATION)
INSERT INTO public.domain_emails (
    id,
    domain_id,
    provider,
    account_display_name,
    email,
    login_url,
    two_factor_status,
    verification_status
)
VALUES
-- Zoho Accounts under dudexai.com
('em-z1', 'dom-dudexai', 'zoho', 'Founder Mail', 'founder@dudexai.com', 'https://mail.zoho.com', 'Enabled', 'Needs Verification'),
('em-z2', 'dom-dudexai', 'zoho', 'Billing Support', 'billing@dudexai.com', 'https://mail.zoho.com', 'Enabled', 'Needs Verification'),
('em-z3', 'dom-dudexai', 'zoho', 'Developer Team', 'dev@dudexai.com', 'https://mail.zoho.com', 'Enabled', 'Needs Verification'),
('em-z4', 'dom-dudexai', 'zoho', 'General Inquiries', 'info@dudexai.com', 'https://mail.zoho.com', 'Disabled', 'Needs Verification'),

-- Google Workspace Accounts under dudexai.com
('em-g1', 'dom-dudexai', 'google', 'Google Workspace Founder', 'founder@dudexai.com', 'https://accounts.google.com', 'Enabled', 'Needs Verification'),
('em-g2', 'dom-dudexai', 'google', 'Google Workspace Operations', 'ops@dudexai.com', 'https://accounts.google.com', 'Enabled', 'Needs Verification'),
('em-g3', 'dom-dudexai', 'google', 'Google Workspace Cloud Admin', 'admin@dudexai.com', 'https://accounts.google.com', 'Enabled', 'Needs Verification'),

-- Accounts under other domains
('em-di1', 'dom-dudexinnovations', 'google', 'DudeX Innovations Team', 'team@dudexinnovations.in', 'https://accounts.google.com', 'Enabled', 'Needs Verification'),
('em-sn1', 'dom-snaxia', 'zoho', 'Snaxia Contact', 'contact@snaxia.in', 'https://mail.zoho.com', 'Enabled', 'Needs Verification'),
('em-ilm1', 'dom-ilmsmartacademy', 'google', 'Academy Admissions', 'admissions@ilmsmartacademy.com', 'https://accounts.google.com', 'Enabled', 'Needs Verification'),
('em-rz1', 'dom-rez1', 'google', 'Rez1 Gateways', 'support@rez1.in', 'https://accounts.google.com', 'Enabled', 'Needs Verification')
ON CONFLICT (id) DO UPDATE
SET account_display_name = EXCLUDED.account_display_name,
    email = EXCLUDED.email,
    login_url = EXCLUDED.login_url;


-- STEP 4: POPULATE GITHUB REPOSITORIES (ALL 9 COLUMNS BALANCED)
INSERT INTO public.domain_github_accounts (
    id,
    domain_id,
    account_name,
    username,
    login_email,
    repo_name,
    repo_url,
    main_branch,
    verification_status
)
VALUES
('gh-dudexai', 'dom-dudexai', 'DudeX AI Core', 'dudexai-dev', 'dev@dudexai.com', 'dudexai-platform', 'https://github.com/dudexai/dudexai-platform', 'main', 'Needs Verification'),
('gh-dudexinnovations', 'dom-dudexinnovations', 'Corporate Portal', 'dudex-innovations', 'team@dudexinnovations.in', 'corporate-hub', 'https://github.com/dudexinnovations/corporate-hub', 'main', 'Needs Verification'),
('gh-snaxia', 'dom-snaxia', 'Snaxia Cloud Engine', 'snaxia-tech', 'thoufiq2005ahamed@gmail.com', 'snaxia-services', 'https://github.com/snaxia/snaxia-services', 'main', 'Needs Verification'),
('gh-ilmsmart', 'dom-ilmsmartacademy', 'Academy LMS', 'ilm-smart-dev', 'thoufiq2005ahamed@gmail.com', 'ilm-lms', 'https://github.com/ilmsmart/ilm-lms', 'main', 'Needs Verification'),
('gh-rez1', 'dom-rez1', 'Rez1 Gateway Service', 'rez1-core', 'naveenjk.0701@gmail.com', 'rez1-payment-engine', 'https://github.com/rez1/rez1-payment-engine', 'main', 'Needs Verification')
ON CONFLICT (id) DO UPDATE
SET account_name = EXCLUDED.account_name,
    repo_name = EXCLUDED.repo_name,
    repo_url = EXCLUDED.repo_url;


-- STEP 5: POPULATE SUPABASE ACCOUNTS
INSERT INTO public.domain_supabase_accounts (
    id,
    domain_id,
    project_name,
    login_email,
    password_type,
    dashboard_url,
    verification_status
)
VALUES
('sb-dudexai', 'dom-dudexai', 'DudeX AI Production Database', 'dev@dudexai.com', 'Database Password', 'https://supabase.com/dashboard', 'Needs Verification'),
('sb-dudexinnovations', 'dom-dudexinnovations', 'Company Hub Backend', 'team@dudexinnovations.in', 'Service Role Key', 'https://supabase.com/dashboard', 'Needs Verification'),
('sb-snaxia', 'dom-snaxia', 'Snaxia Store DB', 'thoufiq2005ahamed@gmail.com', 'Database Password', 'https://supabase.com/dashboard', 'Needs Verification'),
('sb-ilm', 'dom-ilmsmartacademy', 'LMS Database Cluster', 'thoufiq2005ahamed@gmail.com', 'Database Password', 'https://supabase.com/dashboard', 'Needs Verification')
ON CONFLICT (id) DO UPDATE
SET project_name = EXCLUDED.project_name,
    dashboard_url = EXCLUDED.dashboard_url;


-- STEP 6: POPULATE WEB HOSTING ACCOUNTS
INSERT INTO public.domain_hosting_accounts (
    id,
    domain_id,
    provider,
    account_email,
    website_name,
    website_url,
    hosting_plan,
    deployment_status,
    verification_status
)
VALUES
('host-dudexai', 'dom-dudexai', 'Netlify', 'dev@dudexai.com', 'dudexai-web', 'https://dudexai.com', 'Pro Team', 'Active', 'Needs Verification'),
('host-dudexinnovations', 'dom-dudexinnovations', 'Cloudflare', 'team@dudexinnovations.in', 'dudexinnovations-hub', 'https://dudexinnovations.in', 'Business Plan', 'Active', 'Needs Verification'),
('host-snaxia', 'dom-snaxia', 'Vercel', 'thoufiq2005ahamed@gmail.com', 'snaxia-store', 'https://snaxia.in', 'Pro Plan', 'Active', 'Needs Verification'),
('host-ilmsmart', 'dom-ilmsmartacademy', 'Hostinger', 'thoufiq2005ahamed@gmail.com', 'ilm-academy-portal', 'https://ilmsmartacademy.com', 'Cloud Startup', 'Active', 'Needs Verification'),
('host-rez1', 'dom-rez1', 'Cloudflare', 'naveenjk.0701@gmail.com', 'rez1-gateway', 'https://rez1.in', 'Enterprise', 'Active', 'Needs Verification')
ON CONFLICT (id) DO UPDATE
SET provider = EXCLUDED.provider,
    website_name = EXCLUDED.website_name,
    website_url = EXCLUDED.website_url;


-- STEP 7: POPULATE DYNAMIC CUSTOM SECTIONS (REZ1 PHONEPE & DGFT IEC)
INSERT INTO public.domain_custom_sections (
    id,
    domain_id,
    title,
    service_name,
    notes,
    fields
)
VALUES
(
    'cs-rez1-phonepe',
    'dom-rez1',
    'PhonePe Gateway Integration',
    'PhonePe Business API',
    'Production merchant payment gateway credentials.',
    '[
        {"id": "f-1", "label": "Merchant ID", "value": "MERCHANTUAT_DUDEX", "type": "text"},
        {"id": "f-2", "label": "Salt Key Index", "value": "1", "type": "number"},
        {"id": "f-3", "label": "API Webhook URL", "value": "https://api.rez1.in/webhooks/phonepe", "type": "url"}
    ]'::jsonb
),
(
    'cs-rez1-dgft',
    'dom-rez1',
    'DGFT Import & Export Certificate',
    'Directorate General of Foreign Trade',
    'Government registered international trade license records.',
    '[
        {"id": "f-4", "label": "IEC Code", "value": "07AAACD1234F1Z5", "type": "text"},
        {"id": "f-5", "label": "Registration Date", "value": "2024-01-15", "type": "date"},
        {"id": "f-6", "label": "Issuing Authority", "value": "Ministry of Commerce & Industry", "type": "text"}
    ]'::jsonb
)
ON CONFLICT (id) DO UPDATE
SET title = EXCLUDED.title,
    service_name = EXCLUDED.service_name,
    fields = EXCLUDED.fields;


-- STEP 8: POPULATE CORPORATE SOCIAL MEDIA ACCOUNTS
INSERT INTO public.social_media_accounts (
    id,
    platform,
    business_name,
    account_name,
    username,
    login_email,
    profile_url,
    followers_count,
    verification_status
)
VALUES
(
    'sm-dudex-li',
    'LinkedIn',
    'DudeX Innovations',
    'DudeX Innovations Official',
    'dudexinnovations',
    'team@dudexinnovations.in',
    'https://www.linkedin.com/company/dudexinnovations',
    2500,
    'Needs Verification'
),
(
    'sm-dudex-ig',
    'Instagram',
    'DudeX Innovations',
    'DudeX Innovations IG',
    'dudexinnovations',
    'team@dudexinnovations.in',
    'https://instagram.com/dudexinnovations',
    4200,
    'Needs Verification'
),
(
    'sm-dudexai-ig',
    'Instagram',
    'DudeX AI Platforms',
    'DudeX AI IG',
    'dudexai',
    'dev@dudexai.com',
    'https://instagram.com/dudexai',
    1800,
    'Needs Verification'
),
(
    'sm-ilm-ig',
    'Instagram',
    'Ilm Smart Academy',
    'Ilm Smart Academy IG',
    'ilmsmartacademy',
    'admissions@ilmsmartacademy.com',
    'https://instagram.com/ilmsmartacademy',
    3100,
    'Needs Verification'
)
ON CONFLICT (id) DO UPDATE
SET account_name = EXCLUDED.account_name,
    profile_url = EXCLUDED.profile_url,
    followers_count = EXCLUDED.followers_count;


-- STEP 9: POPULATE PRODUCTION PRODUCT SUBSCRIPTIONS
INSERT INTO public.product_subscriptions (
    id,
    name,
    description,
    website_url,
    associated_domain_id,
    associated_domain_name,
    hosting_provider,
    status,
    subscription_amount,
    currency,
    subscription_type,
    subscription_start_date,
    renewal_date,
    renewal_day,
    billing_frequency,
    customer,
    reminder_config,
    payment_status
)
VALUES
(
    'prod-ai-suite',
    'DudeX Enterprise AI Suite',
    'Full-tier generative AI and automated decision intelligence SaaS suite.',
    'https://dudexai.com/enterprise',
    'dom-dudexai',
    'dudexai.com',
    'Netlify',
    'active',
    15000.00,
    'INR',
    'Recurring',
    '2026-01-15',
    '2026-12-15',
    15,
    'Monthly',
    '{
        "name": "Global Tech Ventures",
        "companyName": "Global Tech Ltd",
        "email": "billing@globaltech.com",
        "phone": "+91 9123456780"
    }'::jsonb,
    '{
        "enabled": true,
        "recipientEmail": "founderdx@gmail.com",
        "recipientEmails": ["founderdx@gmail.com", "billing@dudexinnovations.in"],
        "reminderTime": "09:00",
        "advanceDays": [7, 3, 1, 0]
    }'::jsonb,
    'Pending'
),
(
    'prod-ilm-lms',
    'Ilm Smart Academy LMS Portal',
    'Cloud-hosted multi-tenant school learning management system.',
    'https://ilmsmartacademy.com',
    'dom-ilmsmartacademy',
    'ilmsmartacademy.com',
    'Hostinger',
    'active',
    8500.00,
    'INR',
    'Recurring',
    '2026-02-01',
    '2026-12-01',
    1,
    'Monthly',
    '{
        "name": "Smart Education Trust",
        "companyName": "Smart Trust Foundation",
        "email": "trustees@smartedu.org",
        "phone": "+91 9845012345"
    }'::jsonb,
    '{
        "enabled": true,
        "recipientEmail": "founderdx@gmail.com",
        "recipientEmails": ["founderdx@gmail.com"],
        "reminderTime": "09:00",
        "advanceDays": [7, 3, 1, 0]
    }'::jsonb,
    'Pending'
)
ON CONFLICT (id) DO UPDATE
SET name = EXCLUDED.name,
    customer = EXCLUDED.customer,
    reminder_config = EXCLUDED.reminder_config;


-- STEP 10: ENABLE SUPABASE REALTIME LIVE SYNC
-- Automatically attaches all 10 corporate tables to the supabase_realtime publication
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        -- Add tables to realtime publication if not already present
        BEGIN
            ALTER PUBLICATION supabase_realtime ADD TABLE 
                public.domains,
                public.domain_emails,
                public.domain_github_accounts,
                public.domain_supabase_accounts,
                public.domain_hosting_accounts,
                public.domain_custom_sections,
                public.social_media_accounts,
                public.product_subscriptions,
                public.subscription_payments,
                public.in_app_notifications;
        EXCEPTION 
            WHEN duplicate_object THEN
                RAISE NOTICE 'Tables are already part of the supabase_realtime publication.';
            WHEN OTHERS THEN
                RAISE NOTICE 'Notice adding tables to publication: %', SQLERRM;
        END;
    END IF;
END $$;


-- STEP 11: GRANT PERMISSIONS TO AUTHENTICATED AND ANON ROLES
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;

-- FINAL CONFIRMATION NOTICE
DO $$
DECLARE
    v_domains_count INT;
    v_emails_count INT;
    v_products_count INT;
BEGIN
    SELECT COUNT(*) INTO v_domains_count FROM public.domains;
    SELECT COUNT(*) INTO v_emails_count FROM public.domain_emails;
    SELECT COUNT(*) INTO v_products_count FROM public.product_subscriptions;
    RAISE NOTICE 'SUCCESS: Supabase Database Populated! Domains: %, Emails: %, Products: %', 
        v_domains_count, v_emails_count, v_products_count;
END $$;
