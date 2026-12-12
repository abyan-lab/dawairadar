import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";


export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const { token, inventoryId, inStock } = body as Record<string, unknown>;
  if (typeof token !== "string" || !token.trim() || token.length > 200 || typeof inventoryId !== "string" || !inventoryId.trim() || inventoryId.length > 100 || typeof inStock !== "boolean") {
    return NextResponse.json({ error: "Token, inventoryId, and boolean inStock are required." }, { status: 400 });
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.json({ error: "Supabase server credentials are not configured." }, { status: 503 });

  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: pharmacy, error: pharmacyError } = await supabase.from("pharmacies").select("id").eq("partner_token", token.trim()).maybeSingle();
  if (pharmacyError) return NextResponse.json({ error: "Could not verify partner credentials." }, { status: 503 });
  if (!pharmacy) return NextResponse.json({ error: "Invalid partner token." }, { status: 401 });

  const { data: inventory, error } = await supabase.from("pharmacy_inventory").update({ in_stock: inStock, updated_at: new Date().toISOString() }).eq("id", inventoryId.trim()).eq("pharmacy_id", pharmacy.id).select("id").maybeSingle();
  if (error) return NextResponse.json({ error: "Could not update inventory." }, { status: 503 });
  if (!inventory) return NextResponse.json({ error: "Inventory item not found for this pharmacy." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
