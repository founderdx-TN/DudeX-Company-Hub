# DudeX Innovations Company Hub — Automated Email Dispatch & Reminder Workflow

**Document Version:** 1.0.0  
**Target Environment:** DudeX Innovations Production Infrastructure  
**Core Technologies:** Supabase (PostgreSQL 15+), `pg_net`, `pg_cron`, Resend API, React 18, Supabase Realtime  

---

## 1. Executive Overview

The **DudeX Innovations Automated Renewal Reminder Engine** provides reliable, zero-miss notification delivery for recurring client subscriptions across all company domains and subsidiaries.

The system utilizes a **Cloud-Native Dual Architecture**:
1. **Serverless Background Automation (Primary)**: Runs directly inside the Supabase PostgreSQL database using `pg_cron` and `pg_net`. Reminders are dispatched autonomously on the exact scheduled date and time—even when no administrator is logged in or browsing the website.
2. **Interactive Management & Testing (UI Layer)**: The web dashboard provides immediate outbox inspection, test reminder dispatches, Realtime bell notifications, and in-depth configuration.

---

## 2. System Architecture & Workflow Diagram

```mermaid
flowchart TD
    subgraph UI["DudeX Innovations Web Dashboard (Frontend)"]
        A["Admin creates/updates Subscription<br/>(Sets Renewal Date, Time & Recipients)"] --> B["Save to Supabase"]
        T["Click 'Send Test Reminder'"] --> C["Instant Supabase RPC Trigger"]
    end

    subgraph DB["Supabase PostgreSQL Database"]
        B --> PS[("public.product_subscriptions")]
        
        CRON["pg_cron Scheduler<br/>(Fires daily at 09:00 AM IST)"] --> SCAN["public.process_due_subscription_reminders()"]
        PS --> SCAN
        
        SCAN -->|"Match: Due Today or Advance Alert (7, 3, 1 d)"| DISP["public.dispatch_subscription_reminder_now(id)"]
        C --> DISP
        
        DISP --> OUTBOX[("public.reminder_deliveries<br/>(Transactional Outbox)")]
        DISP --> NOTIF[("public.in_app_notifications<br/>(Admin Bell Alerts)")]
        
        DISP --> NET["pg_net Extension<br/>(Asynchronous HTTP POST)"]
    end

    subgraph CLOUD["External Delivery Providers"]
        NET -->|"HTTPS POST to api.resend.com/emails"| RESEND["Resend Email API Engine"]
        RESEND --> INBOX1["Customer Inbox<br/>(client@company.com)"]
        RESEND --> INBOX2["Founder / Accounts Inbox<br/>(founderdx@gmail.com)"]
        RESEND --> INBOX3["Technical Reps / Alert Mail IDs"]
    end

    subgraph REALTIME["Supabase Realtime Pub/Sub"]
        OUTBOX -.->|"Realtime Stream"| UI
        NOTIF -.->|"Bell Icon Update"| UI
    end
```

---

## 3. Database Tables & Data Structures

### 3.1. `public.product_subscriptions`
Stores subscription metadata, billing schedules, and recipient mail settings.

| Column | Type | Description |
| :--- | :--- | :--- |
| `id` | `TEXT PRIMARY KEY` | Unique subscription identifier (e.g., `prod-rez1-lms`). |
| `name` | `TEXT NOT NULL` | Product name (e.g., *DudeX Enterprise AI Suite*). |
| `associated_domain_name` | `TEXT` | Linked domain (e.g., `dudexai.com`). |
| `subscription_amount` | `NUMERIC(12, 2)` | Renewal amount in INR. |
| `renewal_date` | `DATE NOT NULL` | Next renewal cycle date (e.g., `2026-12-15`). |
| `renewal_time` | `TEXT NOT NULL` | Scheduled delivery time (e.g., `09:00` IST). |
| `payment_status` | `payment_status_enum` | Status (`Pending`, `Paid`, `Overdue`, etc.). Reminders only fire when status is **not** `'Paid'`. |
| `customer` | `JSONB NOT NULL` | Customer object containing `name`, `email`, `phone`. |
| `reminder_config` | `JSONB NOT NULL` | Settings object: `{"enabled": true, "recipientEmails": ["billing@client.com", "founderdx@gmail.com"], "advanceDays": [7, 3, 1, 0]}`. |

---

### 3.2. `public.reminder_deliveries` (Transactional Outbox)
Provides idempotency and delivery tracking to prevent duplicate emails.

| Column | Type | Description |
| :--- | :--- | :--- |
| `id` | `UUID PRIMARY KEY` | Auto-generated UUID. |
| `subscription_id` | `TEXT NOT NULL` | Reference to the product subscription. |
| `occurrence_key` | `TEXT UNIQUE` | Composite key: `sub-{id}-{renewal_date}-{renewal_time}` to prevent duplicates. |
| `recipient_email` | `TEXT NOT NULL` | Primary recipient address. |
| `recipient_emails` | `JSONB NOT NULL` | Complete array of recipient email addresses. |
| `subject` | `TEXT NOT NULL` | Rendered subject line. |
| `html_content` | `TEXT NOT NULL` | Complete branded HTML email body. |
| `scheduled_for` | `TIMESTAMPTZ` | Scheduled delivery timestamp. |
| `status` | `TEXT` | Delivery state: `pending`, `sent`, or `failed`. |
| `sent_at` | `TIMESTAMPTZ` | Exact timestamp when delivery occurred. |

---

### 3.3. `public.admin_profile`
Contains the global email gateway configuration.

| Column | Type | Description |
| :--- | :--- | :--- |
| `id` | `TEXT PRIMARY KEY` | Set to `'primary_admin'`. |
| `email_dispatch_config` | `JSONB` | Gateway details: `{"provider": "resend_api", "resendApiKey": "re_...", "fromEmail": "DudeX Reminders <onboarding@resend.dev>"}`. |

---

## 4. Detailed Step-by-Step Execution Workflow

### Phase 1: Subscription Setup & Alert Windows
1. An administrator creates or edits a subscription product in the **Products & Reminders** dashboard.
2. In the modal:
   - Sets **Next Renewal Date** (e.g., `2026-12-15`).
   - Sets **Renewal Time** (e.g., `09:00` IST).
   - Toggles **Enable Automated Reminders** to `ON`.
   - Adds one or more **Recipient Mail IDs** (comma separated, e.g., `client@venture.com, founderdx@gmail.com`).
   - Selects alert windows (e.g., `7 days before`, `3 days before`, `1 day before`, `On renewal day`).
3. On clicking **Save**, the frontend updates Supabase:
   - Inserts or updates the record in `public.product_subscriptions`.
   - Pre-queues an entry in `public.reminder_deliveries`.

---

### Phase 2: Autonomous Cron Trigger (`pg_cron`)
1. Supabase runs an internal cron daemon registered in the database:
   ```sql
   SELECT cron.schedule(
       'automated-daily-renewal-reminders',
       '30 3 * * *',  -- 03:30 UTC = 09:00 AM IST
       'SELECT public.process_due_subscription_reminders();'
   );
   ```
2. Every morning at **09:00 AM IST**, `pg_cron` wakes up and invokes `public.process_due_subscription_reminders()`.
3. The function evaluates all subscriptions where:
   - `payment_status <> 'Paid'`
   - `(reminder_config->>'enabled')::BOOLEAN IS TRUE`
4. For each active subscription, it calculates:
   $$\text{Days Difference} = \text{renewal\_date} - \text{CURRENT\_DATE}$$
5. If `days_diff == 0` (due today) or `days_diff` exists in `advanceDays` (e.g., 7, 3, or 1 day prior):
   - It invokes `public.dispatch_subscription_reminder_now(subscription_id)`.

---

### Phase 3: Outbox Generation & Notification Logging
Inside `public.dispatch_subscription_reminder_now`:
1. **Recipient Resolution**: Combines all email addresses listed in `reminderConfig.recipientEmails`, customer contact email, and official founder inbox into a single JSON array.
2. **HTML Formatting**: Generates a responsive, branded email template displaying:
   - DudeX Innovations corporate header.
   - Subscription name & associated domain.
   - Amount due in INR (formatted as `₹15,000 INR`).
   - Customer and billing details.
   - Payment status badge.
3. **Idempotency Guard**:
   - Generates an `occurrence_key` formatted as `sub-{id}-{renewal_date}-{renewal_time}`.
   - Performs an `INSERT ... ON CONFLICT (occurrence_key) DO UPDATE` into `public.reminder_deliveries`. This guarantees that if the job re-runs, duplicate emails will **not** be sent.
4. **In-App Bell Alert**:
   - Inserts a new record into `public.in_app_notifications`.
   - Supabase Realtime immediately increments the notification badge in open dashboard tabs.

---

### Phase 4: Network Dispatch via `pg_net`
1. The database checks for an active Resend API key:
   - Checks `public.admin_profile.email_dispatch_config->>'resendApiKey'`.
   - If not set, checks Supabase Vault `vault.decrypted_secrets` for `resend_api_key`.
2. When the key is present, `public.dispatch_subscription_reminder_now` calls `net.http_post`:
   ```sql
   SELECT net.http_post(
       url := 'https://api.resend.com/emails',
       headers := jsonb_build_object(
           'Content-Type', 'application/json',
           'Authorization', 'Bearer ' || v_resend_api_key
       ),
       body := jsonb_build_object(
           'from', v_from_email,
           'to', v_recipients,
           'subject', v_subject,
           'html', v_html,
           'text', v_plain
       )
   );
   ```
3. PostgreSQL offloads the HTTP request to the `pg_net` background worker process, which contacts the email service and delivers the message to all recipients.

---

### Phase 5: Test Verification & Manual Overrides
1. In the **Products & Reminders** table, every row includes a **Send Test Reminder (paper-plane)** icon.
2. Clicking this icon:
   - Immediately invokes `dbTriggerSupabaseReminderDispatch(product.id)`.
   - Sends the real email to all configured recipient addresses right away.
   - Adds an entry to `public.in_app_notifications` and displays a confirmation toast in the UI.

---

## 5. Setup & Configuration Guide

To enable automated email delivery, configure your Resend API credentials:

### Step 1: Obtain a Free Resend API Key
1. Go to [resend.com](https://resend.com) and sign up (free tier includes 3,000 emails/month).
2. Go to **API Keys** > click **Create API Key**.
3. Copy the key (starts with `re_...`).

### Step 2: Save the Key in DudeX Innovations Hub
1. In your DudeX Hub, open **Profile & Governance** (`/profile`).
2. Scroll to the **Automated Email Dispatch Settings** section.
3. Select **Resend API Gateway (Production Recommended)**.
4. Paste your key into the **Resend API Key** input.
5. Set **Sender Email**:
   - For initial testing: `DudeX Reminders <onboarding@resend.dev>`
   - Once your domain DNS is verified: `billing@dudexinnovations.in`
6. Click **Save Settings**.
   *The settings are automatically synced both to your local dashboard and to `public.admin_profile` in Supabase.*

### Step 3: Test Real Email Delivery
1. In the **Profile & Governance** page, click **Send Real Test Email**.
2. Check the destination inbox for the delivery confirmation notice.

---

## 6. Audit & Verification Queries

Run these SQL queries in your **Supabase SQL Editor** to inspect the status of reminders at any time:

### View Dispatched Reminders (Outbox History)
```sql
SELECT 
    id,
    subscription_id,
    recipient_email,
    recipient_emails,
    subject,
    status,
    scheduled_for,
    sent_at
FROM public.reminder_deliveries
ORDER BY sent_at DESC NULLS LAST
LIMIT 20;
```

### View In-App Bell Alerts
```sql
SELECT 
    id,
    title,
    product_name,
    recipient_email,
    created_at,
    read
FROM public.in_app_notifications
ORDER BY created_at DESC
LIMIT 15;
```

### Check Active pg_cron Scheduled Jobs
```sql
SELECT 
    jobid,
    jobname,
    schedule,
    command,
    active
FROM cron.job;
```

### Manually Trigger Reminder Processing for Testing
```sql
-- Manually run the daily scanner now
SELECT public.process_due_subscription_reminders();

-- Or dispatch for a specific subscription ID immediately:
SELECT public.dispatch_subscription_reminder_now('prod-rez1-lms');
```

---

## 7. Error Handling & Reliability Principles

1. **Idempotent Outbox**: Using `occurrence_key` ensures that even if the cron job or an administrator triggers the check multiple times, duplicate emails are not sent for the same cycle.
2. **Graceful Fallback**: If the Resend API key is temporarily absent, reminders are still logged in `public.reminder_deliveries` and `public.in_app_notifications`. The UI also provides a 1-click fallback to open a pre-filled Gmail composer.
3. **Timezone Accuracy**: All renewal calculations use Indian Standard Time (IST, UTC+05:30) with explicit time offsets to match company operations.
