import OpenAI from "openai";
import { Category, RawTransaction, ALL_CATEGORIES } from "./types";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const SYSTEM_PROMPT = `You are a financial categorization assistant for Indian bank transactions.

Given bank transactions, categorize each into exactly one of:
Income, Food, Grocery, Shopping, Transport, Rent, Bills, Cash Withdrawal, Bank Transfer, Entertainment, Medical, Miscellaneous

Rules:
- UPI transfers to/from people → Bank Transfer (unless description suggests salary → Income)
- ATM → Cash Withdrawal
- Swiggy, Zomato, restaurants → Food
- BigBasket, DMart, kirana → Grocery
- Amazon, Flipkart, Meesho → Shopping
- Uber, Ola, metro, petrol → Transport
- Electricity, water, internet, mobile recharge → Bills
- Netflix, Spotify, movies → Entertainment
- Pharmacy, hospital, doctor → Medical
- Salary, credited by employer → Income
- If uncertain → Miscellaneous

Return ONLY a JSON array with the same number of elements as input.
Each element: { "index": number, "category": string }`;

/**
 * Categorize transactions in batches (max 50 per call to avoid token limits).
 */
export async function categorizeTransactions(
  transactions: RawTransaction[]
): Promise<Category[]> {
  const categories: Category[] = new Array(transactions.length).fill(
    "Miscellaneous"
  );

  const BATCH_SIZE = 50;

  for (let i = 0; i < transactions.length; i += BATCH_SIZE) {
    const batch = transactions.slice(i, i + BATCH_SIZE);

    const payload = batch.map((t, idx) => ({
      index: idx,
      date: t.date,
      type: t.type,
      amount: t.amount,
      description: t.description,
    }));

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        temperature: 0,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: `Categorize these transactions:\n${JSON.stringify(payload, null, 2)}`,
          },
        ],
        response_format: { type: "json_object" },
      });

      const content = response.choices[0].message.content ?? "{}";
      const parsed = JSON.parse(content);

      // Handle both { results: [...] } and direct array
      const results: { index: number; category: string }[] = Array.isArray(
        parsed
      )
        ? parsed
        : parsed.results ?? parsed.categories ?? Object.values(parsed)[0] ?? [];

      for (const item of results) {
        const globalIdx = i + item.index;
        if (
          globalIdx < transactions.length &&
          ALL_CATEGORIES.includes(item.category as Category)
        ) {
          categories[globalIdx] = item.category as Category;
        }
      }
    } catch (err) {
      console.error("OpenAI categorization error for batch", i, err);
      // Leave as Miscellaneous for this batch
    }
  }

  return categories;
}
