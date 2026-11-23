-- ==============================================================================
-- 12_storage_policies.sql
-- DudeX Innovations Company Hub - Production Database Architecture
-- Step 12: Production Row Level Security for Storage Buckets
-- ==============================================================================

-- 1. domain-attachments: Strictly Protected Administrative Access
DROP POLICY IF EXISTS "storage_domain_attachments_select" ON storage.objects;
CREATE POLICY "storage_domain_attachments_select" ON storage.objects
FOR SELECT TO authenticated
USING (bucket_id = 'domain-attachments' AND public.is_admin());

DROP POLICY IF EXISTS "storage_domain_attachments_insert" ON storage.objects;
CREATE POLICY "storage_domain_attachments_insert" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'domain-attachments' AND public.is_admin());

DROP POLICY IF EXISTS "storage_domain_attachments_update" ON storage.objects;
CREATE POLICY "storage_domain_attachments_update" ON storage.objects
FOR UPDATE TO authenticated
USING (bucket_id = 'domain-attachments' AND public.is_admin())
WITH CHECK (bucket_id = 'domain-attachments' AND public.is_admin());

DROP POLICY IF EXISTS "storage_domain_attachments_delete" ON storage.objects;
CREATE POLICY "storage_domain_attachments_delete" ON storage.objects
FOR DELETE TO authenticated
USING (bucket_id = 'domain-attachments' AND public.is_admin());

-- 2. company-assets: Public Read, Admin Write
DROP POLICY IF EXISTS "storage_company_assets_select" ON storage.objects;
CREATE POLICY "storage_company_assets_select" ON storage.objects
FOR SELECT TO public
USING (bucket_id = 'company-assets');

DROP POLICY IF EXISTS "storage_company_assets_insert" ON storage.objects;
CREATE POLICY "storage_company_assets_insert" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'company-assets' AND public.is_admin());

DROP POLICY IF EXISTS "storage_company_assets_update" ON storage.objects;
CREATE POLICY "storage_company_assets_update" ON storage.objects
FOR UPDATE TO authenticated
USING (bucket_id = 'company-assets' AND public.is_admin())
WITH CHECK (bucket_id = 'company-assets' AND public.is_admin());

DROP POLICY IF EXISTS "storage_company_assets_delete" ON storage.objects;
CREATE POLICY "storage_company_assets_delete" ON storage.objects
FOR DELETE TO authenticated
USING (bucket_id = 'company-assets' AND public.is_admin());

-- 3. profile-avatars: Public Read, Admin Write
DROP POLICY IF EXISTS "storage_profile_avatars_select" ON storage.objects;
CREATE POLICY "storage_profile_avatars_select" ON storage.objects
FOR SELECT TO public
USING (bucket_id = 'profile-avatars');

DROP POLICY IF EXISTS "storage_profile_avatars_insert" ON storage.objects;
CREATE POLICY "storage_profile_avatars_insert" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'profile-avatars' AND public.is_admin());

DROP POLICY IF EXISTS "storage_profile_avatars_update" ON storage.objects;
CREATE POLICY "storage_profile_avatars_update" ON storage.objects
FOR UPDATE TO authenticated
USING (bucket_id = 'profile-avatars' AND public.is_admin())
WITH CHECK (bucket_id = 'profile-avatars' AND public.is_admin());

DROP POLICY IF EXISTS "storage_profile_avatars_delete" ON storage.objects;
CREATE POLICY "storage_profile_avatars_delete" ON storage.objects
FOR DELETE TO authenticated
USING (bucket_id = 'profile-avatars' AND public.is_admin());

DO $$
BEGIN
    RAISE NOTICE 'Step 12 Completed: Storage security policies deployed successfully.';
END $$;
