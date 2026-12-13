import { bodyOf, failure, money, partnerToken, respond, serviceClient, unavailable, uuid } from "../../server";

export async function POST(request: Request) {
  const input = await bodyOf(request);
  if (input instanceof Response) return input;
  const token = partnerToken(input.token);
  if (!token || !Array.isArray(input.items) || input.items.length < 1 || input.items.length > 500) {
    return failure("A partner code and 1–500 stock rows are required.", 400);
  }
  const ids = new Set<string>();
  const items: { medicine_id: string; in_stock: boolean; price: number | null }[] = [];
  for (const item of input.items) {
    if (!item || typeof item !== "object" || !uuid(item.medicine_id) || ids.has(item.medicine_id.toLowerCase())
      || typeof item.in_stock !== "boolean" || (item.price != null && !money(item.price))) {
      return failure("Check the medicine, price, stock status, and duplicate rows.", 400);
    }
    ids.add(item.medicine_id.toLowerCase());
    items.push({ medicine_id: item.medicine_id, in_stock: item.in_stock, price: item.price ?? null });
  }
  const db = serviceClient();
  if (!db) return unavailable();
  const { data, error } = await db.rpc("publish_store_stock", { p_token: token, p_items: items });
  if (error?.code === "23503") return failure("A medicine changed in the catalog. Refresh the preview.", 409);
  if (error) return failure("Could not publish stock. The batch was not saved.", 500);
  return data ? respond(data) : failure("Invalid or inactive partner code.", 401);
}
