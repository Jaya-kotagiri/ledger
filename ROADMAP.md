# Ledger — AI Financial Memory
## Roadmap

---

## The Vision

Ledger is not an expense tracker. It is an **AI Financial Memory**.

Banks know *where* money went.  
You know *why* you spent it.  
Ledger remembers the *why* — forever.

Every month the system grows smarter. It learns your merchants, your habits, your people, your subscriptions. It connects a note you typed at a chai stall to a UPI line in your bank statement. Over time it stops asking questions and starts telling you things you didn't know about yourself.

### The Two Input Sources

```
💬 Natural Language Notes ────────────┐
                                       ├──► AI Financial Memory
📄 Bank Statements (PDF) ─────────────┘
```

Both feed one unified transaction store. The system merges them, matches them, and remembers everything.

### The Core Pipeline

```
Natural Language Note
    │
    ▼
GPT Parsing → Structured Expense
    │
    ├──── Merchant Memory Engine
    │
    ├──── Person Memory Engine
    │
    └──── Expense Memory

PDF Statement
    │
    ▼
pdfplumber (text extraction)
    │
    ▼
OpenAI Structured Output (any bank → common format)
    │
    ▼
Transaction Matcher (note ↔ statement)
    │
    ▼
Categorization Engine + Learning System
    │
    ▼
Financial Dashboard + AI Insights
```

---

## Current Status

**Current Version:** v0.1-mvp  
**Next Milestone:** v0.2 — Merchant Memory

---

## What Is Already Built  ✅

| Feature | Status | Notes |
|---|---|---|
| PDF upload UI (SBI + Kotak) | ✅ Done | Drag-and-drop, two-bank layout |
| Bank-agnostic PDF text extraction | ✅ Done | `scripts/extract_text.py` — pdfplumber, table-first |
| AI parsing (OpenAI Structured Outputs) | ✅ Done | `src/lib/parsers/ai.ts` — strict JSON Schema, validates every row |
| AI categorization (12 categories) | ✅ Done | GPT-4o-mini, batch 50, falls back to Miscellaneous |
| Supabase storage | ✅ Done | `transactions` table, indexed, RLS disabled for MVP |
| Dashboard — balance / income / expenses / savings cards | ✅ Done | |
| Expense pie chart by category | ✅ Done | Recharts |
| Chronological timeline | ✅ Done | Grouped by date, bank badge |
| Calendar view (🟢 categorized / 🟡 has misc) | ✅ Done | FullCalendar |
| Miscellaneous review page | ✅ Done | Inline category dropdown + save |
| Filter by category / bank / type / date range | ✅ Done | |
| Search by description | ✅ Done | |
| Multi-bank merge (SBI + Kotak in one timeline) | ✅ Done | |
| Debug code removal | ✅ Done | Diagnostic route, temp logs, deprecated stubs removed |
| Production build verified | ✅ Done | TypeScript clean, build passes |
| Git repository initialized | ✅ Done | |
| GitHub repository created | ✅ Done | |
| Initial release tagged | ✅ Done | `v0.1-mvp` |

---

## Phase 0 — Product Polish  ✨
*Make the existing build feel good to use before building anything new.*

- Improve overall UI — consistent visual language across all pages
- Better typography — font sizing, weight hierarchy, line height
- Better spacing — consistent padding, margins, card gaps
- Loading animations — skeleton screens or spinners during upload and data fetch
- Empty states — helpful messages when no transactions exist yet
- Better upload experience — progress feedback, clearer error messages
- Responsive layout — usable on tablet and mobile
- Toast notifications — success/error feedback for all user actions
- Error handling — graceful UI errors instead of blank screens or raw JSON
- Final MVP cleanup — remove dead code, fix console warnings

---

## Phase 1 — Foundation Hardening  🔨
*Complete before adding new features. These make the existing build production-stable.*

### 1.1 — Schema upgrade
Add missing columns that the vision requires. Run in Supabase SQL Editor.

```sql
alter table transactions
  add column if not exists source        text default 'statement',  -- 'statement' | 'note'
  add column if not exists merchant      text,                       -- normalized merchant name
  add column if not exists people        text[],                     -- ["Rahul", "Shirisha"]
  add column if not exists payment_type  text,                       -- 'UPI' | 'Cash' | 'Card' | 'Unknown'
  add column if not exists ref_no        text,                       -- bank reference number
  add column if not exists account       text,                       -- account identifier (last 4 digits)
  add column if not exists note          text,                       -- user's original natural language note
  add column if not exists matched_id    uuid references transactions(id), -- note ↔ statement link
  add column if not exists match_confidence numeric(4,2),            -- 0.00–1.00
  add column if not exists is_internal_transfer boolean default false,
  add column if not exists is_confirmed  boolean default false;      -- user confirmed a match
```

### 1.2 — Internal Transfer Detection
Money moving between your own accounts must never count as spending.

Detection logic: same amount + same day + one Credit + one Debit across your own banks → `is_internal_transfer = true`, category = `Internal Transfer`.

Run after every upload, before dashboard stats are computed.

```
SBI Debit ₹7,000 → Kotak Credit ₹7,000
Both marked: is_internal_transfer = true
Excluded from expenses.
```

### 1.3 — Category list update
Replace current 12 categories with the full vision set:

```typescript
type Category =
  | "Food" | "Transport" | "Shopping" | "Bills"
  | "Education" | "Entertainment" | "Subscriptions"
  | "Healthcare" | "Travel" | "Investment"
  | "Income" | "Internal Transfer" | "Cash" | "Miscellaneous";
```

### 1.4 — Remove diagnostic code ✅ Done
- ✅ Removed `src/app/api/diag/route.ts`
- ✅ Removed temporary `console.log` lines in `src/lib/supabase.ts`

---

## MVP Stabilization  ✅ Complete

- ✅ Remove `src/app/api/diag/route.ts` (temporary diagnostic endpoint)
- ✅ Remove temporary `console.log` lines in `src/lib/supabase.ts`
- ✅ Remove diagnostic logging blocks in `src/app/api/upload/route.ts`
- ✅ Verify SBI PDF upload → parse → save → dashboard reflects correctly
- ✅ Verify Kotak PDF upload → parse → save → dashboard reflects correctly
- ✅ Verify dashboard cards (balance, income, expenses, savings)
- ✅ Verify calendar view — green/yellow day markers
- ✅ Verify Miscellaneous review page — category correction saves
- ✅ Verify filters (category, bank, type, date range) and search
- ✅ Production build verified
- ✅ Git repository initialized, GitHub repository created
- ✅ Tagged: `v0.1-mvp`

---

## Phase 2 — Merchant Memory Engine  🧠
*The app should never ask about the same merchant twice.*

### New table: `merchant_memory`

```sql
create table merchant_memory (
  id           uuid primary key default gen_random_uuid(),
  pattern      text not null,        -- "SWIGGY", "Swiggy Limited", "UPI/Swiggy"
  merchant     text not null,        -- normalized: "Swiggy"
  category     text not null,
  confirmed_by text default 'ai',    -- 'ai' | 'user'
  seen_count   int  default 1,
  created_at   timestamptz default now(),
  updated_at   timestamptz default now()
);
```

### How it works

1. Before AI categorization, look up `merchant_memory` for a pattern match.
2. If found with `confirmed_by = 'user'` → apply directly, skip AI call.
3. If not found → AI categorizes → save result to `merchant_memory`.
4. When user corrects a Miscellaneous transaction → update `merchant_memory`.

This makes categorization faster and cheaper every month (fewer tokens).

---

## Phase 3 — Person Memory Engine  👤
*AI remembers who you spend money with.*

### New table: `person_memory`

```sql
create table person_memory (
  id          uuid primary key default gen_random_uuid(),
  upi_handle  text,               -- "shirisha.medise@upi"
  name        text not null,      -- "Shirisha"
  relationship text,              -- "Friend", "Family", "Colleague"
  usual_note  text,               -- "Coffee", "Chai", "Auto"
  seen_count  int default 1,
  created_at  timestamptz default now()
);
```

### How it works

When a UPI transaction appears (`UPI/SHIRISHA MEDISE/...`):
1. Extract the name from the UPI string.
2. Look up `person_memory` by UPI handle or name.
3. If found → pre-fill description with known context ("Coffee with Shirisha").
4. If not found → user labels it once → saved forever.

---

## Phase 4 — Natural Language Notes  💬
*The fastest way to log a cash expense or context you want remembered.*

### New page: `/log`

A simple text input. Type what you spent — the AI handles the rest.

```
type: "Spent 220 on chai with Akash"
      "Paid rent 12000"
      "Bought groceries for 1450"
                        ↓
                   GPT-4o-mini
                        ↓
     {
       date: "today",
       amount: 220,
       merchant: "Tea Stall",
       category: "Food",
       people: ["Akash"],
       payment_type: "Unknown",
       note: "Spent 220 on chai with Akash",
       source: "note"
     }
                        ↓
              Saved to transactions
              (source = 'note', is_confirmed = false)
```

### Implementation
- `POST /api/log` — accepts `{ text: string }`
- GPT-4o-mini parses free text into a structured transaction
- Returns the parsed result for user preview before saving
- Cash expenses with no bank match stay as `source: 'note'` permanently

---

## Phase 5 — AI Matching Engine  🔗
*Connect natural language notes to bank statement transactions.*

### Trigger: after every PDF upload

For each new bank transaction, find note entries that might be the same spend:

**Match criteria:**
- Amount matches (exact or within ₹5)
- Date within ±2 days
- Description overlaps (merchant name, person name, or amount)

**Confidence scoring:**
- Amount exact + date exact = 95%+
- Amount exact + date ±1 = 80%
- Amount + person name match = 90%

### New table: `match_queue`

```sql
create table match_queue (
  id               uuid primary key default gen_random_uuid(),
  statement_txn_id uuid references transactions(id),
  note_txn_id      uuid references transactions(id),
  confidence       numeric(4,2),
  status           text default 'pending',  -- 'pending' | 'confirmed' | 'rejected'
  created_at       timestamptz default now()
);
```

### New page: `/matches`

```
┌─────────────────────────────────────────────────────┐
│  Possible Match                          96% match   │
│                                                       │
│  Your note:     "Paid 220 for chai"                  │
│  Bank:          UPI/SHREE PHAL ₹220 — 9 Apr          │
│                                                       │
│             [ ✓ Confirm ]   [ ✗ Reject ]             │
└─────────────────────────────────────────────────────┘
```

After confirm → `matched_id` is set on both rows, both `is_confirmed = true`.

---

## Phase 6 — Subscription Memory  📅
*Never miss a recurring charge.*

### New table: `subscriptions`

```sql
create table subscriptions (
  id            uuid primary key default gen_random_uuid(),
  merchant      text not null,         -- "Netflix"
  amount        numeric(12,2),
  frequency     text,                  -- 'monthly' | 'annual' | 'weekly'
  expected_day  int,                   -- day of month (e.g. 15)
  last_seen     date,
  is_active     boolean default true,
  created_at    timestamptz default now()
);
```

### Detection logic

After each upload:
1. Find merchants with 2+ transactions on similar dates across different months.
2. If pattern holds → auto-create subscription record.
3. After next upload, check if expected subscription appeared.
4. If missing → flag in dashboard: "Netflix payment missing this month."
5. If amount changed → flag: "Spotify increased from ₹119 to ₹179."

---

## Phase 7 — AI Insights Engine  💡
*Monthly narrative, not just numbers.*

### New API: `POST /api/insights`

After each upload, GPT-4o generates 4–6 one-line insights:

```
You spent ₹4,200 on Swiggy this month — ₹800 more than last month.
Coffee spending doubled since March.
Spotify subscription increased by ₹60.
Netflix payment is 3 days late — usually arrives by the 15th.
You transferred ₹21,000 internally between SBI and Kotak this quarter.
Transport spending dropped 12% — fewer Rapido rides this month.
```

### New table: `insights`

```sql
create table insights (
  id         uuid primary key default gen_random_uuid(),
  month      text not null,   -- "2026-04"
  text       text not null,
  type       text,            -- 'trend' | 'alert' | 'habit' | 'subscription'
  created_at timestamptz default now()
);
```

---

## Phase 8 — Savings Goal  🎯
*SBI as intentional savings, not just another account.*

Dashboard shows not the raw balance but **how far you are from your target**:

```
Savings Goal     ₹50,000
Current SBI      ₹46,500
Gap              -₹3,500   ← this is what matters
```

Implementation:
- New settings table: `goals (account, target_amount)`
- Dashboard card replaces raw SBI balance with goal progress bar
- If above target → "₹3,500 ahead of goal this month 🟢"
- If below → "₹3,500 short — avoid non-essential spending 🔴"

---

## Phase 9 — Habit Memory  🔄
*AI learns your behavioral patterns.*

After 3+ months of data, GPT analyzes transaction history and generates habit entries:

```sql
create table habits (
  id          uuid primary key default gen_random_uuid(),
  description text not null,   -- "Orders Swiggy on Friday nights"
  confidence  numeric(4,2),
  first_seen  date,
  last_seen   date,
  created_at  timestamptz default now()
);
```

Examples stored:
- "Usually transfers from SBI to Kotak in the first week of the month"
- "Coffee every Monday morning"
- "Rapido after college (evenings, weekdays)"
- "Rent paid between 1st and 5th"
- "Grocery run every Sunday"

These power future insights and anomaly detection ("You haven't ordered Swiggy this Friday — unusual").

---

## Phase 10 — Unified Export  📥
*One CSV as your permanent financial record.*

### `GET /api/export`

Downloads `transactions_master.csv` with all fields:

```
Date, Bank, Account, Description, Merchant, Category,
Debit, Credit, Balance, Payment Type, Reference No,
People, Note, Source, Matched, Is Internal Transfer
```

Every row in one file. Works offline. Importable into Excel / Google Sheets.

---

## Build Order

```
MVP Stab ✅ Cleanup, smoke tests, git tag v0.1-mvp               ← DONE
Phase 0  Product Polish                                           ← feels good to use
Phase 1  Schema + internal transfer detection + category update   ← foundation
Phase 2  Merchant Memory                                          ← next milestone (v0.2)
Phase 3  Person Memory                                            ← completes UPI context
Phase 4  Natural Language Notes                                   ← new input source
Phase 5  AI Matching Engine                                       ← connects notes to bank
Phase 6  Subscription Memory                                      ← passive, high value
Phase 7  AI Insights                                              ← makes it feel alive
Phase 8  Savings Goal                                             ← personal, motivating
Phase 9  Habit Memory                                             ← long-term value
Phase 10 Export                                                   ← trust + portability
```

---

## Current Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14, Tailwind CSS, shadcn/ui |
| Charts | Recharts |
| Calendar | FullCalendar |
| Database | Supabase (PostgreSQL) |
| AI — Parsing | OpenAI GPT-4o (Structured Outputs) |
| AI — Categorization | OpenAI GPT-4o-mini |
| AI — Notes parsing | OpenAI GPT-4o-mini |
| PDF Extraction | pdfplumber (Python subprocess) |
| Hosting | (TBD — Vercel recommended) |

---

## Pages — Current and Planned

| Route | Status | Description |
|---|---|---|
| `/` | ✅ Built | PDF upload |
| `/dashboard` | ✅ Built | Cards, pie chart, timeline, calendar |
| `/review` | ✅ Built | Miscellaneous re-categorization |
| `/log` | Phase 4 | Natural language note quick-log |
| `/matches` | Phase 5 | Note ↔ statement confirmation queue |
| `/subscriptions` | Phase 6 | Subscription list and alerts |
| `/insights` | Phase 7 | Monthly AI narrative |
| `/goals` | Phase 8 | Savings goal setup and tracking |
| `/export` | Phase 10 | Download transactions_master.csv |

---

---

## Authentication (Post-MVP)

**Current status:**
- Single-user application.
- Row Level Security (RLS) disabled.
- No authentication.
- No user ownership of transactions.

**When implementing authentication:**

1. Add Supabase Auth.
2. Add `user_id UUID REFERENCES auth.users(id)` to:
   - `transactions`
   - `goals`
   - `recurring_payments`
   - `category_rules`
   - all future tables containing user data.
3. Backfill existing data with the authenticated user's id.
4. Enable RLS: `ALTER TABLE <table> ENABLE ROW LEVEL SECURITY;`
5. Create policies on each table:
   ```sql
   CREATE POLICY "user_select" ON <table> FOR SELECT USING (auth.uid() = user_id);
   CREATE POLICY "user_insert" ON <table> FOR INSERT WITH CHECK (auth.uid() = user_id);
   CREATE POLICY "user_update" ON <table> FOR UPDATE USING (auth.uid() = user_id);
   CREATE POLICY "user_delete" ON <table> FOR DELETE USING (auth.uid() = user_id);
   ```
6. Remove anonymous database access.
7. Add login / signup pages.
8. Support multiple users with complete data isolation.

**Goal:** Every user's financial data must be completely isolated while preserving the existing application architecture.

---

*Last updated: July 2026 — v0.1-mvp released*
