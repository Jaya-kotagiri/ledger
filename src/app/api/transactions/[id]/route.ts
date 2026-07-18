import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { ALL_CATEGORIES, Category } from "@/lib/types";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params;
  const body = await req.json();
  const { category } = body as { category: Category };

  if (!ALL_CATEGORIES.includes(category)) {
    return NextResponse.json({ error: "Invalid category." }, { status: 400 });
  }

  const { error } = await supabase
    .from("transactions")
    .update({ category })
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
