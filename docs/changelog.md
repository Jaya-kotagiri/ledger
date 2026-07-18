# Changelog

---

## v0.1-mvp — July 2026

Initial MVP release. Ledger is an AI Financial Memory for Indian bank statements.

### Features

**PDF Upload**
- Drag-and-drop upload for SBI and Kotak bank statement PDFs
- Both banks can be uploaded in a single session
- Upload progress feedback and error messages

**AI Parsing Pipeline**
- Bank-agnostic PDF text extraction via pdfplumber (`scripts/extract_text.py`)
- Table extraction strategy for Kotak; raw text extraction strategy for SBI
- OpenAI GPT-4o with Structured Outputs converts extracted text to structured transactions
- Strict JSON schema with validation — rejects malformed or ambiguous rows
- Chunking for large statements (80,000 characters per AI call)
- Token usage and duration logged per upload

**AI Categorization**
- OpenAI GPT-4o-mini categorizes all transactions in batches of 50
- 12 categories: Income, Food, Grocery, Shopping, Transport, Rent, Bills, Cash Withdrawal, Bank Transfer, Entertainment, Medical, Miscellaneous
- Uncategorizable transactions fall back to Miscellaneous

**Supabase Integration**
- PostgreSQL via Supabase for persistent transaction storage
- Indexes on date, category, and bank for fast filtering
- Defensive URL normalization (strips accidental `/rest/v1` suffix)
- RLS disabled for single-user MVP

**Dashboard**
- Balance, Income, Expenses, and Savings summary cards
- Expense breakdown pie chart by category (Recharts)
- Chronological transaction timeline grouped by date
- Monthly calendar view — 🟢 fully categorized days, 🟡 days with Miscellaneous transactions
- Click any calendar day to see that day's transactions in a modal

**Filtering and Search**
- Filter by category, bank, transaction type (Credit/Debit), and date range
- Full-text search on transaction description
- Clear all filters button

**Miscellaneous Review Page**
- Lists all transactions the AI left as Miscellaneous
- Inline category dropdown — select and save per transaction
- Corrected transactions disappear from the list immediately

**Navigation**
- Upload → Dashboard → Review page navigation
- All routes functional

### Technical

- Next.js 14 App Router (TypeScript, Tailwind CSS, shadcn/ui)
- Python 3 subprocess for PDF extraction (cross-platform: `python` on Windows, `python3` on Unix/Mac)
- Deduplication within each upload session by `(date, amount, type, description, bank)` key
- TypeScript compiles with zero errors (`tsc --noEmit`)
- Production build verified on Windows

### Repository

- Git repository initialized
- Git tag created: `v0.1-mvp`
