import { distanceKm, type Coordinates, type Pharmacy } from "./inventory";
import { areaLabel } from "./patient-copy";
import { searchKey } from "./medicine-search";

type Area = { en: string; ur: string; coordinates?: Coordinates; descriptions: string[] };

// Hospital centers from OpenStreetMap ways 1233840745, 273254601 and 1237187905.
export const nearbyAreas: Area[] = [
  { en: "Near LRH", ur: "لیڈی ریڈنگ ہسپتال کے قریب", coordinates: { lat: 34.01194, lng: 71.56711 },
    descriptions: ["lrh", "lady reading hospital", "dabgari", "khyber bazar", "لیڈی ریڈنگ", "ڈبگری"] },
  { en: "Near KTH", ur: "خیبر ٹیچنگ ہسپتال کے قریب", coordinates: { lat: 33.99671, lng: 71.48604 },
    descriptions: ["kth", "khyber teaching hospital", "rahat abad", "university town", "university road", "خیبر ٹیچنگ"] },
  { en: "Near HMC", ur: "حیات آباد میڈیکل کمپلیکس کے قریب", coordinates: { lat: 33.99238, lng: 71.44984 },
    descriptions: ["hmc", "hayatabad medical complex", "hayatabad phase 4", "hayatabad phase iv", "حیات آباد میڈیکل کمپلیکس"] },
  { en: "Dabgari Gardens", ur: "ڈبگری گارڈنز", descriptions: ["dabgari", "ڈبگری"] },
];

export function matchesArea(pharmacy: Pharmacy, query: string) {
  const needle = searchKey(query);
  if (!needle) return true;
  const info = searchKey(`${pharmacy.neighborhood} ${areaLabel(pharmacy.neighborhood, "ur")} ${pharmacy.address ?? ""} ${pharmacy.name}`);
  const area = nearbyAreas.find(({ en, ur }) => [en, ur, en.replace(/^Near /, "")].some((name) => searchKey(name) === needle));
  if (!area) return info.includes(needle);
  if (area.coordinates && pharmacy.coordinates) return distanceKm(area.coordinates, pharmacy.coordinates) <= 2;
  return area.descriptions.some((description) => info.includes(description));
}
