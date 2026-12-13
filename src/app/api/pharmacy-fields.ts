import { cities } from "../patient-copy";
import { clean } from "./server";

const centers: Record<string, [number, number]> = {
  "Dabgari Gardens": [34.0063, 71.5751], Hayatabad: [33.9939, 71.4369],
  "University Road": [34.0024, 71.4890], Saddar: [34.0007, 71.5588],
  Peshawar: [34.0151, 71.5249], Mardan: [34.1988, 72.0404], Islamabad: [33.6844, 73.0479],
  Lahore: [31.5204, 74.3587], Karachi: [24.8607, 67.0011],
};

export function parsePharmacy(input: Record<string, unknown>) {
  const name = clean(input.name, 100);
  const city = clean(input.city, 30) || "Peshawar";
  const neighborhood = clean(input.neighborhood, 100);
  const address = clean(input.address, 200);
  const open = clean(input.openTime, 5);
  const close = clean(input.closeTime, 5);
  const time = /^([01]\d|2[0-3]):[0-5]\d$/;
  let phone = clean(input.whatsapp, 30).replace(/\D/g, "");
  if (phone.startsWith("00")) phone = phone.slice(2);
  if (phone.startsWith("0")) phone = `92${phone.slice(1)}`;
  if (!name || !Object.hasOwn(cities, city) || !neighborhood || !address || !/^923\d{9}$/.test(phone)
    || (open && !time.test(open)) || (close && !time.test(close)) || Boolean(open) !== Boolean(close)) return null;

  const supplied = [input.lat, input.lng].map((value) => typeof value === "string" ? value.trim() : value);
  const hasCoordinates = supplied.some((value) => value != null && value !== "");
  const [lat, lng] = hasCoordinates
    ? supplied.map((value) => (typeof value === "number" || typeof value === "string" && value !== "") ? Number(value) : NaN)
    : (city === "Peshawar" && Object.hasOwn(centers, neighborhood) ? centers[neighborhood] : undefined) ?? centers[city];
  if (!(lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180)) return null;

  return { name, city, neighborhood, address, lat, lng, location_confirmed: hasCoordinates, phone, whatsapp_number: phone, open_time: open || null, close_time: close || null };
}
