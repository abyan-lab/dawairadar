import { createHash, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export function respond(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export function failure(error: string, status: number) {
  return respond({ error }, status);
}

export async function bodyOf(request: Request): Promise<Record<string, unknown> | Response> {
  try {
    const body = await request.json();
    if (body && typeof body === "object" && !Array.isArray(body)) return body;
  } catch {
    return failure("Invalid JSON body.", 400);
  }
  return failure("Invalid request.", 400);
}

export function serviceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
}

export const unavailable = () => failure("The database service is unavailable.", 503);

export function verifyAdmin(request: Request, body?: Record<string, unknown>) {
  const expected = process.env.ADMIN_PIN;
  if (!expected) return failure("ADMIN_PIN is not configured.", 503);
  const pin = request.headers.get("x-admin-pin") ?? body?.pin;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  if (typeof pin !== "string" || pin.length > 200 || !timingSafeEqual(digest(pin), digest(expected))) {
    return failure("That passcode is not correct.", 401);
  }
  return null;
}

export function uuid(value: unknown): value is string {
  return typeof value === "string" && /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value);
}

export function clean(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().replace(/\p{Cc}/gu, " ").slice(0, max) : "";
}

export function partnerToken(value: unknown) {
  return typeof value === "string" && value.trim().length <= 200 ? value.trim() : "";
}

export function money(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 99_999_999.99;
}

export async function allRows<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const rows: T[] = [];
  const size = 500;
  for (let offset = 0; ; offset += size) {
    const { data, error } = await page(offset, offset + size - 1);
    if (error || !data) throw error ?? new Error("Missing rows");
    rows.push(...data);
    if (data.length < size) return rows;
  }
}
