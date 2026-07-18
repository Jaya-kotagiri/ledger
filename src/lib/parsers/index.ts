/**
 * Parser entry point.
 *
 * Pipeline:
 *   1. Call extract_text.py (Python/pdfplumber) to get page text
 *   2. Pass pages to parseStatementWithAI (OpenAI Structured Output)
 *   3. Validate, deduplicate, return RawTransaction[]
 */

import { execFile } from "child_process";
import { writeFile, unlink } from "fs/promises";
import { tmpdir, platform } from "os";
import { join } from "path";
import { promisify } from "util";
import { RawTransaction, Bank } from "../types";
import { parseStatementWithAI, AIParseResult } from "./ai";

const execFileAsync = promisify(execFile);

// Windows uses "python", Unix/Mac use "python3"
const PYTHON = platform() === "win32" ? "python" : "python3";

function getExtractorPath(): string {
  return join(process.cwd(), "scripts", "extract_text.py");
}

// ---------------------------------------------------------------------------
// Step 1: Extract text from PDF via Python subprocess
// ---------------------------------------------------------------------------

interface ExtractedPage {
  page: number;
  text: string;
  source: "table" | "text" | "ocr" | "empty";
}

interface ExtractResult {
  pages: ExtractedPage[];
  error?: string;
}

async function extractText(buffer: Buffer): Promise<ExtractedPage[]> {
  const tmpPath = join(
    tmpdir(),
    "ledger_" + Date.now() + "_" + Math.random().toString(36).slice(2) + ".pdf"
  );

  try {
    await writeFile(tmpPath, buffer);

    const { stdout, stderr } = await execFileAsync(
      PYTHON,
      [getExtractorPath(), tmpPath],
      { maxBuffer: 20 * 1024 * 1024 }
    );

    if (stderr.trim()) {
      console.warn("[extractor] stderr:", stderr.trim());
    }

    const result: ExtractResult = JSON.parse(stdout);

    if (result.error) {
      throw new Error("Text extraction failed: " + result.error);
    }

    const pages = result.pages ?? [];
    const sources = pages.map((p) => "p" + p.page + ":" + p.source).join(", ");
    console.log("[extractor] " + pages.length + " pages extracted - " + sources);

    return pages;
  } finally {
    await unlink(tmpPath).catch(() => {});
  }
}

// ---------------------------------------------------------------------------
// Step 2: Deduplicate across banks
// ---------------------------------------------------------------------------

function deduplicate(transactions: RawTransaction[]): RawTransaction[] {
  const seen = new Set<string>();
  return transactions.filter((t) => {
    const key = t.date + "|" + t.amount + "|" + t.type + "|" + t.description + "|" + t.bank;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export async function extractTransactions(
  buffer: Buffer,
  bank: Bank
): Promise<RawTransaction[]> {
  const pages = await extractText(buffer);
  const result: AIParseResult = await parseStatementWithAI(pages, bank);

  if (result.validationErrors.length > 0) {
    console.warn(
      "[parser] " + result.validationErrors.length + " validation error(s) for " + bank + ":",
      result.validationErrors
    );
  }

  return deduplicate(result.transactions);
}
