import { bodyOf, failure, partnerToken, respond, serviceClient, unavailable } from "../../server";

export async function POST(request: Request) {
  const input = await bodyOf(request);
  if (input instanceof Response) return input;
  const token = partnerToken(input.token);
  const { inventoryId, inStock } = input;
  if (!token || typeof inventoryId !== "string" || !inventoryId.trim() || inventoryId.length > 100 || typeof inStock !== "boolean") {
    return failure("Token, inventoryId, and boolean inStock are required.", 400);
  }
  const db = serviceClient();
  if (!db) return unavailable();

  const { data: pharmacy, error: pharmacyError } = await db.from("pharmacies").select("id")
    .eq("partner_token", token).eq("status", "active").maybeSingle();
  if (pharmacyError) return failure("Could not verify partner credentials.", 503);
  if (!pharmacy) return failure("Invalid partner token.", 401);

  const { data, error } = await db.from("pharmacy_inventory")
    .update({ in_stock: inStock, updated_at: new Date().toISOString() })
    .eq("id", inventoryId.trim()).eq("pharmacy_id", pharmacy.id).select("id").maybeSingle();
  if (error) return failure("Could not update inventory.", 503);
  return data ? respond({ ok: true }) : failure("Inventory item not found for this pharmacy.", 404);
}
