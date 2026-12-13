import { parsePharmacy } from "../../pharmacy-fields";
import { bodyOf, failure, respond, serviceClient, unavailable } from "../../server";

export async function POST(request: Request) {
  const input = await bodyOf(request);
  if (input instanceof Response) return input;
  const fields = parsePharmacy(input);
  if (!fields) return failure("Check the pharmacy details and WhatsApp number.", 400);
  const db = serviceClient();
  if (!db) return unavailable();
  const { error } = await db.from("pharmacies").insert({ ...fields, status: "pending" });
  return error ? failure("Could not submit the application.", 500) : respond({ ok: true }, 201);
}
