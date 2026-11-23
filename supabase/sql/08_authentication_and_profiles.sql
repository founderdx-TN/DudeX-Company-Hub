-- ==============================================================================
-- 08_authentication_and_profiles.sql
-- DudeX Innovations Company Hub - Production Database Architecture
-- Step 8: Supabase Auth Integration, Role Verification & Profile Provisioning
-- ==============================================================================

-- 1. Super Admin Helper (Non-recursive SECURITY DEFINER)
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
          AND a.is_active IS TRUE
    );
END;
$$;

REVOKE ALL ON FUNCTION public.is_super_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated, service_role, postgres;

-- 2. Standard Admin Helper (Non-recursive SECURITY DEFINER)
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
          AND a.is_active IS TRUE
    );
END;
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role, postgres;

-- 3. Current User Role Getter
CREATE OR REPLACE FUNCTION public.current_admin_role()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
STABLE
AS $$
DECLARE
    v_role TEXT;
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN NULL;
    END IF;

    SELECT role::TEXT INTO v_role
    FROM public.admin_users
    WHERE auth_user_id = auth.uid()
      AND is_active IS TRUE
    LIMIT 1;

    RETURN v_role;
END;
$$;

REVOKE ALL ON FUNCTION public.current_admin_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_admin_role() TO authenticated, service_role, postgres;

-- 4. Auth Sign-Up Hook: Automatic Super Admin Provisioning for Founder
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    v_is_first_user BOOLEAN;
    v_assigned_role public.admin_role_enum := 'admin';
BEGIN
    -- Check if first user in database
    SELECT NOT EXISTS (SELECT 1 FROM public.admin_users) INTO v_is_first_user;

    -- If founder email or first registered user, promote to super_admin
    IF v_is_first_user OR LOWER(NEW.email) = 'founderdx@gmail.com' THEN
        v_assigned_role := 'super_admin';
    END IF;

    INSERT INTO public.admin_users (
        auth_user_id,
        email,
        role,
        is_active
    )
    VALUES (
        NEW.id,
        NEW.email,
        v_assigned_role,
        TRUE
    )
    ON CONFLICT (auth_user_id) DO UPDATE
    SET email = EXCLUDED.email,
        updated_at = NOW();

    -- Ensure admin profile row exists
    INSERT INTO public.admin_profile (
        id,
        official_email,
        account_name
    )
    VALUES (
        'primary_admin',
        NEW.email,
        'Founder & Administrator'
    )
    ON CONFLICT (id) DO UPDATE
    SET official_email = EXCLUDED.official_email,
        updated_at = NOW();

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

DO $$
BEGIN
    RAISE NOTICE 'Step 08 Completed: Authentication hooks and role checkers initialized successfully.';
END $$;
