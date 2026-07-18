# Ideas Backlog

Future ideas that are not currently being built. Full specs for each are in `ROADMAP.md`.

---

## Person Memory

Remember who you pay via UPI. When `UPI/SHIRISHA MEDISE/...` appears, Ledger should know that's Shirisha, suggest "Coffee with Shirisha" as the description, and track how often you transact with each person.

Table: `person_memory (upi_handle, name, relationship, usual_note, seen_count)`

---

## Natural Language Note → Statement Matching Engine

After a PDF upload, automatically match typed notes against bank statement transactions by amount (exact or within ₹5), date (±2 days), and description overlap. Present unconfirmed matches on a `/matches` page for the user to confirm or reject. Confirmed matches link the two records via `matched_id`.

Tables: `match_queue (statement_txn_id, note_txn_id, confidence, status)`

---

## Subscription Memory

Detect recurring charges by finding merchants with 2+ transactions on similar dates across different months. Track expected charge dates and amounts. Alert when a subscription is missing, late, or has changed amount.

Table: `subscriptions (merchant, amount, frequency, expected_day, last_seen, is_active)`

---

## AI Insights

After each upload, GPT-4o generates 4–6 natural language insights from the transaction history:

- "You spent ₹4,200 on Swiggy this month — ₹800 more than last month."
- "Netflix payment is 3 days late — usually arrives by the 15th."
- "Transport spending dropped 12% — fewer Rapido rides this month."

Table: `insights (month, text, type)`

---

## Habit Memory

After 3+ months of data, detect behavioral patterns:

- "Orders Swiggy on Friday nights"
- "Rent paid between 1st and 5th"
- "Grocery run every Sunday"

Power anomaly detection: "You haven't ordered Swiggy this Friday — unusual."

Table: `habits (description, confidence, first_seen, last_seen)`

---

## Savings Goal

Instead of showing raw SBI balance, show progress toward a savings target. If the goal is ₹50,000 and the balance is ₹46,500, display the gap (−₹3,500) as the primary metric — not the balance itself.

Table: `goals (account, target_amount)`

---

## Unified CSV Export

One-click download of every transaction as `transactions_master.csv` with all fields: date, bank, account, description, merchant, category, debit, credit, balance, payment type, reference number, people, note, source, matched, is internal transfer. Works offline, importable into Excel or Google Sheets.

Route: `GET /api/export`
