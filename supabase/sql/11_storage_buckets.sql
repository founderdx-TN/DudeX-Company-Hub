-- ==============================================================================
-- 11_storage_buckets.sql
-- DudeX Innovations Company Hub - Production Database Architecture
-- Step 11: Configure Supabase Storage Buckets
-- ==============================================================================

-- 1. domain-attachments: Private Bucket for Legal & Technical Attachments
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'domain-attachments',
    'domain-attachments',
    FALSE,
    10485760, -- 10MB
    ARRAY['application/pdf', 'image/png', 'image/jpeg', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 2. company-assets: Public Bucket for Corporate Branding & Logos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'company-assets',
    'company-assets',
    TRUE,
    5242880, -- 5MB
    ARRAY['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 3. profile-avatars: Public Bucket for Administrator Profile Pictures
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'profile-avatars',
    'profile-avatars',
    TRUE,
    2097152, -- 2MB
    ARRAY['image/png', 'image/jpeg', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DO $$
BEGIN
    RAISE NOTICE 'Step 11 Completed: Storage buckets created and configured successfully.';
END $$;
