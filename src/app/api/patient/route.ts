import { reviewTags, type ReviewTag } from "../../release";
import { requestCityName } from "../../city-requests";
import { bodyOf, clean, failure, respond, serviceClient, unavailable, uuid } from "../server";

export async function POST(request: Request) {
  const input = await bodyOf(request);
  if (input instanceof Response) return input;
  const db = serviceClient();
  if (!db) return unavailable();

  if (input.action === "city_request") {
    const city = requestCityName(input.city);
    if (!city) return failure("Enter a valid city outside the current launch area.", 400);
    const { error } = await db.from("city_requests").insert({ city });
    return error ? failure("Could not record the city request.", 500) : respond({ ok: true }, 201);
  }

  if (input.action === "search") {
    const { error } = await db.from("analytics_events").insert({ event_type: "search" });
    return error ? failure("Could not record search.", 500) : respond({ ok: true });
  }
  if (input.action === "unmet_demand") {
    const query = clean(input.query, 200).replace(/\s+/g, " ");
    const neighborhood = clean(input.neighborhood, 100) || "Peshawar";
    if (query.length < 2) return failure("Enter a medicine name.", 400);
    const { error } = await db.rpc("record_medicine_request", { p_query: query, p_neighborhood: neighborhood });
    return error ? failure("Could not request the medicine.", 500) : respond({ ok: true }, 201);
  }
  if (input.action === "whatsapp_pickup") {
    if (!uuid(input.pharmacyId)) return failure("A pharmacy is required.", 400);
    const { data: pharmacy, error: lookupError } = await db.from("pharmacies").select("id, whatsapp_number")
      .eq("id", input.pharmacyId).eq("status", "active").maybeSingle();
    if (lookupError) return failure("Could not check the pharmacy.", 500);
    if (!pharmacy?.whatsapp_number) return failure("Pickup is unavailable.", 404);
    const { data, error } = await db.from("analytics_events")
      .insert({ event_type: "whatsapp_pickup", pharmacy_id: pharmacy.id }).select("id").single();
    return error ? failure("Could not record pickup.", 500) : respond({ receipt: data.id }, 201);
  }
  if (input.action !== "stock_review" && input.action !== "feedback") return failure("Invalid patient action.", 400);
  const rating = input.rating;
  if (typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5) return failure("Choose a rating from 1 to 5.", 400);
  if (input.action === "feedback") {
    const message = clean(input.message, 1000);
    if (!message) return failure("Enter your feedback.", 400);
    const { error } = await db.from("app_feedback").insert({ rating, message });
    return error ? failure("Could not submit feedback.", 500) : respond({ ok: true }, 201);
  }

  if (!uuid(input.receipt) || !Array.isArray(input.tags) || input.tags.length < 1 || input.tags.length > 3
    || !input.tags.every((tag) => reviewTags.includes(tag as ReviewTag))) return failure("Choose at least one verification tag.", 400);
  const tags = [...new Set(input.tags)];
  if (tags.includes("stock_confirmed") && tags.includes("out_on_arrival")) return failure("Choose one stock outcome.", 400);
  const { data, error } = await db.rpc("record_stock_review", { p_receipt: input.receipt, p_rating: rating, p_tags: tags });
  if (error) return failure("Could not submit stock review.", 500);
  return data ? respond({ ok: true }, 201) : failure("This pickup review was already used or has expired.", 409);
}
