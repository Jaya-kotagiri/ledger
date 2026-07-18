import { createClient } from "@supabase/supabase-js";

// Normalize the Supabase project URL.
// The JS client appends /rest/v1 itself, so if the env var already contains it
// every request hits /rest/v1/rest/v1/<table> which returns 404.
//
//   Correct:  https://<project>.supabase.co
//   Broken:   https://<project>.supabase.co/rest/v1/   <- common mistake
function normalizeSupabaseUrl(raw: string): string {
  return raw
    .replace(/\/rest\/v1\/?$/, "")
    .replace(/\/+$/, "");
}

const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseUrl = normalizeSupabaseUrl(rawUrl);
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Database = {
  public: {
    Tables: {
      transactions: {
        Row: {
          id: string;
          date: string;
          amount: number;
          type: "Credit" | "Debit";
          description: string;
          category: string;
          balance: number;
          bank: "SBI" | "Kotak";
          created_at: string;
        };
        Insert: Omit<
          Database["public"]["Tables"]["transactions"]["Row"],
          "id" | "created_at"
        >;
        Update: Partial<
          Database["public"]["Tables"]["transactions"]["Insert"]
        >;
      };
    };
  };
};
