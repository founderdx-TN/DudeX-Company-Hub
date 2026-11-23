-- ==============================================================================
-- 10_rls_policies.sql
-- DudeX Innovations Company Hub - Production Database Architecture
-- Step 10: Production Row Level Security Policies (Zero Unrestricted Access)
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. admin_users Policies (Strict RBAC: Self-Promotion Protection)
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "admin_users_select" ON public.admin_users;
CREATE POLICY "admin_users_select" ON public.admin_users
FOR SELECT TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "admin_users_insert" ON public.admin_users;
CREATE POLICY "admin_users_insert" ON public.admin_users
FOR INSERT TO authenticated
WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "admin_users_update" ON public.admin_users;
CREATE POLICY "admin_users_update" ON public.admin_users
FOR UPDATE TO authenticated
USING (public.is_super_admin())
WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "admin_users_delete" ON public.admin_users;
CREATE POLICY "admin_users_delete" ON public.admin_users
FOR DELETE TO authenticated
USING (public.is_super_admin());

-- ------------------------------------------------------------------------------
-- 2. admin_profile Policies
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "admin_profile_select" ON public.admin_profile;
CREATE POLICY "admin_profile_select" ON public.admin_profile
FOR SELECT TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "admin_profile_update" ON public.admin_profile;
CREATE POLICY "admin_profile_update" ON public.admin_profile
FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- ------------------------------------------------------------------------------
-- 3. domains Policies
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "domains_select" ON public.domains;
CREATE POLICY "domains_select" ON public.domains
FOR SELECT TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "domains_insert" ON public.domains;
CREATE POLICY "domains_insert" ON public.domains
FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "domains_update" ON public.domains;
CREATE POLICY "domains_update" ON public.domains
FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "domains_delete" ON public.domains;
CREATE POLICY "domains_delete" ON public.domains
FOR DELETE TO authenticated
USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- 4. domain_emails Policies
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "domain_emails_select" ON public.domain_emails;
CREATE POLICY "domain_emails_select" ON public.domain_emails
FOR SELECT TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "domain_emails_insert" ON public.domain_emails;
CREATE POLICY "domain_emails_insert" ON public.domain_emails
FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "domain_emails_update" ON public.domain_emails;
CREATE POLICY "domain_emails_update" ON public.domain_emails
FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "domain_emails_delete" ON public.domain_emails;
CREATE POLICY "domain_emails_delete" ON public.domain_emails
FOR DELETE TO authenticated
USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- 5. domain_github_accounts Policies
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "domain_github_select" ON public.domain_github_accounts;
CREATE POLICY "domain_github_select" ON public.domain_github_accounts
FOR SELECT TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "domain_github_insert" ON public.domain_github_accounts;
CREATE POLICY "domain_github_insert" ON public.domain_github_accounts
FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "domain_github_update" ON public.domain_github_accounts;
CREATE POLICY "domain_github_update" ON public.domain_github_accounts
FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "domain_github_delete" ON public.domain_github_accounts;
CREATE POLICY "domain_github_delete" ON public.domain_github_accounts
FOR DELETE TO authenticated
USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- 6. domain_supabase_accounts Policies
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "domain_supabase_select" ON public.domain_supabase_accounts;
CREATE POLICY "domain_supabase_select" ON public.domain_supabase_accounts
FOR SELECT TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "domain_supabase_insert" ON public.domain_supabase_accounts;
CREATE POLICY "domain_supabase_insert" ON public.domain_supabase_accounts
FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "domain_supabase_update" ON public.domain_supabase_accounts;
CREATE POLICY "domain_supabase_update" ON public.domain_supabase_accounts
FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "domain_supabase_delete" ON public.domain_supabase_accounts;
CREATE POLICY "domain_supabase_delete" ON public.domain_supabase_accounts
FOR DELETE TO authenticated
USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- 7. domain_hosting_accounts Policies
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "domain_hosting_select" ON public.domain_hosting_accounts;
CREATE POLICY "domain_hosting_select" ON public.domain_hosting_accounts
FOR SELECT TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "domain_hosting_insert" ON public.domain_hosting_accounts;
CREATE POLICY "domain_hosting_insert" ON public.domain_hosting_accounts
FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "domain_hosting_update" ON public.domain_hosting_accounts;
CREATE POLICY "domain_hosting_update" ON public.domain_hosting_accounts
FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "domain_hosting_delete" ON public.domain_hosting_accounts;
CREATE POLICY "domain_hosting_delete" ON public.domain_hosting_accounts
FOR DELETE TO authenticated
USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- 8. domain_custom_sections Policies
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "domain_custom_sections_select" ON public.domain_custom_sections;
CREATE POLICY "domain_custom_sections_select" ON public.domain_custom_sections
FOR SELECT TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "domain_custom_sections_insert" ON public.domain_custom_sections;
CREATE POLICY "domain_custom_sections_insert" ON public.domain_custom_sections
FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "domain_custom_sections_update" ON public.domain_custom_sections;
CREATE POLICY "domain_custom_sections_update" ON public.domain_custom_sections
FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "domain_custom_sections_delete" ON public.domain_custom_sections;
CREATE POLICY "domain_custom_sections_delete" ON public.domain_custom_sections
FOR DELETE TO authenticated
USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- 9. social_media_accounts Policies
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "social_media_select" ON public.social_media_accounts;
CREATE POLICY "social_media_select" ON public.social_media_accounts
FOR SELECT TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "social_media_insert" ON public.social_media_accounts;
CREATE POLICY "social_media_insert" ON public.social_media_accounts
FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "social_media_update" ON public.social_media_accounts;
CREATE POLICY "social_media_update" ON public.social_media_accounts
FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "social_media_delete" ON public.social_media_accounts;
CREATE POLICY "social_media_delete" ON public.social_media_accounts
FOR DELETE TO authenticated
USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- 10. product_subscriptions Policies
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "products_select" ON public.product_subscriptions;
CREATE POLICY "products_select" ON public.product_subscriptions
FOR SELECT TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "products_insert" ON public.product_subscriptions;
CREATE POLICY "products_insert" ON public.product_subscriptions
FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "products_update" ON public.product_subscriptions;
CREATE POLICY "products_update" ON public.product_subscriptions
FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "products_delete" ON public.product_subscriptions;
CREATE POLICY "products_delete" ON public.product_subscriptions
FOR DELETE TO authenticated
USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- 11. subscription_payments Policies
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "subscription_payments_select" ON public.subscription_payments;
CREATE POLICY "subscription_payments_select" ON public.subscription_payments
FOR SELECT TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "subscription_payments_insert" ON public.subscription_payments;
CREATE POLICY "subscription_payments_insert" ON public.subscription_payments
FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "subscription_payments_delete" ON public.subscription_payments;
CREATE POLICY "subscription_payments_delete" ON public.subscription_payments
FOR DELETE TO authenticated
USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- 12. in_app_notifications Policies
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "notifications_select" ON public.in_app_notifications;
CREATE POLICY "notifications_select" ON public.in_app_notifications
FOR SELECT TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "notifications_insert" ON public.in_app_notifications;
CREATE POLICY "notifications_insert" ON public.in_app_notifications
FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "notifications_update" ON public.in_app_notifications;
CREATE POLICY "notifications_update" ON public.in_app_notifications
FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "notifications_delete" ON public.in_app_notifications;
CREATE POLICY "notifications_delete" ON public.in_app_notifications
FOR DELETE TO authenticated
USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- 13. activity_logs Policies (Append-Only Immutable Audit Log)
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "activity_logs_select" ON public.activity_logs;
CREATE POLICY "activity_logs_select" ON public.activity_logs
FOR SELECT TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "activity_logs_insert" ON public.activity_logs;
CREATE POLICY "activity_logs_insert" ON public.activity_logs
FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

-- Note: No UPDATE or DELETE policy on activity_logs to guarantee tamper-proof audit trail

-- ------------------------------------------------------------------------------
-- 14. qr_records Policies
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "qr_records_select" ON public.qr_records;
CREATE POLICY "qr_records_select" ON public.qr_records
FOR SELECT TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "qr_records_insert" ON public.qr_records;
CREATE POLICY "qr_records_insert" ON public.qr_records
FOR INSERT TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "qr_records_delete" ON public.qr_records;
CREATE POLICY "qr_records_delete" ON public.qr_records
FOR DELETE TO authenticated
USING (public.is_admin());

DO $$
BEGIN
    RAISE NOTICE 'Step 10 Completed: Comprehensive Row Level Security policies applied.';
END $$;
