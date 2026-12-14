-- ==============================================================================
-- DUDEX INNOVATIONS COMPANY HUB — DATABASE MIGRATION
-- Features:
--   1. Domain Section 5: Important Notes (`public.domains.important_notes`)
--   2. Company Email Directory: Optional `domain_id` (`public.domain_emails`)
--      so standalone company emails (without a domain) store cleanly with passwords
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- STEP 1: ADD important_notes COLUMN TO public.domains
-- ------------------------------------------------------------------------------
ALTER TABLE public.domains
    ADD COLUMN IF NOT EXISTS important_notes TEXT;

-- ------------------------------------------------------------------------------
-- STEP 2: ALLOW OPTIONAL / NULLABLE domain_id ON public.domain_emails
-- ------------------------------------------------------------------------------
-- Enables adding standalone company emails from the Company Email page
-- when the user selects "None / Standalone (Does not belong to any domain)"
ALTER TABLE public.domain_emails
    ALTER COLUMN domain_id DROP NOT NULL;

-- Recreate foreign key with ON DELETE SET NULL so domain deletion preserves emails
-- as standalone records instead of wiping them or rejecting NULL domain_id
ALTER TABLE public.domain_emails
    DROP CONSTRAINT IF EXISTS fk_domain_emails_domain;

ALTER TABLE public.domain_emails
    ADD CONSTRAINT fk_domain_emails_domain
    FOREIGN KEY (domain_id) REFERENCES public.domains(id) ON DELETE SET NULL;

-- Helpful index for filtering emails by domain_id (including standalone NULL rows)
CREATE INDEX IF NOT EXISTS idx_domain_emails_domain_id
    ON public.domain_emails (domain_id);

-- ------------------------------------------------------------------------------
-- STEP 3: ENSURE REALTIME REPLICATION FOR INSTANT WEBSITE UPDATES
-- ------------------------------------------------------------------------------
DO $$
BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.domains;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

DO $$
BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.domain_emails;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

-- ------------------------------------------------------------------------------
-- STEP 4: VERIFICATION CHECK
-- ------------------------------------------------------------------------------
SELECT
    c.table_name,
    c.column_name,
    c.data_type,
    c.is_nullable
FROM information_schema.columns c
WHERE c.table_schema = 'public'
  AND (
    (c.table_name = 'domains' AND c.column_name = 'important_notes') OR
    (c.table_name = 'domain_emails' AND c.column_name = 'domain_id')
  )
ORDER BY c.table_name, c.column_name;
