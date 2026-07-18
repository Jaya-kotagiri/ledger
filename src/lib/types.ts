export type Bank = "SBI" | "Kotak";

export type TransactionType = "Credit" | "Debit";

export type Category =
  | "Income"
  | "Food"
  | "Grocery"
  | "Shopping"
  | "Transport"
  | "Rent"
  | "Bills"
  | "Cash Withdrawal"
  | "Bank Transfer"
  | "Entertainment"
  | "Medical"
  | "Miscellaneous";

export const ALL_CATEGORIES: Category[] = [
  "Income",
  "Food",
  "Grocery",
  "Shopping",
  "Transport",
  "Rent",
  "Bills",
  "Cash Withdrawal",
  "Bank Transfer",
  "Entertainment",
  "Medical",
  "Miscellaneous",
];

export interface Transaction {
  id: string;
  date: string; // ISO date string YYYY-MM-DD
  amount: number;
  type: TransactionType;
  description: string;
  category: Category;
  balance: number;
  bank: Bank;
}

// Raw parsed transaction before AI categorization
export interface RawTransaction {
  date: string;
  amount: number;
  type: TransactionType;
  description: string;
  balance: number;
  bank: Bank;
}

export interface DashboardStats {
  currentBalance: number;
  income: number;
  expenses: number;
  savings: number;
}

export interface CategoryBreakdown {
  category: Category;
  amount: number;
  count: number;
}
