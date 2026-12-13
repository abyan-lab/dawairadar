import { cities, type Language } from "./patient-copy";

export const expansionCities = {
  Mardan: cities.Mardan, Islamabad: cities.Islamabad, Lahore: cities.Lahore, Karachi: cities.Karachi,
  Abbottabad: "ایبٹ آباد", Swat: "سوات", Nowshera: "نوشہرہ", Charsadda: "چارسدہ", Kohat: "کوہاٹ",
  Rawalpindi: "راولپنڈی", Faisalabad: "فیصل آباد", Multan: "ملتان", Sialkot: "سیالکوٹ",
  Hyderabad: "حیدرآباد", Sukkur: "سکھر", Quetta: "کوئٹہ", Gwadar: "گوادر",
  Gilgit: "گلگت", Muzaffarabad: "مظفرآباد",
};

export function cityKey(city: string) {
  return city.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
}

export function requestCityName(value: unknown) {
  if (typeof value !== "string") return null;
  const name = value.normalize("NFKC").trim().replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 80 || !/^[\p{L}\p{M}][\p{L}\p{M}\p{N} .’'-]*$/u.test(name)) return null;
  if (cityKey(name) === cityKey("Peshawar") || cityKey(name) === cityKey(cities.Peshawar)) return null;
  return Object.entries(expansionCities).find(([english, urdu]) => cityKey(english) === cityKey(name) || cityKey(urdu) === cityKey(name))?.[0] ?? name;
}

export function expansionCityLabel(city: string, language: Language) {
  return language === "ur" && Object.hasOwn(expansionCities, city)
    ? expansionCities[city as keyof typeof expansionCities] : city;
}
