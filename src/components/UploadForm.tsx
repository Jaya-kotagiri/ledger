"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";

interface FileState {
  sbi: File | null;
  kotak: File | null;
}

export default function UploadForm() {
  const router = useRouter();
  const [files, setFiles] = useState<FileState>({ sbi: null, kotak: null });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const sbiRef = useRef<HTMLInputElement>(null);
  const kotakRef = useRef<HTMLInputElement>(null);

  const handleFile = (bank: "sbi" | "kotak", file: File | null) => {
    setFiles((prev) => ({ ...prev, [bank]: file }));
    setError(null);
  };

  const handleAnalyze = async () => {
    if (!files.sbi && !files.kotak) {
      setError("Upload at least one PDF to continue.");
      return;
    }

    setLoading(true);
    setError(null);
    setProgress("Extracting transactions…");

    const form = new FormData();
    if (files.sbi) form.append("sbi_file", files.sbi);
    if (files.kotak) form.append("kotak_file", files.kotak);

    try {
      setProgress("AI categorizing transactions…");
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error ?? "Upload failed.");

      setProgress(`Done! Imported ${data.count} transactions.`);
      setTimeout(() => router.push("/dashboard"), 800);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Something went wrong.";
      setError(msg);
      setProgress(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-lg space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight">Ledger</h1>
          <p className="mt-2 text-muted-foreground">
            Upload your bank statements. AI handles the rest.
          </p>
        </div>

        {/* Upload cards */}
        <div className="grid gap-4">
          <UploadCard
            label="SBI"
            file={files.sbi}
            inputRef={sbiRef}
            onChange={(f) => handleFile("sbi", f)}
            color="bg-blue-50 border-blue-200 dark:bg-blue-950/30 dark:border-blue-800"
            badge="bg-blue-600"
          />
          <UploadCard
            label="Kotak"
            file={files.kotak}
            inputRef={kotakRef}
            onChange={(f) => handleFile("kotak", f)}
            color="bg-red-50 border-red-200 dark:bg-red-950/30 dark:border-red-800"
            badge="bg-red-600"
          />
        </div>

        {/* Error */}
        {error && (
          <p className="text-sm text-destructive text-center">{error}</p>
        )}

        {/* Progress */}
        {progress && !error && (
          <p className="text-sm text-muted-foreground text-center animate-pulse">
            {progress}
          </p>
        )}

        {/* Analyze button */}
        <button
          onClick={handleAnalyze}
          disabled={loading || (!files.sbi && !files.kotak)}
          className="w-full py-3 px-4 rounded-lg bg-primary text-primary-foreground font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? "Analyzing…" : "Analyze"}
        </button>

        {/* Already have data */}
        <p className="text-center text-sm text-muted-foreground">
          Already uploaded?{" "}
          <a
            href="/dashboard"
            className="underline underline-offset-2 hover:text-foreground"
          >
            Go to Dashboard
          </a>
        </p>
      </div>
    </div>
  );
}

interface UploadCardProps {
  label: string;
  file: File | null;
  inputRef: React.RefObject<HTMLInputElement>;
  onChange: (file: File | null) => void;
  color: string;
  badge: string;
}

function UploadCard({
  label,
  file,
  inputRef,
  onChange,
  color,
  badge,
}: UploadCardProps) {
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const dropped = e.dataTransfer.files[0];
    if (dropped?.type === "application/pdf") onChange(dropped);
  };

  return (
    <div
      className={`border-2 border-dashed rounded-xl p-5 cursor-pointer transition-colors ${color}`}
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf"
        className="hidden"
        onChange={(e) => onChange(e.target.files?.[0] ?? null)}
      />
      <div className="flex items-center gap-3">
        <span className={`text-xs font-bold text-white px-2 py-0.5 rounded ${badge}`}>
          {label}
        </span>
        {file ? (
          <div className="flex-1 flex items-center justify-between">
            <span className="text-sm font-medium truncate">{file.name}</span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onChange(null);
                if (inputRef.current) inputRef.current.value = "";
              }}
              className="ml-2 text-muted-foreground hover:text-foreground text-xs"
            >
              ✕
            </button>
          </div>
        ) : (
          <span className="text-sm text-muted-foreground">
            Drop PDF here or click to browse
          </span>
        )}
      </div>
    </div>
  );
}
