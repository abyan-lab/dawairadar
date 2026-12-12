import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";


const neighborhoods = new Set(["Dabgari Gardens", "Hayatabad", "University Road", "Saddar"]);
const neighborhoodCoordinates: Record<string, [number, number]> = {
  "Dabgari Gardens": [34.0063, 71.5751], Hayatabad: [33.9939, 71.4369],
  "University Road": [34.0024, 71.4890], Saddar: [34.0007, 71.5588],
};
const defaults = ["Insulin Glargine", "Salbutamol Inhaler", "Amoxicillin + Clavulanate", "Azithromycin", "Amlodipine"];
const clean = (value: unknown, limit: number) => typeof value === "string" ? value.trim().replace(/[<>\u0000-\u001f]/g, "").slice(0, limit) : "";

export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const input = body as Record<string, unknown>;
  if (typeof input.pin !== "string" || input.pin !== (process.env.ADMIN_PIN || "peshawar2026")) return NextResponse.json({ error: "That passcode is not correct." }, { status: 401 });
  if (input.action === "verify") return NextResponse.json({ ok: true });

  const name = clean(input.name, 100);
  const neighborhood = clean(input.neighborhood, 80);
  const address = clean(input.address, 200);
  const whatsapp = typeof input.whatsapp === "string" ? input.whatsapp.trim() : "";
  const openTime = typeof input.openTime === "string" ? input.openTime : "";
  const closeTime = typeof input.closeTime === "string" ? input.closeTime : "";
  if (!name || !address || !neighborhoods.has(neighborhood) || !/^923\d{9}$/.test(whatsapp) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(openTime) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(closeTime) || typeof input.seed !== "boolean") {
    return NextResponse.json({ error: "Check the pharmacy name, neighborhood, address, WhatsApp number, hours, and seed option." }, { status: 400 });
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ error: "Configure SUPABASE_SERVICE_ROLE_KEY on the server before adding pharmacies." }, { status: 503 });

  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const partnerToken = randomUUID();
  const [lat, lng] = neighborhoodCoordinates[neighborhood];
  const { data: pharmacy, error } = await supabase.from("pharmacies").insert({
    name, neighborhood, address, lat, lng, whatsapp_number: whatsapp, phone: whatsapp,
    open_time: openTime, close_time: closeTime, partner_token: partnerToken,
  }).select("id").single();
  if (error || !pharmacy) return NextResponse.json({ error: "Could not add pharmacy." }, { status: 500 });

  let seedWarning: string | undefined;
  if (input.seed) {
    const { data: medicines, error: medicineError } = await supabase.from("medicines").select("id, brand_name");
    if (medicineError) seedWarning = "Pharmacy added, but default inventory could not be loaded.";
    else {
      const ids = (medicines ?? []).filter((medicine: any) => defaults.some((brand) => (medicine.brand_name ?? "").toLowerCase() === brand.toLowerCase())).map((medicine: any) => medicine.id);
      if (ids.length) {
        const { error: inventoryError } = await supabase.from("pharmacy_inventory").insert(ids.map((medicine_id: string) => ({ pharmacy_id: pharmacy.id, medicine_id, in_stock: false })));
        if (inventoryError) seedWarning = "Pharmacy added, but default inventory could not be seeded.";
      }
    }
  }
  return NextResponse.json({ ok: true, partnerToken, warning: seedWarning });
}
