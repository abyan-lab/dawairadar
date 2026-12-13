import type { Pharmacy } from "./inventory";
import { nearbyAreas, matchesArea } from "./nearby-areas";
import { areaLabel } from "./patient-copy";

export type Place = { name: string; ur: string; aliases: string[]; district?: string; hospital?: boolean; street?: string };

const districts: Place[] = [
  { name: "Saddar", ur: "صدر", aliases: ["Sadar", "Saddar Bazaar", "Peshawar Cantt", "Cantt", "Cantonment", "صدر بازار"] },
  { name: "University Road", ur: "یونیورسٹی روڈ", aliases: ["University Town", "Rahat Abad", "Rahatabad", "Tehkal", "Tahkal"] },
  { name: "Old City", ur: "اندرون شہر", aliases: ["Walled City", "Androon Shehr", "Kabuli Gate", "Khyber Bazaar", "Khyber Bazar"] },
  { name: "Hayatabad", ur: "حیات آباد", aliases: ["Hayat Abad"] },
  { name: "Dabgari Gardens", ur: "ڈبگری گارڈنز", aliases: ["Dabgari", "Dabgari Garden", "ڈبگری"] },
  { name: "Gulbahar", ur: "گلبہار", aliases: ["Gul Bahar", "گل بہار"] },
  { name: "Ring Road", ur: "رنگ روڈ", aliases: [] },
];

const landmarks: Place[] = [
  { name: "White Mosque Main Street Saddar", ur: "سفید مسجد، مین اسٹریٹ صدر", district: "Saddar", street: "Main Street",
    aliases: ["White Mosque", "Safed Masjid", "Safaid Masjid", "Sufaid Masjid", "سفید مسجد"] },
  { name: "Sunehri Masjid", ur: "سنہری مسجد", district: "Saddar", aliases: ["Sunehri Mosque", "Sunheri Masjid", "Sunehri Mosque Road", "Golden Mosque"] },
  { name: "Board Bazar", ur: "بورڈ بازار", district: "University Road", aliases: ["Board Bazaar", "Board Market"] },
  { name: "Tehkal", ur: "تہکال", district: "University Road", aliases: ["Tahkal", "Tehkal Bala", "Tehkal Payan"] },
  { name: "Qissa Khwani", ur: "قصہ خوانی", district: "Old City", aliases: ["Qissa Khawani", "Qissa Khani", "Kissa Khwani", "قصہ خوانی بازار"] },
  ...nearbyAreas.filter(({ coordinates }) => coordinates).map(({ en, ur }, index) => ({
    name: en, ur, district: ["Dabgari Gardens", "University Road", "Hayatabad"][index], hospital: true,
    aliases: [["LRH", "Lady Reading Hospital", "لیڈی ریڈنگ ہسپتال"], ["KTH", "Khyber Teaching Hospital", "خیبر ٹیچنگ ہسپتال"], ["HMC", "Hayatabad Medical Complex", "حیات آباد میڈیکل کمپلیکس"]][index],
  })),
];

export function locationKey(value: string) {
  return value.normalize("NFKC").toLowerCase().replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

const labels = (place: Place) => [place.name, place.ur, ...place.aliases];
const contains = (text: string, phrase: string) => !!phrase && ` ${text} `.includes(` ${phrase} `);

export function locationOptions(neighborhoods: readonly string[]) {
  const entries = new Map([...landmarks, ...districts].map((place) => [locationKey(place.name), place]));
  for (const name of neighborhoods) {
    const key = locationKey(name);
    if (key && !entries.has(key)) entries.set(key, { name, ur: areaLabel(name, "ur"), aliases: [] });
  }
  return [...entries.values()];
}

export function suggestLocations(places: Place[], query: string) {
  const key = locationKey(query);
  if (!key) return places;
  const words = key.split(" ");
  return places.filter((place) => {
    const text = labels(place).concat(place.district ?? "").map(locationKey).join(" ");
    return words.every((word) => text.includes(word));
  });
}

function bestMention(text: string, places: Place[]) {
  return places.flatMap((place) => labels(place).map((alias) => ({ place, alias: locationKey(alias) })))
    .filter(({ alias }) => contains(text, alias)).sort((a, b) => b.alias.length - a.alias.length)[0];
}

// Returns the matched name while retaining an explicitly typed street in the main filter.
export function locationMention(text: string, neighborhoods: readonly string[]) {
  const key = locationKey(text);
  const options = locationOptions(neighborhoods);
  return bestMention(key, options.filter(({ district }) => district)) ?? bestMention(key, options);
}

export function locationFilter(query: string, neighborhoods: readonly string[]) {
  const key = locationKey(query);
  if (!key) return null;
  const mention = locationMention(key, neighborhoods);
  const place = mention?.place;
  const broader = place?.district ? districts.find(({ name }) => name === place.district) : place;
  const streetText = [mention?.alias, ...(broader ? labels(broader).map(locationKey) : []), "near", "peshawar"]
    .filter((value): value is string => !!value).sort((a, b) => b.length - a.length)
    .reduce((remaining, phrase) => ` ${remaining} `.replace(` ${phrase} `, " ").trim(), key);
  const street = /^(road|street|lane|bazaar|bazar|gali|گلی|سڑک)$/.test(streetText) ? "" : streetText;
  return { key, place, broader, street };
}

export type LocationMatch = { tier: 1 | 2; area: string };

export function matchLocation(pharmacy: Pharmacy, filter: NonNullable<ReturnType<typeof locationFilter>>): LocationMatch | null {
  const address = locationKey(`${pharmacy.address ?? ""} ${pharmacy.name}`);
  const neighborhood = locationKey(`${pharmacy.neighborhood} ${areaLabel(pharmacy.neighborhood, "ur")}`);
  const info = `${address} ${neighborhood}`;
  const { place, broader, key, street } = filter;
  const area = broader?.name ?? pharmacy.neighborhood;
  const inDistrict = !!broader && labels(broader).some((name) => contains(info, locationKey(name)));
  const exactLandmark = !!place?.district && labels(place).some((name) => contains(info, locationKey(name)));
  const exactStreet = (inDistrict || !broader) && [street, place?.street ? locationKey(place.street) : ""].some((name) => contains(address, name));
  if (exactLandmark || exactStreet) return { tier: 1, area };
  if (place?.hospital) return matchesArea(pharmacy, place.name) ? { tier: 2, area } : null;
  if (inDistrict || contains(`${info} ${locationKey(pharmacy.city ?? "Peshawar")}`, key)) return { tier: 2, area };
  return null;
}
