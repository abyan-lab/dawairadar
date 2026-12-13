import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { pharmacyHref, readActivePharmacies, supabase } from "./inventory";
import { publicUrl } from "./seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const entries = ["/", "/partner", "/privacy"].map((path) => ({ url: publicUrl(path) }));
  if (!supabase) return entries;
  try {
    const stores = await readActivePharmacies(supabase, AbortSignal.timeout(5000));
    return [...entries, ...stores.map((store) => ({ url: publicUrl(pharmacyHref(store)) }))];
  } catch {
    return entries;
  }
}
