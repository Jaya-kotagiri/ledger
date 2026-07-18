# Architectural Decisions

---

## Ledger is an AI Financial Memory, not an expense tracker

Most finance apps are passive ledgers — you enter data and see totals. Ledger's goal is different: it should learn your financial behavior over time, remember context, and surface insights you wouldn't find yourself. The name reflects this: a ledger remembers.

This shapes every product decision. Features that make Ledger smarter over time (merchant memory, person memory, habit detection) are prioritized over features that just display data differently.

---

## OpenAI Structured Outputs for statement parsing

Bank statement PDFs have wildly inconsistent formats — SBI uses embedded text, Kotak uses tables, and every bank has its own column order, date format, and description style. Rather than writing and maintaining per-bank regex parsers, we use a single AI pipeline:

- `scripts/extract_text.py` — pdfplumber extracts raw text/tables from any PDF, bank-agnostic
- `src/lib/parsers/ai.ts` — GPT-4o with Structured Outputs converts the extracted text into a strict JSON schema

Using `response_format: { type: "json_schema" }` with `strict: true` guarantees well-formed output on every call and eliminates the need to handle malformed AI responses. A separate GPT-4o-mini call handles categorization in batches of 50.

The tradeoff is cost and latency (a large statement takes 10–30 seconds and costs a few cents). This is acceptable for an MVP where uploads happen monthly.

---

## Bank statements are the primary source of truth

All financial data originates from bank statement PDFs. Natural language notes are supplementary — they add context (who you paid, what it was for) but are matched against statement transactions, not treated as independent records.

This keeps the data model simple and avoids double-counting. A note that can't be matched to a statement transaction stays as an unmatched record with `source = 'note'`.

---

## Natural Language Notes replace Voice Input

The original vision included voice input via the Whisper API. This was removed for the following reasons:

- Adds a microphone permission requirement with no meaningful benefit over text
- Whisper transcription adds latency and cost with no accuracy gain for short expense notes ("paid 220 chai" is as fast to type as it is to say)
- Text input is simpler to implement, simpler to test, and works across all devices including desktop

Users type notes like `"Spent 220 on chai with Akash"` and GPT-4o-mini parses them into structured transactions. This achieves the same goal with less infrastructure.

---

## Supabase RLS disabled for the MVP

Row Level Security (RLS) is disabled on the `transactions` table for the MVP. Reason: this is a single-user application with no authentication layer. Enabling RLS without policies would block all inserts; enabling it with an "allow all" policy is security theater.

When authentication is added (Supabase Auth + `user_id` column), RLS will be re-enabled with proper per-user policies. The schema comment documents exactly what needs to happen. See `supabase/schema.sql` and `ROADMAP.md → Authentication (Post-MVP)`.

---

## Merchant Memory is the next major feature

After the MVP, Merchant Memory is the highest-value next step for three compounding reasons:

1. **Accuracy** — the AI miscategorizes the same merchants repeatedly. A memory layer that short-circuits the AI call for known merchants fixes this permanently.
2. **Cost** — every upload runs all transactions through GPT-4o-mini. Merchant Memory reduces the number of transactions that need AI categorization each month.
3. **Learning** — when a user corrects a Miscellaneous transaction, that correction should be remembered and applied automatically next time the same merchant appears. This is the core of the "AI Financial Memory" concept.

Schema: `merchant_memory (pattern, merchant, category, confirmed_by, seen_count)`. See `ROADMAP.md → Phase 2`.
