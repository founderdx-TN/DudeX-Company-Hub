-- ==============================================================================
-- 04_primary_and_foreign_keys.sql
-- DudeX Innovations Company Hub - Production Database Architecture
-- Step 4: Add Foreign Keys, Unique Keys & Referential Integrity Constraints
-- ==============================================================================

-- 1. Unique Constraints
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uq_admin_users_auth_id') THEN
        ALTER TABLE public.admin_users ADD CONSTRAINT uq_admin_users_auth_id UNIQUE (auth_user_id);
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uq_admin_users_email') THEN
        ALTER TABLE public.admin_users ADD CONSTRAINT uq_admin_users_email UNIQUE (email);
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uq_domains_domain_name') THEN
        ALTER TABLE public.domains ADD CONSTRAINT uq_domains_domain_name UNIQUE (domain_name);
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uq_reminder_deliveries_occurrence') THEN
        ALTER TABLE public.reminder_deliveries ADD CONSTRAINT uq_reminder_deliveries_occurrence UNIQUE (occurrence_key);
    END IF;
END $$;

-- 2. Foreign Key: admin_users -> auth.users
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_admin_users_auth') THEN
        ALTER TABLE public.admin_users
        ADD CONSTRAINT fk_admin_users_auth
        FOREIGN KEY (auth_user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
    END IF;
END $$;

-- 3. Foreign Key: domain_emails -> domains (Optional; NULL allowed for standalone company emails)
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_domain_emails_domain') THEN
        ALTER TABLE public.domain_emails
        ADD CONSTRAINT fk_domain_emails_domain
        FOREIGN KEY (domain_id) REFERENCES public.domains(id) ON DELETE SET NULL;
    END IF;
END $$;

-- 4. Foreign Key: domain_github_accounts -> domains
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_domain_github_domain') THEN
        ALTER TABLE public.domain_github_accounts
        ADD CONSTRAINT fk_domain_github_domain
        FOREIGN KEY (domain_id) REFERENCES public.domains(id) ON DELETE CASCADE;
    END IF;
END $$;

-- 5. Foreign Key: domain_supabase_accounts -> domains
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_domain_supabase_domain') THEN
        ALTER TABLE public.domain_supabase_accounts
        ADD CONSTRAINT fk_domain_supabase_domain
        FOREIGN KEY (domain_id) REFERENCES public.domains(id) ON DELETE CASCADE;
    END IF;
END $$;

-- 6. Foreign Key: domain_hosting_accounts -> domains
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_domain_hosting_domain') THEN
        ALTER TABLE public.domain_hosting_accounts
        ADD CONSTRAINT fk_domain_hosting_domain
        FOREIGN KEY (domain_id) REFERENCES public.domains(id) ON DELETE CASCADE;
    END IF;
END $$;

-- 7. Foreign Key: domain_custom_sections -> domains
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_domain_custom_sections_domain') THEN
        ALTER TABLE public.domain_custom_sections
        ADD CONSTRAINT fk_domain_custom_sections_domain
        FOREIGN KEY (domain_id) REFERENCES public.domains(id) ON DELETE CASCADE;
    END IF;
END $$;

-- 8. Foreign Key: product_subscriptions -> domains (Optional link)
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_products_associated_domain') THEN
        ALTER TABLE public.product_subscriptions
        ADD CONSTRAINT fk_products_associated_domain
        FOREIGN KEY (associated_domain_id) REFERENCES public.domains(id) ON DELETE SET NULL;
    END IF;
END $$;

-- 9. Foreign Key: subscription_payments -> product_subscriptions
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_subscription_payments_subscription') THEN
        ALTER TABLE public.subscription_payments
        ADD CONSTRAINT fk_subscription_payments_subscription
        FOREIGN KEY (subscription_id) REFERENCES public.product_subscriptions(id) ON DELETE CASCADE;
    END IF;
END $$;

-- 10. Foreign Key: reminder_deliveries -> product_subscriptions
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_reminder_deliveries_subscription') THEN
        ALTER TABLE public.reminder_deliveries
        ADD CONSTRAINT fk_reminder_deliveries_subscription
        FOREIGN KEY (subscription_id) REFERENCES public.product_subscriptions(id) ON DELETE CASCADE;
    END IF;
END $$;

-- 11. Foreign Key: in_app_notifications -> product_subscriptions
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_notifications_subscription') THEN
        ALTER TABLE public.in_app_notifications
        ADD CONSTRAINT fk_notifications_subscription
        FOREIGN KEY (subscription_id) REFERENCES public.product_subscriptions(id) ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    RAISE NOTICE 'Step 04 Completed: Foreign keys and unique constraints verified successfully.';
END $$;
