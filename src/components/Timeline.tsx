"use client";

import { Transaction } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/utils";

interface Props {
  transactions: Transaction[];
}

const CATEGORY_EMOJI: Record<string, string> = {
  Income: "💰",
  Food: "🍔",
  Grocery: "🛒",
  Shopping: "🛍️",
  Transport: "🚗",
  Rent: "🏠",
  Bills: "⚡",
  "Cash Withdrawal": "🏧",
  "Bank Transfer": "↔️",
  Entertainment: "🎬",
  Medical: "💊",
  Miscellaneous: "📌",
};

export default function Timeline({ transactions }: Props) {
  if (transactions.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        No transactions found.
      </div>
    );
  }

  // Group by date
  const grouped = transactions.reduce<Record<string, Transaction[]>>(
    (acc, t) => {
      if (!acc[t.date]) acc[t.date] = [];
      acc[t.date].push(t);
      return acc;
    },
    {}
  );

  const sortedDates = Object.keys(grouped).sort((a, b) =>
    b.localeCompare(a)
  );

  return (
    <div className="space-y-6">
      {sortedDates.map((date) => (
        <div key={date}>
          {/* Date header */}
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-2">
            {formatDate(date)}
          </p>

          <div className="space-y-2">
            {grouped[date].map((t) => (
              <div
                key={t.id}
                className="flex items-start justify-between bg-card border border-border rounded-lg px-4 py-3 gap-4"
              >
                {/* Left: emoji + description + category */}
                <div className="flex items-start gap-3 min-w-0">
                  <span className="text-xl mt-0.5">
                    {CATEGORY_EMOJI[t.category] ?? "📌"}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">
                      {t.description}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-muted-foreground">
                        {t.category}
                      </span>
                      <BankBadge bank={t.bank} />
                    </div>
                  </div>
                </div>

                {/* Right: amount + balance */}
                <div className="text-right shrink-0">
                  <p
                    className={`text-sm font-semibold ${
                      t.type === "Credit"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-red-600 dark:text-red-400"
                    }`}
                  >
                    {t.type === "Credit" ? "+" : "-"}
                    {formatCurrency(t.amount)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Bal {formatCurrency(t.balance)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function BankBadge({ bank }: { bank: string }) {
  return (
    <span
      className={`text-[10px] font-bold px-1.5 py-0.5 rounded text-white ${
        bank === "SBI" ? "bg-blue-600" : "bg-red-600"
      }`}
    >
      {bank}
    </span>
  );
}
