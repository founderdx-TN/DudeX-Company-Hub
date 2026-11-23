-- ==============================================================================
-- 05_indexes_and_constraints.sql
-- DudeX Innovations Company Hub - Production Database Architecture
-- Step 5: High-Performance B-Tree Indexes & Table Constraints
-- ==============================================================================

-- 1. Foreign Key Performance Indexes (Eliminate Sequential Scans on Joins)
CREATE INDEX IF NOT EXISTS idx_domain_emails_domain_id ON public.domain_emails(domain_id);
CREATE INDEX IF NOT EXISTS idx_domain_github_domain_id ON public.domain_github_accounts(domain_id);
CREATE INDEX IF NOT EXISTS idx_domain_supabase_domain_id ON public.domain_supabase_accounts(domain_id);
CREATE INDEX IF NOT EXISTS idx_domain_hosting_domain_id ON public.domain_hosting_accounts(domain_id);
CREATE INDEX IF NOT EXISTS idx_domain_custom_sections_domain_id ON public.domain_custom_sections(domain_id);
CREATE INDEX IF NOT EXISTS idx_subscription_payments_sub_id ON public.subscription_payments(subscription_id);
CREATE INDEX IF NOT EXISTS idx_notifications_sub_id ON public.in_app_notifications(subscription_id);
CREATE INDEX IF NOT EXISTS idx_deliveries_sub_id ON public.reminder_deliveries(subscription_id);

-- 2. Domain Search & Filter Indexes
CREATE INDEX IF NOT EXISTS idx_domains_status ON public.domains(status);
CREATE INDEX IF NOT EXISTS idx_domains_renewal_date ON public.domains(renewal_date);
CREATE INDEX IF NOT EXISTS idx_domains_domain_name ON public.domains(domain_name);

-- 3. Business Email Fast Lookup Indexes
CREATE INDEX IF NOT EXISTS idx_domain_emails_email ON public.domain_emails(email);
CREATE INDEX IF NOT EXISTS idx_domain_emails_provider ON public.domain_emails(provider);

-- 4. Social Media Platform & Handle Indexes
CREATE INDEX IF NOT EXISTS idx_social_platform ON public.social_media_accounts(platform);
CREATE INDEX IF NOT EXISTS idx_social_username ON public.social_media_accounts(username);

-- 5. Product Subscriptions & Renewal Engine Indexes
CREATE INDEX IF NOT EXISTS idx_products_status ON public.product_subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_products_renewal_date ON public.product_subscriptions(renewal_date);
CREATE INDEX IF NOT EXISTS idx_products_payment_status ON public.product_subscriptions(payment_status);

-- 6. Notification Query & Sort Indexes
CREATE INDEX IF NOT EXISTS idx_notifications_read ON public.in_app_notifications(read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at_desc ON public.in_app_notifications(created_at DESC);

-- 7. Outbox Queue Worker Compound Index
CREATE INDEX IF NOT EXISTS idx_reminder_deliveries_queue 
ON public.reminder_deliveries(status, scheduled_for) 
WHERE status = 'pending';

-- 8. Audit Trail Index
CREATE INDEX IF NOT EXISTS idx_activity_logs_entity ON public.activity_logs(entity_type, timestamp DESC);

DO $$
BEGIN
    RAISE NOTICE 'Step 05 Completed: All database indexes created successfully.';
END $$;
