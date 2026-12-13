import { dosageForm } from "./dosage-form";
import type { Listing, Medicine, Pharmacy } from "./inventory";

const urduTerms: Record<string, string> = {
  panadol: "پیناڈول پیناڈال", paracetamol: "پیراسیٹامول پیراسیٹامال", augmentin: "اگمنٹن آگمینٹن",
  brufen: "بروفن", risek: "رائزک", glucophage: "گلوکوفیج", insulin: "انسولین",
};

export function searchKey(text: string) {
  return text.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
}

export function searchTerms(query: string) {
  const terms = new Map<string, string>();
  for (const entry of query.split(/[,،\r\n]+/)) {
    const label = entry.trim().replace(/\s+/g, " ");
    const key = searchKey(label);
    if (key && !terms.has(key)) terms.set(key, label);
  }
  return Array.from(terms, ([key, label]) => ({ key, label }));
}

function aliases(text: string) {
  return Object.entries(urduTerms).filter(([word]) => text.includes(word)).map(([, alias]) => alias).join(" ");
}

function brandMatches(medicine: Medicine, term: string) {
  const brand = searchKey(`${medicine.brand} ${medicine.nameUr ?? ""}`);
  return brand.includes(term) || aliases(brand).includes(term);
}

export function medicineScore(medicine: Medicine, term: string): number {
  if (searchKey(medicine.brand) === term || (medicine.nameUr && searchKey(medicine.nameUr) === term)) return 3;
  const dose = /^(.*?)\s+(\d+(?:\.\d+)?)\s*(mg|mcg|ml|iu|g)$/.exec(term);
  if (dose) {
    const label = searchKey(`${medicine.brand} ${medicine.formula} ${medicine.pack}`);
    const strengths = Array.from(label.matchAll(/\b(\d+(?:\.\d+)?)\s*(mg|mcg|ml|iu|g)\b/g));
    return strengths.some((strength) => strength[1] === dose[2] && strength[2] === dose[3])
      ? medicineScore(medicine, dose[1].trim()) : 0;
  }
  if (brandMatches(medicine, term)) return 2;
  const info = searchKey(`${medicine.formula} ${medicine.pack}`);
  return info.includes(term) || aliases(info).includes(term) ? 1 : 0;
}

function formulaKey(medicine: Medicine) {
  const text = searchKey(medicine.formula);
  if (!text || /^(unknown|n\/?a|not listed|-)$/i.test(text)) return "";
  const form = dosageForm(medicine.pack, `${medicine.brand} ${medicine.formula}`);
  const formula = text.replace(/(\d)\s+(?=(?:mg|mcg|ug|g|ml|iu|units?)\b)/g, "$1").replace(/\s*([+/,])\s*/g, "$1");
  return `${formula}|${form}`;
}

export function sameFormulaAlternatives(listings: Listing[], terms: ReturnType<typeof searchTerms>, inStockOnly: boolean) {
  if (!terms.length) return [];
  const catalog = [...new Map(listings.map(({ medicine }) => [medicine.id, medicine])).values()];
  const brands = catalog.filter((medicine) => terms.some(({ key }) => brandMatches(medicine, key)));
  const matchedBrands = new Set(brands.map(({ brand }) => searchKey(brand)));
  const formulas = new Set(brands.map(formulaKey).filter(Boolean));
  const stocked = inStockOnly ? new Set(listings.filter(({ inStock }) => inStock).map(({ medicine }) => medicine.id)) : null;
  const alternatives = new Map<string, Medicine>();
  for (const medicine of catalog) {
    const brand = searchKey(medicine.brand);
    if ((!stocked || stocked.has(medicine.id)) && !matchedBrands.has(brand) && formulas.has(formulaKey(medicine))) alternatives.set(brand, medicine);
  }
  return Array.from(alternatives.values()).sort((a, b) => a.brand.localeCompare(b.brand));
}

export type MedicineTarget = { key: string; label: string; score: (medicine: Medicine) => number };
export type PharmacyMatch = {
  pharmacy: Pharmacy;
  confirmed: number;
  rows: { target: MedicineTarget; listing?: Listing }[];
};

// Each pharmacy listing can satisfy at most one requested medicine.
function assignDistinct(candidates: Listing[][]) {
  const owner = new Map<string, number>();
  const assigned = new Map<number, Listing>();
  function assign(index: number, visited: Set<string>): boolean {
    const rows = candidates[index];
    const free = rows.find(({ medicine }) => !visited.has(medicine.id) && !owner.has(medicine.id));
    for (const listing of free ? [free] : rows) {
      const { id } = listing.medicine;
      if (visited.has(id)) continue;
      visited.add(id);
      const previous = owner.get(id);
      if (previous !== undefined && !assign(previous, visited)) continue;
      owner.set(id, index);
      assigned.set(index, listing);
      return true;
    }
    return false;
  }
  candidates.forEach((_, index) => assign(index, new Set()));
  return assigned;
}

export function rankPharmacyMatches(listings: Listing[], targets: MedicineTarget[], distances: Map<string, number>): PharmacyMatch[] {
  if (!targets.length) return [];
  const pharmacies = new Map<string, { pharmacy: Pharmacy; stock: Listing[] }>();
  for (const listing of listings) {
    const pharmacy = pharmacies.get(listing.pharmacy.id) ?? { pharmacy: listing.pharmacy, stock: [] };
    pharmacy.stock.push(listing);
    pharmacies.set(listing.pharmacy.id, pharmacy);
  }
  return Array.from(pharmacies.values()).flatMap(({ pharmacy, stock }) => {
    const candidates = targets.map((target) => stock.map((listing) => ({ listing, score: target.score(listing.medicine) }))
      .filter(({ score }) => score > 0).sort((a, b) => b.score - a.score || Number(!!a.listing.unreported) - Number(!!b.listing.unreported))
      .map(({ listing }) => listing));
    const confirmed = assignDistinct(candidates.map((rows) => rows.filter(({ inStock }) => inStock)));
    const unconfirmed = assignDistinct(candidates.map((rows, index) => confirmed.has(index) ? [] : rows.filter(({ inStock }) => !inStock)));
    if (!confirmed.size && !unconfirmed.size) return [];
    return [{
      pharmacy, confirmed: confirmed.size,
      rows: targets.map((target, index) => ({ target, listing: confirmed.get(index) ?? unconfirmed.get(index) })),
    }];
  }).sort((a, b) => b.confirmed - a.confirmed
    || (distances.get(a.pharmacy.id) ?? Infinity) - (distances.get(b.pharmacy.id) ?? Infinity)
    || a.pharmacy.name.localeCompare(b.pharmacy.name));
}
