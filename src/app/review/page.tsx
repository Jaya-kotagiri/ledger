"use client";

import { useCallback, useEffect, useState } from "react";
import MiscReview from "@/components/MiscReview";
import { Transaction, Category } from "@/lib/types";

export default function ReviewPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMisc = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/transactions?category=Miscellaneous");
    const data = await res.json();
    setTransactions(data.transactions ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchMisc();
  }, [fetchMisc]);

  const handleUpdate = (id: string, _category: Category) => {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Miscellaneous Review</h1>
        <p className="text-sm text-muted-foreground mt-1">
          AI wasn't confident about these. Pick the right category.
        </p>
      </div>

      {loading ? (
        <div className="text-center py-12 text-muted-foreground animate-pulse">
          Loading…
        </div>
      ) : (
        <>
          {transactions.length > 0 && (
            <p className="text-sm text-muted-foreground">
              {transactions.length} transaction
              {transactions.length !== 1 ? "s" : ""} to review
            </p>
          )}
          <MiscReview
            transactions={transactions}
            onCategoryUpdate={handleUpdate}
          />
        </>
      )}
    </div>
  );
}
