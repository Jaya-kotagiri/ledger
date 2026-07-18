#!/usr/bin/env python3
"""
Bank-agnostic PDF text extractor.

Usage:
    python3 extract_text.py <pdf_path>

Output (stdout):
    JSON { "pages": [ { "page": 1, "text": "...", "source": "table|text|ocr|empty" } ] }

Extraction strategy (in priority order):
    1. pdfplumber table extraction  — best for PDFs with proper table structure (e.g. Kotak)
    2. pdfplumber text extraction   — best for text-embedded PDFs (e.g. SBI)
    3. OCR hook                     — placeholder; extend here for scanned pages

The caller (Node.js AI parser) is responsible for all interpretation.
This module only extracts; it never parses transaction data.
"""

import sys
import json


def extract_page_via_tables(page) -> str:
    """
    Convert pdfplumber tables to pipe-delimited text rows.
    Returns empty string if no useful tables found.
    """
    lines = []
    try:
        tables = page.extract_tables()
    except Exception:
        return ""

    for table in tables:
        for row in table:
            if not row:
                continue
            # Skip rows that are entirely empty/None
            cells = [cell.replace("\n", " ").strip() if cell else "" for cell in row]
            if any(cells):
                lines.append(" | ".join(cells))

    return "\n".join(lines)


def extract_page_via_text(page) -> str:
    """
    Raw text extraction preserving layout as much as possible.
    """
    try:
        return page.extract_text(layout=True) or ""
    except Exception:
        # layout=True requires pdfplumber >= 0.9; fall back to default
        try:
            return page.extract_text() or ""
        except Exception:
            return ""


def ocr_page(page) -> str:
    """
    OCR hook — not yet implemented.
    Extend here to add pytesseract / easyocr / AWS Textract support
    for scanned pages that have zero embedded text.

    Example:
        import pytesseract
        img = page.to_image(resolution=300).original
        return pytesseract.image_to_string(img)
    """
    return ""


def extract_pdf(pdf_path: str) -> dict:
    try:
        import pdfplumber
    except ImportError:
        return {"error": "pdfplumber not installed. Run: pip install pdfplumber"}

    pages_out = []

    try:
        with pdfplumber.open(pdf_path) as pdf:
            for i, page in enumerate(pdf.pages, start=1):
                # --- Strategy 1: table extraction ---
                table_text = extract_page_via_tables(page)
                if table_text.strip():
                    pages_out.append({"page": i, "text": table_text, "source": "table"})
                    continue

                # --- Strategy 2: embedded text ---
                raw_text = extract_page_via_text(page)
                if raw_text.strip():
                    pages_out.append({"page": i, "text": raw_text, "source": "text"})
                    continue

                # --- Strategy 3: OCR (plug in here) ---
                ocr_text = ocr_page(page)
                if ocr_text.strip():
                    pages_out.append({"page": i, "text": ocr_text, "source": "ocr"})
                    continue

                # Truly empty page — log it, skip it
                pages_out.append({"page": i, "text": "", "source": "empty"})

    except Exception as e:
        return {"error": f"Failed to open PDF: {e}"}

    return {"pages": pages_out}


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({"error": "Usage: extract_text.py <pdf_path>"}), file=sys.stderr)
        sys.exit(1)

    result = extract_pdf(sys.argv[1])
    print(json.dumps(result))
