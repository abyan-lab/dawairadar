import { randomUUID } from "node:crypto";
import { parsePharmacy } from "../../pharmacy-fields";
import { allRows, bodyOf, failure, respond, serviceClient, unavailable, uuid, verifyAdmin } from "../../server";

const columns = "id, name, city, neighborhood, address, lat, lng, location_confirmed, whatsapp_number, open_time, close_time, status, is_verified, partner_token, last_synced_at";
const defaults = ["Insulin Glargine", "Salbutamol Inhaler", "Amoxicillin + Clavulanate", "Azithromycin", "Amlodipine"];
const commonBrands = ["Panadol", "Augmentin", "Brufen", "Risek", "Glucophage", "Calpol", "Norvasc", "Ventolin"];

export async function GET(request: Request) {
  const rejected = verifyAdmin(request);
  if (rejected) return rejected;
  const db = serviceClient();
  if (!db) return unavailable();
  try {
    const pharmacies = await allRows((from, to) => db.from("pharmacies").select(columns).order("name").order("id").range(from, to));
    return respond({ pharmacies });
  } catch {
    return failure("Could not load pharmacies.", 500);
  }
}

export async function POST(request: Request) {
  const input = await bodyOf(request);
  if (input instanceof Response) return input;
  const rejected = verifyAdmin(request, input);
  if (rejected) return rejected;
  if (input.action === "verify") return respond({ ok: true });
  const fields = parsePharmacy(input);
  if (!fields) return failure("Check the pharmacy details.", 400);
  const db = serviceClient();
  if (!db) return unavailable();

  const partnerToken = randomUUID();
  const { data, error } = await db.from("pharmacies").insert({
    ...fields, status: "active", partner_token: partnerToken,
  }).select("id").single();
  if (error) return failure("Could not add pharmacy.", 500);

  let warning: string | undefined;
  if (input.seed === true) {
    const { data: medicines, error: readError } = await db.from("medicines").select("id").in("brand_name", defaults);
    if (readError) warning = "Pharmacy added. Default inventory could not be loaded.";
    else if (medicines.length) {
      const { error: seedError } = await db.from("pharmacy_inventory").insert(
        medicines.map(({ id }) => ({ pharmacy_id: data.id, medicine_id: id, in_stock: false })),
      );
      if (seedError) warning = "Pharmacy added. Default inventory could not be seeded.";
    }
  }
  return respond({ ok: true, partnerToken, warning });
}

export async function PATCH(request: Request) {
  const input = await bodyOf(request);
  if (input instanceof Response) return input;
  const rejected = verifyAdmin(request, input);
  if (rejected) return rejected;
  if (!uuid(input.id)) return failure("A pharmacy ID is required.", 400);
  const db = serviceClient();
  if (!db) return unavailable();

  if (input.action === "seed_stock") {
    const { data: pharmacy, error } = await db.from("pharmacies").select("id, status").eq("id", input.id).maybeSingle();
    if (error) return failure("Could not check the pharmacy.", 500);
    if (!pharmacy) return failure("Pharmacy not found.", 404);
    if (pharmacy.status !== "active") return failure("Approve the pharmacy before seeding stock.", 409);

    const { data: medicines, error: catalogError } = await db.from("medicines").select("id, brand_name")
      .or(commonBrands.map((brand) => `brand_name.ilike.${brand}%`).join(",")).order("brand_name").order("id");
    if (catalogError) return failure("Could not load the medicine catalog.", 500);
    const selected = commonBrands.flatMap((brand) => {
      const match = medicines.find((medicine) => medicine.brand_name.toLowerCase().startsWith(brand.toLowerCase()));
      return match ? [match] : [];
    }).slice(0, 3);
    if (selected.length < 3) return failure("Add three common medicines to the catalog first.", 409);

    const updatedAt = new Date().toISOString();
    const { error: seedError } = await db.from("pharmacy_inventory").upsert(
      selected.map(({ id }) => ({ pharmacy_id: pharmacy.id, medicine_id: id, in_stock: true, updated_at: updatedAt })),
      { onConflict: "pharmacy_id,medicine_id", defaultToNull: false },
    );
    return seedError ? failure("Could not seed in-stock items.", 500) : respond({ ok: true, medicines: selected.map(({ brand_name }) => brand_name) });
  }

  if (input.action === "approve") {
    const { data: row, error } = await db.from("pharmacies").select("partner_token").eq("id", input.id).eq("status", "pending").maybeSingle();
    if (error) return failure("Could not load the application.", 500);
    if (!row) return failure("Pending application not found.", 404);
    const { data, error: updateError } = await db.from("pharmacies").update({
      status: "active", partner_token: row.partner_token ?? randomUUID(),
    }).eq("id", input.id).eq("status", "pending").select(columns).maybeSingle();
    if (updateError) return failure("Could not approve the pharmacy.", 500);
    return data ? respond({ pharmacy: data }) : failure("Pending application not found.", 404);
  }

  const fields = input.action === "license"
    ? typeof input.verified === "boolean" ? { is_verified: input.verified } : null
    : input.action === "edit" ? parsePharmacy(input) : null;
  if (!fields) return failure("Check the pharmacy details.", 400);
  const { data, error } = await db.from("pharmacies").update(fields).eq("id", input.id).select(columns).maybeSingle();
  if (error) return failure("Could not update the pharmacy.", 500);
  return data ? respond({ pharmacy: data }) : failure("Pharmacy not found.", 404);
}

export async function DELETE(request: Request) {
  const input = await bodyOf(request);
  if (input instanceof Response) return input;
  const rejected = verifyAdmin(request, input);
  if (rejected) return rejected;
  if (!uuid(input.id)) return failure("A pharmacy ID is required.", 400);
  const db = serviceClient();
  if (!db) return unavailable();
  const { error } = await db.from("pharmacies").delete().eq("id", input.id);
  return error ? failure("Could not delete the pharmacy.", 500) : respond({ ok: true });
}
