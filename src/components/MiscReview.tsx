"use client";

import { useState } from "react";
import { Transaction, ALL_CATEGORIES, Category } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { BankBadge } from "./Timeline";

interface Props {
  transactions: Transaction[];
  onCategoryUpdate: (id: string, category: Category) => void;
}

export default function MiscReview({ transactions, onCategoryUpdate }: Props) {
  const [saving, setSaving] = useState<string | null>(null);
  const [localCategories, setLocalCategories] = useState<
    Record<string, Category>
  >({});

  if (transactions.length === 0) {
    return (
      <div className="text-center py-16">
        <p className="text-4xl mb-3">✅</p>
        <p className="text-lg font-medium">All transactions categorized!</p>
        <p className="text-sm text-muted-foreground mt-1">
          No miscellaneous transactions remain.
        </p>
      </div>
    );
  }

  const handleSave = async (t: Transaction) => {
    const category = localCategories[t.id] ?? t.category;
    if (category === t.category) return;

    setSaving(t.id);
    try {
      const res = await fetch(`/api/transactions/${t.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category }),
      });
      if (!res.ok) throw new Error("Failed to save.");
      onCategoryUpdate(t.id, category);
    } catch {
      alert("Failed to save. Try again.");
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="space-y-3">
      {transactions.map((t) => {
        const selected = localCategories[t.id] ?? "Miscellaneous";
        const changed = selected !== "Miscellaneous";

        return (
          <div
            key={t.id}
            className="bg-card border border-border rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-4"
          >
            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <BankBadge bank={t.bank} />
                <span className="text-xs text-muted-foreground">
                  {formatDate(t.date)}
                </span>
              </div>
              <p className="text-sm font-medium truncate">{t.description}</p>
              <p
                className={`text-sm font-bold mt-1 ${
                  t.type === "Credit"
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-red-600 dark:text-red-400"
                }`}
              >
                {t.type === "Credit" ? "+" : "-"}
                {formatCurrency(t.amount)}
              </p>
            </div>

            {/* Category selector + save */}
            <div className="flex items-center gap-2 shrink-0">
              <select
                value={selected}
                onChange={(e) =>
                  setLocalCategories((prev) => ({
                    ...prev,
                    [t.id]: e.target.value as Category,
                  }))
                }
                className="select-filter"
              >
                {ALL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <button
                onClick={() => handleSave(t)}
                disabled={!changed || saving === t.id}
                className="px-3 py-1.5 text-xs rounded-lg bg-primary text-primary-foreground font-medium disabled:opacity-40 hover:bg-primary/90 transition-colors"
              >
                {saving === t.id ? "…" : "Save"}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
