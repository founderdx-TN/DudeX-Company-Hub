-- ==============================================================================
-- 02_custom_types_and_enums.sql
-- DudeX Innovations Company Hub - Production Database Architecture
-- Step 2: Define Strongly-Typed Enums & Domain Data Types
-- ==============================================================================

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'domain_status_enum') THEN
        CREATE TYPE public.domain_status_enum AS ENUM (
            'active',
            'expiring_soon',
            'expired',
            'needs_verification'
        );
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'email_provider_enum') THEN
        CREATE TYPE public.email_provider_enum AS ENUM (
            'zoho',
            'google',
            'outlook',
            'other'
        );
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'two_factor_status_enum') THEN
        CREATE TYPE public.two_factor_status_enum AS ENUM (
            'Enabled',
            'Disabled',
            'SMS',
            'App',
            'Authenticator',
            'Security Key',
            'Backup Codes'
        );
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'verification_status_enum') THEN
        CREATE TYPE public.verification_status_enum AS ENUM (
            'Verified',
            'Needs Verification'
        );
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'social_platform_enum') THEN
        CREATE TYPE public.social_platform_enum AS ENUM (
            'Instagram',
            'LinkedIn',
            'Facebook',
            'YouTube',
            'X',
            'Pinterest',
            'Threads',
            'Other'
        );
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'billing_frequency_enum') THEN
        CREATE TYPE public.billing_frequency_enum AS ENUM (
            'Monthly',
            'Quarterly',
            'Half-Yearly',
            'Yearly',
            'Custom',
            'One-Time'
        );
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_status_enum') THEN
        CREATE TYPE public.payment_status_enum AS ENUM (
            'Pending',
            'Payment Requested',
            'Partially Paid',
            'Paid',
            'Overdue',
            'Paused',
            'Cancelled'
        );
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'subscription_status_enum') THEN
        CREATE TYPE public.subscription_status_enum AS ENUM (
            'active',
            'paused',
            'development',
            'cancelled'
        );
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_method_enum') THEN
        CREATE TYPE public.payment_method_enum AS ENUM (
            'UPI',
            'Bank Transfer',
            'Credit Card',
            'Debit Card',
            'Cash',
            'PayPal',
            'Other'
        );
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'admin_role_enum') THEN
        CREATE TYPE public.admin_role_enum AS ENUM (
            'super_admin',
            'admin',
            'viewer'
        );
    END IF;
END $$;

DO $$
BEGIN
    RAISE NOTICE 'Step 02 Completed: Custom types and enums created successfully.';
END $$;
