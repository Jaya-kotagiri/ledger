import { NextRequest, NextResponse } from "next/server";
import { extractTransactions } from "@/lib/parsers";
import { categorizeTransactions } from "@/lib/openai";
import { supabase } from "@/lib/supabase";
import { Bank } from "@/lib/types";

export async function POST(req: NextRequest) {
  const startMs = Date.now();

  try {
    const formData = await req.formData();

    const uploadedFiles: { buffer: Buffer; bank: Bank }[] = [];

    for (const [field, file] of Array.from(formData.entries())) {
      if (!(file instanceof File)) continue;

      let bank: Bank | null = null;
      if (field === "sbi_file") bank = "SBI";
      else if (field === "kotak_file") bank = "Kotak";
      else continue;

      const bytes = await file.arrayBuffer();
      uploadedFiles.push({ buffer: Buffer.from(bytes), bank });
    }

    if (uploadedFiles.length === 0) {
      return NextResponse.json(
        { error: "No PDF files provided." },
        { status: 400 }
      );
    }

    const allRaw = [];
    for (const { buffer, bank } of uploadedFiles) {
      console.log("[upload] Starting parse for", bank);
      const txns = await extractTransactions(buffer, bank);
      console.log("[upload]", bank, ":", txns.length, "transactions extracted");
      allRaw.push(...txns);
    }

    if (allRaw.length === 0) {
      return NextResponse.json(
        {
          error:
            "No transactions could be extracted. " +
            "The file may be a scanned image (OCR not yet supported) or contain no transaction data.",
        },
        { status: 422 }
      );
    }

    console.log("[upload] Categorizing", allRaw.length, "transactions...");
    const categories = await categorizeTransactions(allRaw);

    const rows = allRaw.map((t, i) => ({
      date: t.date,
      amount: t.amount,
      type: t.type,
      description: t.description,
      category: categories[i],
      balance: t.balance,
      bank: t.bank,
    }));

    const { error: dbError } = await supabase
      .from("transactions")
      .insert(rows);

    if (dbError) {
      console.error("[upload] Database insert failed:", dbError.message);
      return NextResponse.json(
        { error: "Transactions parsed but failed to save." },
        { status: 500 }
      );
    }

    const totalMs = Date.now() - startMs;
    console.log("[upload] Done:", rows.length, "rows saved in", totalMs + "ms");

    return NextResponse.json({
      success: true,
      count: rows.length,
      durationMs: totalMs,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal server error.";
    console.error("[upload] Error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
