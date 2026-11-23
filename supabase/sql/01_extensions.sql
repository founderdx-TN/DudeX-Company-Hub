-- ==============================================================================
-- 01_extensions.sql
-- DudeX Innovations Company Hub - Production Database Architecture
-- Step 1: Enable Cryptographic, UUID, and Scheduled Networking Extensions
-- ==============================================================================

-- 1. UUID generation extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA extensions;

-- 2. Pgcrypto for industry-standard symmetric and asymmetric credential encryption
CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA extensions;

-- 3. pg_net for asynchronous non-blocking HTTP worker invocations
CREATE EXTENSION IF NOT EXISTS "pg_net" WITH SCHEMA extensions;

-- 4. pg_cron for recurring scheduled database jobs (subscription renewals & outbox processing)
CREATE EXTENSION IF NOT EXISTS "pg_cron" WITH SCHEMA extensions;

-- Verification query
DO $$
BEGIN
    RAISE NOTICE 'Step 01 Completed: Required PostgreSQL extensions enabled successfully.';
END $$;
