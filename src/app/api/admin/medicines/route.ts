import { catalogColumns, httpsImageUrl } from "../../../release";
import { allRows, bodyOf, clean, failure, money, respond, serviceClient, unavailable, uuid, verifyAdmin } from "../../server";

export async function GET(request: Request) {
  const rejected = verifyAdmin(request);
  if (rejected) return rejected;
  const db = serviceClient();
  if (!db) return unavailable();
  try {
    const medicines = await allRows((from, to) => db.from("medicines").select(catalogColumns).order("brand_name").order("id").range(from, to));
    return respond({ medicines });
  } catch {
    return failure("Could not load the catalog.", 500);
  }
}

async function save(request: Request, update: boolean) {
  const input = await bodyOf(request);
  if (input instanceof Response) return input;
  const rejected = verifyAdmin(request, input);
  if (rejected) return rejected;
  const brand_name = clean(input.brand_name, 140);
  const generic_formula = clean(input.generic_name, 180);
  const name_ur = clean(input.name_ur, 140) || null;
  const category = clean(input.category, 70);
  const pack_size = clean(input.pack_size, 80);
  const image_url = clean(input.image_url, 2048) || null;
  const drap_mrp_pkr = input.drap_max_price ?? null;
  if (!brand_name || !generic_formula || !category || !pack_size
    || (image_url && !httpsImageUrl(image_url))
    || (drap_mrp_pkr !== null && !money(drap_mrp_pkr)) || (update && !uuid(input.id))) {
    return failure("Check the medicine details. Reference photos require an HTTPS URL.", 400);
  }
  const db = serviceClient();
  if (!db) return unavailable();
  const fields = { brand_name, generic_formula, name_ur, category, pack_size, drap_mrp_pkr, image_url };
  const query = update ? db.from("medicines").update(fields).eq("id", input.id) : db.from("medicines").insert(fields);
  const { data, error } = await query.select(catalogColumns).maybeSingle();
  if (error?.code === "23505") return failure("This brand and pack already exist.", 409);
  if (error) return failure("Could not save the medicine.", 500);
  return data ? respond({ medicine: data }) : failure("Medicine not found.", 404);
}

export function POST(request: Request) { return save(request, false); }
export function PATCH(request: Request) { return save(request, true); }
