-- =========================================================
-- DudeX Innovations - WhatsApp Reminder System
-- Additive migration: creates four new tables only.
-- Does not modify existing application tables or functions.
-- =========================================================

-- 1. WhatsApp reminder configuration
CREATE TABLE IF NOT EXISTS public.whatsapp_reminder_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    subscription_id TEXT NOT NULL UNIQUE,

    reminder_title TEXT NOT NULL,
    reminder_description TEXT NOT NULL,

    frequency TEXT NOT NULL
        CHECK (frequency IN ('weekly', 'monthly', 'yearly')),

    -- Weekly: 0 = Sunday, 1 = Monday ... 6 = Saturday.
    weekday INTEGER CHECK (weekday BETWEEN 0 AND 6),

    -- Monthly: 1-31.
    month_day INTEGER CHECK (month_day BETWEEN 1 AND 31),

    -- Yearly: 1-12.
    month_number INTEGER CHECK (month_number BETWEEN 1 AND 12),

    -- Yearly day: 1-31.
    year_day INTEGER CHECK (year_day BETWEEN 1 AND 31),

    reminder_time TIME NOT NULL DEFAULT '09:00:00',
    timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',

    enabled BOOLEAN NOT NULL DEFAULT FALSE,

    last_scheduled_at TIMESTAMPTZ,
    next_scheduled_at TIMESTAMPTZ,
    last_sent_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT whatsapp_schedule_fields_valid CHECK (
        (
            frequency = 'weekly'
            AND weekday IS NOT NULL
            AND month_day IS NULL
            AND month_number IS NULL
            AND year_day IS NULL
        )
        OR
        (
            frequency = 'monthly'
            AND weekday IS NULL
            AND month_day IS NOT NULL
            AND month_number IS NULL
            AND year_day IS NULL
        )
        OR
        (
            frequency = 'yearly'
            AND weekday IS NULL
            AND month_day IS NULL
            AND month_number IS NOT NULL
            AND year_day IS NOT NULL
        )
    )
);


-- 2. WhatsApp recipients
CREATE TABLE IF NOT EXISTS public.whatsapp_reminder_recipients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    config_id UUID NOT NULL
        REFERENCES public.whatsapp_reminder_configs(id)
        ON DELETE CASCADE,

    recipient_slot INTEGER NOT NULL
        CHECK (recipient_slot BETWEEN 1 AND 3),

    phone_number TEXT NOT NULL
        CHECK (phone_number ~ '^\+[1-9][0-9]{7,14}$'),

    consent_given BOOLEAN NOT NULL DEFAULT FALSE,
    consent_at TIMESTAMPTZ,

    verified BOOLEAN NOT NULL DEFAULT FALSE,
    active BOOLEAN NOT NULL DEFAULT TRUE,

    opted_out_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (config_id, recipient_slot),
    UNIQUE (config_id, phone_number),

    CONSTRAINT whatsapp_consent_timestamp_valid CHECK (
        consent_given = FALSE OR consent_at IS NOT NULL
    )
);


-- 3. WhatsApp message and delivery history
CREATE TABLE IF NOT EXISTS public.whatsapp_message_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    config_id UUID
        REFERENCES public.whatsapp_reminder_configs(id)
        ON DELETE SET NULL,

    recipient_id UUID
        REFERENCES public.whatsapp_reminder_recipients(id)
        ON DELETE SET NULL,

    subscription_id TEXT,

    occurrence_key TEXT NOT NULL UNIQUE,

    message_type TEXT NOT NULL DEFAULT 'scheduled'
        CHECK (
            message_type IN (
                'scheduled',
                'test',
                'backup_reminder'
            )
        ),

    delivery_status TEXT NOT NULL DEFAULT 'pending'
        CHECK (
            delivery_status IN (
                'pending',
                'processing',
                'sent',
                'delivered',
                'read',
                'failed',
                'cancelled'
            )
        ),

    meta_message_id TEXT UNIQUE,

    scheduled_for TIMESTAMPTZ,
    sent_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    read_at TIMESTAMPTZ,
    failed_at TIMESTAMPTZ,

    error_code TEXT,
    error_message TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- 4. Confirmed backup events
CREATE TABLE IF NOT EXISTS public.whatsapp_backup_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    subscription_id TEXT NOT NULL,

    backup_reference TEXT NOT NULL UNIQUE,

    backup_scope TEXT NOT NULL DEFAULT 'subscription'
        CHECK (
            backup_scope IN (
                'subscription',
                'full_company'
            )
        ),

    backup_completed_at TIMESTAMPTZ NOT NULL,

    renewal_date_snapshot DATE NOT NULL,

    -- Seven calendar days before renewal.
    reminder_due_at TIMESTAMPTZ NOT NULL,

    event_status TEXT NOT NULL DEFAULT 'pending'
        CHECK (
            event_status IN (
                'pending',
                'scheduled',
                'sent',
                'skipped',
                'failed'
            )
        ),

    message_log_id UUID
        REFERENCES public.whatsapp_message_logs(id)
        ON DELETE SET NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- =========================================================
-- Indexes
-- =========================================================

CREATE INDEX IF NOT EXISTS idx_whatsapp_configs_subscription
    ON public.whatsapp_reminder_configs(subscription_id);

CREATE INDEX IF NOT EXISTS idx_whatsapp_recipients_config
    ON public.whatsapp_reminder_recipients(config_id);

CREATE INDEX IF NOT EXISTS idx_whatsapp_logs_status_schedule
    ON public.whatsapp_message_logs(delivery_status, scheduled_for);

CREATE INDEX IF NOT EXISTS idx_whatsapp_logs_subscription
    ON public.whatsapp_message_logs(subscription_id);

CREATE INDEX IF NOT EXISTS idx_whatsapp_backup_events_due
    ON public.whatsapp_backup_events(event_status, reminder_due_at);


-- =========================================================
-- Row Level Security
-- Only the four new WhatsApp tables are affected.
-- =========================================================

ALTER TABLE public.whatsapp_reminder_configs
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.whatsapp_reminder_recipients
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.whatsapp_message_logs
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.whatsapp_backup_events
    ENABLE ROW LEVEL SECURITY;


-- Remove only these WhatsApp policies if they already exist.
DROP POLICY IF EXISTS "WhatsApp configs admin access"
    ON public.whatsapp_reminder_configs;

DROP POLICY IF EXISTS "WhatsApp recipients admin access"
    ON public.whatsapp_reminder_recipients;

DROP POLICY IF EXISTS "WhatsApp logs admin access"
    ON public.whatsapp_message_logs;

DROP POLICY IF EXISTS "WhatsApp backup events admin access"
    ON public.whatsapp_backup_events;


-- Admin-only policies
CREATE POLICY "WhatsApp configs admin access"
ON public.whatsapp_reminder_configs
FOR ALL TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY "WhatsApp recipients admin access"
ON public.whatsapp_reminder_recipients
FOR ALL TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY "WhatsApp logs admin access"
ON public.whatsapp_message_logs
FOR ALL TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY "WhatsApp backup events admin access"
ON public.whatsapp_backup_events
FOR ALL TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());


-- =========================================================
-- End of WhatsApp migration
-- =========================================================