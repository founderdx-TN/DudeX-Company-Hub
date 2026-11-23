-- ==============================================================================
-- 09_rls_enablement.sql
-- DudeX Innovations Company Hub - Production Database Architecture
-- Step 9: Enable Row Level Security (RLS) on All Exposed Tables
-- ==============================================================================

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_profile ENABLE ROW LEVEL SECURITY;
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
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qr_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cron_execution_logs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    RAISE NOTICE 'Step 09 Completed: Row Level Security enabled across all 16 tables.';
END $$;
