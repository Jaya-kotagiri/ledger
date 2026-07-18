"use client";

import { ALL_CATEGORIES, Category } from "@/lib/types";

export interface Filters {
  category: Category | "";
  bank: "SBI" | "Kotak" | "";
  type: "Credit" | "Debit" | "";
  from: string;
  to: string;
  search: string;
}

interface Props {
  filters: Filters;
  onChange: (filters: Filters) => void;
}

export default function FilterBar({ filters, onChange }: Props) {
  const set = (key: keyof Filters, value: string) =>
    onChange({ ...filters, [key]: value });

  const hasActive =
    filters.category ||
    filters.bank ||
    filters.type ||
    filters.from ||
    filters.to ||
    filters.search;

  return (
    <div className="space-y-3">
      {/* Search */}
      <input
        type="text"
        placeholder="Search description… (e.g. swiggy, atm)"
        value={filters.search}
        onChange={(e) => set("search", e.target.value)}
        className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
      />

      {/* Row of selects */}
      <div className="flex flex-wrap gap-2">
        <select
          value={filters.category}
          onChange={(e) => set("category", e.target.value)}
          className="select-filter"
        >
          <option value="">All Categories</option>
          {ALL_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={filters.bank}
          onChange={(e) => set("bank", e.target.value)}
          className="select-filter"
        >
          <option value="">All Banks</option>
          <option value="SBI">SBI</option>
          <option value="Kotak">Kotak</option>
        </select>

        <select
          value={filters.type}
          onChange={(e) => set("type", e.target.value)}
          className="select-filter"
        >
          <option value="">Credit & Debit</option>
          <option value="Credit">Credit</option>
          <option value="Debit">Debit</option>
        </select>

        <input
          type="date"
          value={filters.from}
          onChange={(e) => set("from", e.target.value)}
          className="select-filter"
          title="From date"
        />
        <input
          type="date"
          value={filters.to}
          onChange={(e) => set("to", e.target.value)}
          className="select-filter"
          title="To date"
        />

        {hasActive && (
          <button
            onClick={() =>
              onChange({
                category: "",
                bank: "",
                type: "",
                from: "",
                to: "",
                search: "",
              })
            }
            className="px-3 py-1.5 text-xs rounded-lg border border-destructive text-destructive hover:bg-destructive/10 transition-colors"
          >
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
}
