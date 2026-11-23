-- ==============================================================================
-- 07_triggers.sql
-- DudeX Innovations Company Hub - Production Database Architecture
-- Step 7: Automatic Timestamp & Transparent Encryption Triggers
-- ==============================================================================

-- 1. Automatic Timestamp Triggers
DROP TRIGGER IF EXISTS set_admin_users_updated_at ON public.admin_users;
CREATE TRIGGER set_admin_users_updated_at
BEFORE UPDATE ON public.admin_users
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS set_admin_profile_updated_at ON public.admin_profile;
CREATE TRIGGER set_admin_profile_updated_at
BEFORE UPDATE ON public.admin_profile
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS set_domains_updated_at ON public.domains;
CREATE TRIGGER set_domains_updated_at
BEFORE UPDATE ON public.domains
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS set_domain_emails_updated_at ON public.domain_emails;
CREATE TRIGGER set_domain_emails_updated_at
BEFORE UPDATE ON public.domain_emails
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS set_domain_github_updated_at ON public.domain_github_accounts;
CREATE TRIGGER set_domain_github_updated_at
BEFORE UPDATE ON public.domain_github_accounts
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS set_domain_supabase_updated_at ON public.domain_supabase_accounts;
CREATE TRIGGER set_domain_supabase_updated_at
BEFORE UPDATE ON public.domain_supabase_accounts
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS set_domain_hosting_updated_at ON public.domain_hosting_accounts;
CREATE TRIGGER set_domain_hosting_updated_at
BEFORE UPDATE ON public.domain_hosting_accounts
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS set_domain_custom_sections_updated_at ON public.domain_custom_sections;
CREATE TRIGGER set_domain_custom_sections_updated_at
BEFORE UPDATE ON public.domain_custom_sections
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS set_social_media_updated_at ON public.social_media_accounts;
CREATE TRIGGER set_social_media_updated_at
BEFORE UPDATE ON public.social_media_accounts
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS set_product_subscriptions_updated_at ON public.product_subscriptions;
CREATE TRIGGER set_product_subscriptions_updated_at
BEFORE UPDATE ON public.product_subscriptions
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS set_reminder_deliveries_updated_at ON public.reminder_deliveries;
CREATE TRIGGER set_reminder_deliveries_updated_at
BEFORE UPDATE ON public.reminder_deliveries
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 2. Transparent Automated Credential Encryption Trigger Functions

-- Domains Trigger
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

-- Domain Business Emails Trigger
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

-- GitHub Repositories Trigger
CREATE OR REPLACE FUNCTION public.trg_encrypt_domain_github()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.password_or_secret IS NOT NULL AND NEW.password_or_secret <> '' AND NEW.password_or_secret NOT LIKE 'enc:%' THEN
        NEW.password_or_secret := public.encrypt_credential(NEW.password_or_secret);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_encrypt_domain_github_trigger ON public.domain_github_accounts;
CREATE TRIGGER trg_encrypt_domain_github_trigger
BEFORE INSERT OR UPDATE OF password_or_secret ON public.domain_github_accounts
FOR EACH ROW EXECUTE FUNCTION public.trg_encrypt_domain_github();

-- Supabase Accounts Trigger
CREATE OR REPLACE FUNCTION public.trg_encrypt_domain_supabase()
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

DROP TRIGGER IF EXISTS trg_encrypt_domain_supabase_trigger ON public.domain_supabase_accounts;
CREATE TRIGGER trg_encrypt_domain_supabase_trigger
BEFORE INSERT OR UPDATE OF password, service_role_key ON public.domain_supabase_accounts
FOR EACH ROW EXECUTE FUNCTION public.trg_encrypt_domain_supabase();

-- Hosting Accounts Trigger
CREATE OR REPLACE FUNCTION public.trg_encrypt_domain_hosting()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.password IS NOT NULL AND NEW.password <> '' AND NEW.password NOT LIKE 'enc:%' THEN
        NEW.password := public.encrypt_credential(NEW.password);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_encrypt_domain_hosting_trigger ON public.domain_hosting_accounts;
CREATE TRIGGER trg_encrypt_domain_hosting_trigger
BEFORE INSERT OR UPDATE OF password ON public.domain_hosting_accounts
FOR EACH ROW EXECUTE FUNCTION public.trg_encrypt_domain_hosting();

-- Social Media Accounts Trigger
CREATE OR REPLACE FUNCTION public.trg_encrypt_social_media()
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

DROP TRIGGER IF EXISTS trg_encrypt_social_media_trigger ON public.social_media_accounts;
CREATE TRIGGER trg_encrypt_social_media_trigger
BEFORE INSERT OR UPDATE OF password, backup_codes ON public.social_media_accounts
FOR EACH ROW EXECUTE FUNCTION public.trg_encrypt_social_media();

DO $$
BEGIN
    RAISE NOTICE 'Step 07 Completed: Automatic timestamp and encryption triggers attached successfully.';
END $$;
