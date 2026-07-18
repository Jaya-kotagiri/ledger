-- Run this in your Supabase SQL editor
-- (safe to re-run — all statements are idempotent)

-- ─── Table ────────────────────────────────────────────────────────────────────

create table if not exists transactions (
  id          uuid          primary key default gen_random_uuid(),
  date        date          not null,
  amount      numeric(12,2) not null,
  type        text          not null check (type in ('Credit', 'Debit')),
  description text          not null,
  category    text          not null default 'Miscellaneous',
  balance     numeric(12,2) not null,
  bank        text          not null check (bank in ('SBI', 'Kotak')),
  created_at  timestamptz   default now()
);

-- ─── Indexes ──────────────────────────────────────────────────────────────────

create index if not exists idx_transactions_date     on transactions (date desc);
create index if not exists idx_transactions_category on transactions (category);
create index if not exists idx_transactions_bank     on transactions (bank);

-- ─── Row Level Security ───────────────────────────────────────────────────────
-- This is a single-user MVP with no authentication layer.
-- The anon key is used for all operations from the Next.js server.
-- RLS is disabled so the anon role can freely read and write.
--
-- When you add user authentication in a future iteration:
--   1. Re-enable RLS:          ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
--   2. Add a user_id column linked to auth.users
--   3. Replace these policies with: USING (auth.uid() = user_id)

alter table transactions disable row level security;
