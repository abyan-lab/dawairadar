import { failure, respond, serviceClient, unavailable, verifyAdmin } from "../../server";

export async function GET(request: Request) {
  const rejected = verifyAdmin(request);
  if (rejected) return rejected;
  const db = serviceClient();
  if (!db) return unavailable();
  const { data, error } = await db.rpc("founder_kpis");
  return error ? failure("Could not load analytics.", 500) : respond(data);
}
