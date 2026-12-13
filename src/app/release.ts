export const reviewTags = ["stock_confirmed", "matched_drap", "out_on_arrival"] as const;
export type ReviewTag = (typeof reviewTags)[number];

export type CatalogMedicine = {
  id: string;
  brand_name: string;
  generic_formula: string;
  name_ur: string | null;
  category: string;
  pack_size: string;
  drap_mrp_pkr: number | null;
  image_url: string | null;
};

export type StoreFields = {
  name: string; city: string; neighborhood: string; address: string;
  whatsapp: string; openTime: string; closeTime: string; lat: string; lng: string;
};

export type AdminPharmacy = {
  id: string; name: string; city: string; neighborhood: string; address: string; lat: number; lng: number;
  location_confirmed: boolean;
  whatsapp_number: string | null; open_time: string | null; close_time: string | null;
  status: "active" | "pending"; is_verified: boolean; partner_token: string | null; last_synced_at: string | null;
};

export type InventoryEntry = {
  id: string; medicine_id: string; in_stock: boolean; listed_price_pkr: number | null;
};

export type PartnerDashboard = {
  pharmacy: Pick<AdminPharmacy, "id" | "name" | "city" | "neighborhood" | "is_verified" | "last_synced_at">;
  catalog: CatalogMedicine[];
  inventory: InventoryEntry[];
};

export const catalogColumns = "id, brand_name, generic_formula, name_ur, category, pack_size, drap_mrp_pkr, image_url";

export function httpsImageUrl(value: string | null | undefined): value is string {
  if (!value || !/^https:\/\//i.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}
