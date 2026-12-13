import { catalogColumns } from "../../../release";
import { allRows, bodyOf, failure, partnerToken, respond, serviceClient, unavailable } from "../../server";

export async function POST(request: Request) {
  const input = await bodyOf(request);
  if (input instanceof Response) return input;
  const token = partnerToken(input.token);
  if (!token) return failure("Enter your partner code.", 400);
  const db = serviceClient();
  if (!db) return unavailable();

  const { data: pharmacy, error } = await db.from("pharmacies").select("id, name, city, neighborhood, is_verified, last_synced_at")
    .eq("partner_token", token).eq("status", "active").maybeSingle();
  if (error) return failure("Could not open the dashboard.", 500);
  if (!pharmacy) return failure("This partner code is invalid or inactive.", 401);
  try {
    const [catalog, inventory] = await Promise.all([
      allRows((from, to) => db.from("medicines").select(catalogColumns).order("brand_name").order("id").range(from, to)),
      allRows((from, to) => db.from("pharmacy_inventory").select("id, medicine_id, in_stock, listed_price_pkr")
        .eq("pharmacy_id", pharmacy.id).order("id").range(from, to)),
    ]);
    return respond({ pharmacy, catalog, inventory });
  } catch {
    return failure("Could not load the medicine catalog and inventory.", 500);
  }
}
