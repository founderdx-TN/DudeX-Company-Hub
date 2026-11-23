-- ==============================================================================
-- restore_complete_company_records.sql
-- DudeX Innovations Company Hub - Complete Disaster Recovery & Restoration Script
-- Idempotently restores all 5 domains, business emails, technical accounts,
-- dynamic custom portals (PhonePe, DGFT), social media handles, and product subscriptions.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. RESTORE CORPORATE DOMAINS (ALL 5 DOMAINS)
-- ------------------------------------------------------------------------------
INSERT INTO public.domains (
    id, project_name, business_name, domain_name, domain_provider,
    purchase_email, purchase_amount, currency, auto_renew,
    login_url, notes, status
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
ON CONFLICT (id) DO UPDATE SET
    project_name = EXCLUDED.project_name,
    business_name = EXCLUDED.business_name,
    domain_name = EXCLUDED.domain_name,
    domain_provider = EXCLUDED.domain_provider,
    purchase_email = EXCLUDED.purchase_email,
    purchase_amount = EXCLUDED.purchase_amount,
    currency = EXCLUDED.currency,
    auto_renew = EXCLUDED.auto_renew,
    login_url = EXCLUDED.login_url,
    notes = EXCLUDED.notes,
    status = EXCLUDED.status;

-- ------------------------------------------------------------------------------
-- 2. RESTORE BUSINESS EMAIL ACCOUNTS (ZOHO & GOOGLE WORKSPACE)
-- ------------------------------------------------------------------------------
INSERT INTO public.domain_emails (
    id, domain_id, provider, account_display_name, email,
    two_factor_status, verification_status
)
VALUES
    -- Dudexai Zoho
    ('email-dudexai-z1', 'dom-dudexai', 'zoho', 'Founder Mail', 'founder@dudexai.com', 'Enabled', 'Needs Verification'),
    ('email-dudexai-z2', 'dom-dudexai', 'zoho', 'Billing Support', 'billing@dudexai.com', 'Enabled', 'Needs Verification'),
    ('email-dudexai-z3', 'dom-dudexai', 'zoho', 'Developer Team', 'dev@dudexai.com', 'Enabled', 'Needs Verification'),
    ('email-dudexai-z4', 'dom-dudexai', 'zoho', 'General Inquiries', 'info@dudexai.com', 'Disabled', 'Needs Verification'),
    -- Dudexai Google
    ('email-dudexai-g1', 'dom-dudexai', 'google', 'Google Workspace Founder', 'founder@dudexai.com', 'Enabled', 'Needs Verification'),
    ('email-dudexai-g2', 'dom-dudexai', 'google', 'Google Workspace Operations', 'ops@dudexai.com', 'Enabled', 'Needs Verification'),
    ('email-dudexai-g3', 'dom-dudexai', 'google', 'Google Workspace Cloud Admin', 'admin@dudexai.com', 'Enabled', 'Needs Verification'),
    -- DudeX Innovations Google
    ('email-dudexin-g1', 'dom-dudexinnovations', 'google', 'DudeX Innovations Team', 'team@dudexinnovations.in', 'Enabled', 'Needs Verification'),
    -- Snaxia Zoho
    ('email-snaxia-z1', 'dom-snaxia', 'zoho', 'Snaxia Contact', 'contact@snaxia.in', 'Enabled', 'Needs Verification'),
    -- Ilm Smart Academy Google
    ('email-ilm-g1', 'dom-ilmsmartacademy', 'google', 'Academy Admissions', 'admissions@ilmsmartacademy.com', 'Enabled', 'Needs Verification'),
    -- Rez1 Google
    ('email-rez1-g1', 'dom-rez1', 'google', 'Rez1 Gateways', 'support@rez1.in', 'Enabled', 'Needs Verification')
ON CONFLICT (id) DO UPDATE SET
    account_display_name = EXCLUDED.account_display_name,
    email = EXCLUDED.email,
    two_factor_status = EXCLUDED.two_factor_status,
    verification_status = EXCLUDED.verification_status;

-- ------------------------------------------------------------------------------
-- 3. RESTORE GITHUB REPOSITORIES
-- ------------------------------------------------------------------------------
INSERT INTO public.domain_github_accounts (
    id, domain_id, account_name, username, login_email,
    repo_name, repo_url, main_branch, verification_status
)
VALUES
    ('gh-dudexai-1', 'dom-dudexai', 'DudeX AI Core', 'dudexai-dev', 'dev@dudexai.com', 'dudexai-platform', 'https://github.com/dudexai/dudexai-platform', 'main', 'Needs Verification'),
    ('gh-dudexin-1', 'dom-dudexinnovations', 'Corporate Portal', 'dudex-innovations', 'team@dudexinnovations.in', 'corporate-hub', 'https://github.com/dudexinnovations/corporate-hub', 'main', 'Needs Verification'),
    ('gh-snaxia-1', 'dom-snaxia', 'Snaxia Cloud Engine', 'snaxia-tech', 'thoufiq2005ahamed@gmail.com', 'snaxia-services', 'https://github.com/snaxia/snaxia-services', 'main', 'Needs Verification'),
    ('gh-ilm-1', 'dom-ilmsmartacademy', 'Academy LMS', 'ilm-smart-dev', 'thoufiq2005ahamed@gmail.com', 'ilm-lms', 'https://github.com/ilmsmart/ilm-lms', 'main', 'Needs Verification'),
    ('gh-rez1-1', 'dom-rez1', 'Rez1 Gateway Service', 'rez1-core', 'naveenjk.0701@gmail.com', 'rez1-payment-engine', 'https://github.com/rez1/rez1-payment-engine', 'main', 'Needs Verification')
ON CONFLICT (id) DO UPDATE SET
    account_name = EXCLUDED.account_name,
    repo_url = EXCLUDED.repo_url;

-- ------------------------------------------------------------------------------
-- 4. RESTORE SUPABASE ACCOUNTS
-- ------------------------------------------------------------------------------
INSERT INTO public.domain_supabase_accounts (
    id, domain_id, project_name, login_email, verification_status
)
VALUES
    ('sb-dudexai-1', 'dom-dudexai', 'DudeX AI Production Database', 'dev@dudexai.com', 'Needs Verification'),
    ('sb-dudexin-1', 'dom-dudexinnovations', 'Company Hub Backend', 'team@dudexinnovations.in', 'Needs Verification'),
    ('sb-snaxia-1', 'dom-snaxia', 'Snaxia Store DB', 'thoufiq2005ahamed@gmail.com', 'Needs Verification'),
    ('sb-ilm-1', 'dom-ilmsmartacademy', 'LMS Database Cluster', 'thoufiq2005ahamed@gmail.com', 'Needs Verification')
ON CONFLICT (id) DO UPDATE SET
    project_name = EXCLUDED.project_name,
    login_email = EXCLUDED.login_email;

-- ------------------------------------------------------------------------------
-- 5. RESTORE HOSTING ACCOUNTS
-- ------------------------------------------------------------------------------
INSERT INTO public.domain_hosting_accounts (
    id, domain_id, provider, custom_provider_name, account_email,
    website_url, deployment_status, verification_status
)
VALUES
    ('host-dudexai-1', 'dom-dudexai', 'Netlify', 'Netlify (Pro Team)', 'dev@dudexai.com', 'https://dudexai.com', 'Active', 'Needs Verification'),
    ('host-dudexin-1', 'dom-dudexinnovations', 'Cloudflare', 'Cloudflare (Business Plan)', 'team@dudexinnovations.in', 'https://dudexinnovations.in', 'Active', 'Needs Verification'),
    ('host-snaxia-1', 'dom-snaxia', 'Vercel', 'Vercel (Pro Plan)', 'thoufiq2005ahamed@gmail.com', 'https://snaxia.in', 'Active', 'Needs Verification'),
    ('host-ilm-1', 'dom-ilmsmartacademy', 'Hostinger', 'Hostinger (Cloud Startup)', 'thoufiq2005ahamed@gmail.com', 'https://ilmsmartacademy.com', 'Active', 'Needs Verification'),
    ('host-rez1-1', 'dom-rez1', 'Cloudflare', 'Cloudflare (Enterprise)', 'naveenjk.0701@gmail.com', 'https://rez1.in', 'Active', 'Needs Verification')
ON CONFLICT (id) DO UPDATE SET
    provider = EXCLUDED.provider,
    account_email = EXCLUDED.account_email,
    website_url = EXCLUDED.website_url;

-- ------------------------------------------------------------------------------
-- 6. RESTORE DYNAMIC CUSTOM BUSINESS SECTIONS (PHONEPE & DGFT IEC)
-- ------------------------------------------------------------------------------
INSERT INTO public.domain_custom_sections (
    id, domain_id, title, service_name, fields
)
VALUES
    (
        'cs-rez1-phonepe',
        'dom-rez1',
        'PhonePe Gateway Integration',
        'PhonePe Business API',
        '[
            {"id": "f1", "label": "Merchant ID", "value": "MERCHANTUAT_DUDEX", "type": "text"},
            {"id": "f2", "label": "Salt Key Index", "value": "1", "type": "number"},
            {"id": "f3", "label": "API Webhook URL", "value": "https://api.rez1.in/webhooks/phonepe", "type": "url"},
            {"id": "f4", "label": "Notes / Details", "value": "Production merchant payment gateway credentials.", "type": "text"}
        ]'::jsonb
    ),
    (
        'cs-rez1-dgft',
        'dom-rez1',
        'DGFT Import & Export Certificate',
        'Directorate General of Foreign Trade',
        '[
            {"id": "f5", "label": "IEC Code", "value": "07AAACD1234F1Z5", "type": "text"},
            {"id": "f6", "label": "Registration Date", "value": "2024-01-15", "type": "date"},
            {"id": "f7", "label": "Issuing Authority", "value": "Ministry of Commerce & Industry", "type": "text"},
            {"id": "f8", "label": "Notes / Details", "value": "Government registered international trade license records.", "type": "text"}
        ]'::jsonb
    )
ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    service_name = EXCLUDED.service_name,
    fields = EXCLUDED.fields;

-- ------------------------------------------------------------------------------
-- 7. RESTORE SOCIAL MEDIA ACCOUNTS (LINKEDIN & INSTAGRAM)
-- ------------------------------------------------------------------------------
INSERT INTO public.social_media_accounts (
    id, platform, business_name, account_name, username,
    login_email, password, two_factor_status, profile_url, verification_status
)
VALUES
    (
        'soc-linkedin-dudex',
        'LinkedIn',
        'DudeX Innovations',
        'DudeX Innovations Official',
        'dudexinnovations',
        'team@dudexinnovations.in',
        '',
        'Enabled',
        'https://www.linkedin.com/company/dudexinnovations',
        'Verified'
    ),
    (
        'soc-instagram-dudexai',
        'Instagram',
        'DudeX ai',
        'Dudexai',
        'dudexai',
        'founder@dudexai.com',
        'dude',
        'Enabled',
        'https://dudexai.com/',
        'Verified'
    )
ON CONFLICT (id) DO UPDATE SET
    username = EXCLUDED.username,
    password = EXCLUDED.password,
    profile_url = EXCLUDED.profile_url;

-- ------------------------------------------------------------------------------
-- 8. RESTORE CLIENT PRODUCT SUBSCRIPTIONS
-- ------------------------------------------------------------------------------
INSERT INTO public.product_subscriptions (
    id, name, associated_domain_id, associated_domain_name,
    subscription_amount, currency, subscription_type, subscription_start_date,
    renewal_date, renewal_time, renewal_day, billing_frequency,
    customer, reminder_config, payment_status
)
VALUES
    (
        'prod-dudexai-ai-suite',
        'DudeX Enterprise AI Suite',
        'dom-dudexai',
        'dudexai.com',
        15000.00,
        'INR',
        'Recurring',
        '2024-01-01',
        '2026-11-23',
        '09:00',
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
            "recipientEmails": ["billing@globaltech.com", "founderdx@gmail.com"],
            "advanceDays": [7, 3, 1, 0],
            "reminderTime": "09:00"
        }'::jsonb,
        'Pending'
    ),
    (
        'prod-ilmsmart-lms',
        'Ilm Smart Academy LMS Portal',
        'dom-ilmsmartacademy',
        'ilmsmartacademy.com',
        8500.00,
        'INR',
        'Recurring',
        '2024-01-01',
        '2026-12-01',
        '09:00',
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
            "recipientEmails": ["trustees@smartedu.org", "founderdx@gmail.com"],
            "advanceDays": [7, 3, 1, 0],
            "reminderTime": "09:00"
        }'::jsonb,
        'Pending'
    )
ON CONFLICT (id) DO UPDATE SET
    subscription_amount = EXCLUDED.subscription_amount,
    renewal_date = EXCLUDED.renewal_date,
    customer = EXCLUDED.customer,
    reminder_config = EXCLUDED.reminder_config;

-- ------------------------------------------------------------------------------
-- 9. NOTIFY COMPLETION
-- ------------------------------------------------------------------------------
DO $$
BEGIN
    RAISE NOTICE 'Disaster Recovery Complete: All 5 corporate domains, technical accounts, custom sections, social media, and products successfully restored!';
END $$;
