import { createClient } from "@supabase/supabase-js";
import { catalogColumns, type CatalogMedicine, type ReviewTag } from "./release";
import { allRows } from "./supabase-pages";
import type { Language } from "./patient-copy";

export type Coordinates = { lat: number; lng: number };
export type Category = "all" | "fever" | "antibiotic" | "stomach" | "diabetes";
export type Medicine = { id: string; brand: string; formula: string; pack: string; category: string; mrp: number | null; nameUr?: string | null; imageUrl?: string | null };
export type Pharmacy = {
  id: string; name: string; neighborhood: string; coordinates: Coordinates | null; address?: string;
  whatsapp: string | null; opens: string | null; closes: string | null;
  lastSyncedAt?: string | null; rating?: number; reviewCount?: number; recentTags?: ReviewTag[];
};
export type Listing = { id: string; medicine: Medicine; pharmacy: Pharmacy; inStock: boolean; price: number | null; unreported?: boolean };
export type BasketLine = { medicine: Medicine; quantity: number };

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const supabase = url && key ? createClient(url, key) : null;

type PharmacyRow = {
  id: string; name: string; neighborhood: string; address: string; lat: number; lng: number;
  whatsapp_number: string | null; open_time: string | null; close_time: string | null;
  last_synced_at: string | null; location_confirmed: boolean;
};
type InventoryRow = {
  id: string; pharmacy_id: string; medicine_id: string; in_stock: boolean; listed_price_pkr: number | null;
};
type ReviewRow = { pharmacy_id: string; rating: number; review_count: number; recent_tags: ReviewTag[] };

export async function readInventory(client: NonNullable<typeof supabase>) {
  const [stores, catalog, rows] = await Promise.all([
    allRows((from, to) => client.from("pharmacies")
      .select("id, name, neighborhood, address, lat, lng, whatsapp_number, open_time, close_time, last_synced_at, location_confirmed")
      .eq("city", "Peshawar").eq("status", "active").order("name").order("id").range(from, to)
      .overrideTypes<PharmacyRow[], { merge: false }>()),
    allRows((from, to) => client.from("medicines").select(catalogColumns).order("brand_name").order("id").range(from, to)
      .overrideTypes<CatalogMedicine[], { merge: false }>()),
    allRows((from, to) => client.from("pharmacy_inventory")
      .select("id, pharmacy_id, medicine_id, in_stock, listed_price_pkr, pharmacies!inner(id)")
      .eq("pharmacies.city", "Peshawar").eq("pharmacies.status", "active").order("id").range(from, to)
      .overrideTypes<InventoryRow[], { merge: false }>()),
  ]);
  const ratings = new Map<string, ReviewRow>();
  if (stores.length) {
    const ids = stores.map(({ id }) => id);
    const batches = Array.from({ length: Math.ceil(ids.length / 100) }, (_, index) => ids.slice(index * 100, index * 100 + 100));
    const summaries = await Promise.all(batches.map((batch) => client.from("pharmacy_review_summary")
      .select("pharmacy_id, rating, review_count, recent_tags").in("pharmacy_id", batch).overrideTypes<ReviewRow[], { merge: false }>()));
    for (const { data } of summaries) {
      for (const row of data ?? []) ratings.set(row.pharmacy_id, row);
    }
  }

  const byPair = new Map(rows.map((row) => [`${row.pharmacy_id}/${row.medicine_id}`, row]));
  const medicines = catalog.map((row): Medicine => ({
    id: row.id, brand: row.brand_name, formula: row.generic_formula, pack: row.pack_size,
    category: row.category, mrp: row.drap_mrp_pkr, nameUr: row.name_ur, imageUrl: row.image_url,
  }));
  return stores.flatMap((store): Listing[] => {
    const rating = ratings.get(store.id);
    const pharmacy: Pharmacy = {
      id: store.id, name: store.name, neighborhood: store.neighborhood, address: store.address,
      coordinates: store.location_confirmed ? { lat: store.lat, lng: store.lng } : null,
      whatsapp: whatsappNumber(store.whatsapp_number),
      opens: store.open_time?.slice(0, 5) ?? null, closes: store.close_time?.slice(0, 5) ?? null,
      lastSyncedAt: store.last_synced_at, rating: rating?.rating, reviewCount: rating?.review_count, recentTags: rating?.recent_tags,
    };
    return medicines.map((medicine) => {
      const id = `${pharmacy.id}/${medicine.id}`;
      const row = byPair.get(id);
      return { id, pharmacy, medicine, inStock: row?.in_stock === true, price: row?.listed_price_pkr ?? null, unreported: !row };
    });
  });
}

function whatsappNumber(value: string | null) {
  let digits = value?.replace(/\D/g, "") ?? "";
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = `92${digits.slice(1)}`;
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : null;
}

export function categoryFor(medicine: Medicine): Category {
  const category = medicine.category.toLowerCase();
  if (/antibiotic|antibacterial/.test(category)) return "antibiotic";
  if (/gastro|stomach|digestive/.test(category)) return "stomach";
  if (/diabet|antidiabetic/.test(category)) return "diabetes";
  if (/fever|pain|analgesic|antipyretic/.test(category) || /paracetamol/i.test(medicine.formula)) return "fever";
  return "all";
}

export function isOpenAt({ opens, closes }: Pharmacy, nowMinutes: number | null) {
  if (!opens || !closes || nowMinutes === null) return null;
  const toMinutes = (time: string) => {
    const [hour, minute] = time.split(":").map(Number);
    return hour * 60 + minute;
  };
  const start = toMinutes(opens);
  const end = toMinutes(closes);
  return start <= end ? nowMinutes >= start && nowMinutes < end : nowMinutes >= start || nowMinutes < end;
}

export function distanceKm(from: Coordinates, to: Coordinates) {
  const radians = Math.PI / 180;
  const a = Math.sin((to.lat - from.lat) * radians / 2) ** 2
    + Math.cos(from.lat * radians) * Math.cos(to.lat * radians)
    * Math.sin((to.lng - from.lng) * radians / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, a)));
}

export function directionsUrl({ lat, lng }: Coordinates) {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

export function priceCheck({ price, medicine }: Listing) {
  if (price === null || medicine.mrp === null) return "unknown";
  return price <= medicine.mrp ? "within" : "above";
}

export function rankPharmacies(listings: Listing[], basket: BasketLine[], distances: Map<string, number>) {
  if (!basket.length) return [];

  const stock = new Map<string, { pharmacy: Pharmacy; medicines: Map<string, Listing> }>();
  for (const listing of listings) {
    if (!listing.inStock) continue;
    const { pharmacy, medicine } = listing;
    if (!stock.has(pharmacy.id)) stock.set(pharmacy.id, { pharmacy, medicines: new Map() });
    stock.get(pharmacy.id)?.medicines.set(medicine.id, listing);
  }

  return Array.from(stock.values()).flatMap(({ pharmacy, medicines }) => {
    const available = basket.flatMap((line) => {
      const listing = medicines.get(line.medicine.id);
      return listing ? [{ line, listing }] : [];
    });
    if (!available.length) return [];
    const missing = basket.filter(({ medicine }) => !medicines.has(medicine.id));
    const total = available.every(({ listing }) => listing.price !== null)
      ? available.reduce((sum, { line, listing }) => sum + Math.round((listing.price ?? 0) * 100) * line.quantity, 0) / 100
      : null;
    const checks = available.map(({ listing }) => priceCheck(listing));
    const ceiling = checks.includes("above") ? "above" : checks.includes("unknown") ? "unknown" : "within";
    return [{ pharmacy, available, missing, total, ceiling } as const];
  }).sort((a, b) => b.available.length - a.available.length
    || (distances.get(a.pharmacy.id) ?? Infinity) - (distances.get(b.pharmacy.id) ?? Infinity)
    || a.pharmacy.name.localeCompare(b.pharmacy.name));
}

export const formatPkr = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 2 }).format;

export function shareListingUrl({ pharmacy, medicine, price, inStock, unreported }: Listing, language: Language, demo: boolean) {
  const en = language === "en";
  const amount = (value: number | null) => value === null
    ? en ? "Not listed" : "درج نہیں"
    : `PKR ${formatPkr(value)}`;
  const location = [pharmacy.name, pharmacy.address ?? pharmacy.neighborhood, "Peshawar"].filter(Boolean);
  const text = [
    `DawaiRadar · ${!en && medicine.nameUr ? medicine.nameUr : medicine.brand}`,
    `${medicine.formula} · ${medicine.pack}`,
    `${en ? "Store price" : "اسٹور کی قیمت"}: ${amount(price)}`,
    `${en ? "DRAP ceiling" : "سرکاری حد"}: ${amount(demo ? null : medicine.mrp)}`,
    `${en ? "Pharmacy" : "میڈیکل اسٹور"}: ${location.join(", ")}`,
    ...(pharmacy.coordinates ? [directionsUrl(pharmacy.coordinates)] : []),
    demo ? en ? "Demo listing" : "نمونہ اندراج"
      : inStock ? en ? "Reported in stock" : "دستیاب بتایا گیا"
        : unreported ? en ? "Call to confirm availability" : "دستیابی فون پر معلوم کریں"
          : en ? "Reported out of stock" : "اسٹاک دستیاب نہیں بتایا گیا",
  ].join("\n");
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function pickupUrl(offer: ReturnType<typeof rankPharmacies>[number], coordinates: Coordinates | null) {
  const itemLine = ({ medicine, quantity }: BasketLine) =>
    `- ${quantity}x ${medicine.brand} (${medicine.formula} · ${medicine.pack})`;
  const text = [
    `Express pickup — ${offer.pharmacy.name}`,
    "",
    "Medicines listed in stock:",
    ...offer.available.map(({ line }) => itemLine(line)),
    ...(offer.missing.length ? ["", "Please confirm if these are also available:", ...offer.missing.map(itemLine)] : []),
    "",
    offer.total === null ? "Estimated total for in-stock medicines: Please confirm in PKR."
      : `Estimated total for in-stock medicines: PKR ${formatPkr(offer.total)}`,
    ...(coordinates ? [`My live location pin: https://www.google.com/maps/search/?api=1&query=${coordinates.lat},${coordinates.lng}`] : []),
    "",
    "Assalam-o-Alaikum, I am on my way to pick up this order—please keep it packed at the counter. (Attaching prescription photo below)",
  ].join("\n");
  return `https://wa.me/${offer.pharmacy.whatsapp}?text=${encodeURIComponent(text)}`;
}

const demoPharmacies: Pharmacy[] = [
  { id: "demo-dabgari", name: "Dabgari Demo Pharmacy", neighborhood: "Dabgari Gardens", coordinates: { lat: 34.0063, lng: 71.5751 }, whatsapp: null, opens: "09:00", closes: "23:00" },
  { id: "demo-hayatabad", name: "Hayatabad Demo Pharmacy", neighborhood: "Hayatabad", coordinates: { lat: 33.9939, lng: 71.4369 }, whatsapp: null, opens: "08:00", closes: "22:00" },
  { id: "demo-university", name: "University Road Demo Pharmacy", neighborhood: "University Road", coordinates: { lat: 34.0024, lng: 71.4890 }, whatsapp: null, opens: "10:00", closes: "23:30" },
];
const demoMedicines: Medicine[] = [
  { id: "panadol", brand: "Panadol", formula: "Paracetamol 500 mg", pack: "20 tablets", category: "Pain relief", mrp: 80 },
  { id: "augmentin", brand: "Augmentin", formula: "Amoxicillin + Clavulanate 625 mg", pack: "6 tablets", category: "Antibiotic", mrp: 310 },
  { id: "risek", brand: "Risek", formula: "Omeprazole 20 mg", pack: "14 capsules", category: "Gastrointestinal", mrp: null },
  { id: "glucophage", brand: "Glucophage", formula: "Metformin 500 mg", pack: "50 tablets", category: "Diabetes", mrp: 180 },
  { id: "brufen", brand: "Brufen", formula: "Ibuprofen 400 mg", pack: "20 tablets", category: "Pain relief", mrp: 165 },
];
const demoStock: [number, number, boolean, number][] = [
  [0, 0, true, 75], [1, 1, true, 305], [2, 2, true, 240], [1, 3, true, 170],
  [0, 4, false, 165], [0, 1, true, 320], [0, 2, true, 245], [1, 0, false, 75],
];
export const demoListings: Listing[] = demoStock.map(([pharmacy, medicine, inStock, price], index) => ({
  id: `demo-${index}`, pharmacy: demoPharmacies[pharmacy], medicine: demoMedicines[medicine], inStock, price,
}));
