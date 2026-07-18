/**
 * AI-powered bank statement parser.
 *
 * Uses OpenAI Structured Outputs (strict JSON Schema) to extract transactions
 * from raw statement text. Bank-agnostic: works for SBI, Kotak, HDFC, ICICI,
 * Axis, Canara, IDFC, or any other Indian bank.
 */

import OpenAI from "openai";
import { Bank, RawTransaction } from "../types";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// ---------------------------------------------------------------------------
// Prompts (as specified in requirements)
// ---------------------------------------------------------------------------

const SYSTEM_PROMPT = `You are an expert financial statement parser.
Your only task is to convert Indian bank statements into structured JSON.
The input may come from SBI, Kotak, HDFC, ICICI, Axis, Canara, IDFC, or other banks.
The extracted text may contain:
- broken table formatting
- wrapped descriptions
- repeated headers
- repeated footers
- page numbers
- statement summaries
- account details
You must reconstruct transaction rows correctly.
Rules:
- Ignore all non-transaction text.
- Merge wrapped descriptions into a single description.
- Preserve merchant names exactly.
- Debit and Credit are mutually exclusive.
- Missing debit or credit should be null.
- Balance must always be present.
- Convert monetary values to numbers.
- Remove commas from numbers.
- Dates must be YYYY-MM-DD.
- Do not invent transactions.
- Do not estimate missing values.
- If a row is ambiguous, omit it.
Return ONLY valid JSON.
No markdown.
No explanation.
No comments.`;

function buildUserPrompt(statementText: string): string {
  return `Extract every transaction from this bank statement.
Return ONLY this JSON object.
{
  "bank": "",
  "statement_start": "",
  "statement_end": "",
  "opening_balance": null,
  "closing_balance": null,
  "transactions": [
    {
      "date": "",
      "description": "",
      "debit": null,
      "credit": null,
      "balance": 0
    }
  ]
}
Statement:
${statementText}`;
}

// ---------------------------------------------------------------------------
// JSON Schema for OpenAI Structured Outputs
// ---------------------------------------------------------------------------

const STATEMENT_SCHEMA = {
  name: "bank_statement",
  strict: true,
  schema: {
    type: "object" as const,
    properties: {
      bank: { type: "string" as const },
      statement_start: {
        anyOf: [{ type: "string" as const }, { type: "null" as const }],
      },
      statement_end: {
        anyOf: [{ type: "string" as const }, { type: "null" as const }],
      },
      opening_balance: {
        anyOf: [{ type: "number" as const }, { type: "null" as const }],
      },
      closing_balance: {
        anyOf: [{ type: "number" as const }, { type: "null" as const }],
      },
      transactions: {
        type: "array" as const,
        items: {
          type: "object" as const,
          properties: {
            date: { type: "string" as const },
            description: { type: "string" as const },
            debit: {
              anyOf: [{ type: "number" as const }, { type: "null" as const }],
            },
            credit: {
              anyOf: [{ type: "number" as const }, { type: "null" as const }],
            },
            balance: { type: "number" as const },
          },
          required: [
            "date",
            "description",
            "debit",
            "credit",
            "balance",
          ] as const,
          additionalProperties: false,
        },
      },
    },
    required: [
      "bank",
      "statement_start",
      "statement_end",
      "opening_balance",
      "closing_balance",
      "transactions",
    ] as const,
    additionalProperties: false,
  },
};

// ---------------------------------------------------------------------------
// Parsed output types
// ---------------------------------------------------------------------------

interface ParsedTransaction {
  date: string;
  description: string;
  debit: number | null;
  credit: number | null;
  balance: number;
}

interface ParsedStatement {
  bank: string;
  statement_start: string | null;
  statement_end: string | null;
  opening_balance: number | null;
  closing_balance: number | null;
  transactions: ParsedTransaction[];
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

interface ValidationResult {
  valid: ParsedTransaction[];
  errors: string[];
}

function validateTransactions(
  raw: ParsedTransaction[]
): ValidationResult {
  const valid: ParsedTransaction[] = [];
  const errors: string[] = [];

  for (let i = 0; i < raw.length; i++) {
    const t = raw[i];
    const idx = `[${i}]`;

    if (!DATE_RE.test(t.date)) {
      errors.push(`${idx} invalid date "${t.date}"`);
      continue;
    }

    if (!t.description || t.description.trim() === "") {
      errors.push(`${idx} empty description on ${t.date}`);
      continue;
    }

    const hasDebit = t.debit != null && t.debit > 0;
    const hasCredit = t.credit != null && t.credit > 0;

    if (!hasDebit && !hasCredit) {
      errors.push(`${idx} both debit and credit are null/zero on ${t.date}`);
      continue;
    }

    if (hasDebit && hasCredit) {
      errors.push(`${idx} both debit and credit are non-zero on ${t.date} — ambiguous`);
      continue;
    }

    if (t.balance < 0) {
      // Negative balances can be valid (overdraft) — warn but keep
      console.warn(`[parser] ${idx} negative balance ${t.balance} on ${t.date}`);
    }

    valid.push(t);
  }

  return { valid, errors };
}

// ---------------------------------------------------------------------------
// Text chunking (in case statement is very long)
// ---------------------------------------------------------------------------

const MAX_CHARS_PER_CALL = 80_000; // ~20k tokens of input headroom

function chunkText(pages: { page: number; text: string }[]): string[] {
  const chunks: string[] = [];
  let current = "";

  for (const p of pages) {
    if (!p.text.trim()) continue;
    const pageBlock = `\n\n--- Page ${p.page} ---\n${p.text}`;

    if (current.length + pageBlock.length > MAX_CHARS_PER_CALL && current.length > 0) {
      chunks.push(current);
      current = pageBlock;
    } else {
      current += pageBlock;
    }
  }

  if (current.trim()) chunks.push(current);
  return chunks;
}

// ---------------------------------------------------------------------------
// Single-chunk OpenAI call
// ---------------------------------------------------------------------------

async function callOpenAI(
  statementText: string,
  chunkIndex: number
): Promise<{ statement: ParsedStatement; tokenUsage: OpenAI.CompletionUsage | undefined }> {
  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    temperature: 0,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: buildUserPrompt(statementText) },
    ],
    response_format: {
      type: "json_schema",
      json_schema: STATEMENT_SCHEMA,
    },
  });

  const content = response.choices[0].message.content;
  if (!content) throw new Error(`OpenAI returned empty content for chunk ${chunkIndex}`);

  const parsed = JSON.parse(content) as ParsedStatement;
  return { statement: parsed, tokenUsage: response.usage ?? undefined };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export interface AIParseResult {
  transactions: RawTransaction[];
  bank: string;
  statementStart: string | null;
  statementEnd: string | null;
  openingBalance: number | null;
  closingBalance: number | null;
  validationErrors: string[];
  tokenUsage: { prompt: number; completion: number; total: number };
  durationMs: number;
}

export async function parseStatementWithAI(
  pages: { page: number; text: string; source: string }[],
  bankHint: Bank
): Promise<AIParseResult> {
  const startMs = Date.now();

  // Filter out empty pages
  const contentPages = pages.filter((p) => p.text.trim());
  if (contentPages.length === 0) {
    throw new Error("No extractable text found in PDF. The file may be a scanned image — OCR support can be added via extract_text.py.");
  }

  const chunks = chunkText(contentPages);
  console.log(`[parser] ${contentPages.length} content pages → ${chunks.length} AI chunk(s) for ${bankHint}`);

  const allTransactions: ParsedTransaction[] = [];
  const allErrors: string[] = [];
  const tokenTotals = { prompt: 0, completion: 0, total: 0 };
  let detectedBank = bankHint;
  let statementStart: string | null = null;
  let statementEnd: string | null = null;
  let openingBalance: number | null = null;
  let closingBalance: number | null = null;

  for (let i = 0; i < chunks.length; i++) {
    const chunkStart = Date.now();
    console.log(`[parser] chunk ${i + 1}/${chunks.length} — ${chunks[i].length} chars`);

    const { statement, tokenUsage } = await callOpenAI(chunks[i], i);

    const chunkMs = Date.now() - chunkStart;
    console.log(
      `[parser] chunk ${i + 1} done in ${chunkMs}ms | ` +
      `tokens prompt=${tokenUsage?.prompt_tokens ?? "?"} ` +
      `completion=${tokenUsage?.completion_tokens ?? "?"} ` +
      `total=${tokenUsage?.total_tokens ?? "?"}`
    );

    if (tokenUsage) {
      tokenTotals.prompt += tokenUsage.prompt_tokens ?? 0;
      tokenTotals.completion += tokenUsage.completion_tokens ?? 0;
      tokenTotals.total += tokenUsage.total_tokens ?? 0;
    }

    // Take metadata from first chunk only
    if (i === 0) {
      if (statement.bank) detectedBank = statement.bank as Bank;
      statementStart = statement.statement_start;
      statementEnd = statement.statement_end;
      openingBalance = statement.opening_balance;
    }
    // Always take closing balance from last chunk
    closingBalance = statement.closing_balance;

    const { valid, errors } = validateTransactions(statement.transactions ?? []);
    allTransactions.push(...valid);
    allErrors.push(...errors);
  }

  const durationMs = Date.now() - startMs;
  console.log(
    `[parser] total: ${allTransactions.length} transactions, ` +
    `${allErrors.length} validation errors, ` +
    `${durationMs}ms, tokens=${tokenTotals.total}`
  );

  // Convert ParsedTransaction → RawTransaction
  const rawTransactions: RawTransaction[] = allTransactions.map((t) => ({
    date: t.date,
    amount: t.debit != null ? t.debit : (t.credit as number),
    type: t.debit != null ? "Debit" : "Credit",
    description: t.description.trim(),
    balance: t.balance,
    bank: bankHint, // use user-supplied bank for badge consistency
  }));

  return {
    transactions: rawTransactions,
    bank: detectedBank,
    statementStart,
    statementEnd,
    openingBalance,
    closingBalance,
    validationErrors: allErrors,
    tokenUsage: tokenTotals,
    durationMs,
  };
}
