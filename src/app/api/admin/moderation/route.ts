import { allRows, bodyOf, failure, respond, serviceClient, unavailable, uuid, verifyAdmin } from "../../server";

export async function GET(request: Request) {
  const rejected = verifyAdmin(request);
  if (rejected) return rejected;
  const db = serviceClient();
  if (!db) return unavailable();
  try {
    const [reviews, feedback, cities] = await Promise.all([
      allRows((from, to) => db.from("stock_reviews").select("id, rating, tags, created_at, pharmacies(name)").order("created_at", { ascending: false }).order("id").range(from, to)),
      allRows((from, to) => db.from("app_feedback").select("id, rating, message, created_at").order("created_at", { ascending: false }).order("id").range(from, to)),
      allRows((from, to) => db.from("city_requests").select("id, city, requested_at").order("requested_at", { ascending: false }).order("id").range(from, to)),
    ]);
    return respond({ reviews, feedback, cities });
  } catch {
    return failure("Could not load reports and requests.", 500);
  }
}

export async function DELETE(request: Request) {
  const input = await bodyOf(request);
  if (input instanceof Response) return input;
  const rejected = verifyAdmin(request, input);
  if (rejected) return rejected;
  const table = input.kind === "reviews" ? "stock_reviews" : input.kind === "feedback" ? "app_feedback" : input.kind === "cities" ? "city_requests" : null;
  if (!table || !uuid(input.id)) return failure("Invalid report.", 400);
  const db = serviceClient();
  if (!db) return unavailable();
  const { error } = await db.from(table).delete().eq("id", input.id);
  return error ? failure("Could not delete the report.", 500) : respond({ ok: true });
}
