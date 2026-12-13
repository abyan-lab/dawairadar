import type { Metadata } from "next";
import { pharmacyHref, type Pharmacy } from "./inventory";

const defaultOrigin = "https://dawairadar.vercel.app";

function siteOrigin() {
  try {
    const url = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? defaultOrigin);
    if (["https:", "http:"].includes(url.protocol) && !url.username && !url.password) return url.origin;
  } catch { /* Use the public production origin. */ }
  return defaultOrigin;
}

export const origin = siteOrigin();
export const siteTitle = "DawaiRadar | Peshawar Pharmacy Stock & DRAP Price Search";
export const siteDescription = "Find medicines in stock at Peshawar pharmacies, compare listed prices with DRAP ceilings, and confirm availability directly with the pharmacy.";
const socialImage = { url: "/opengraph-image", width: 1200, height: 630, alt: "DawaiRadar · Peshawar Pharmacy Stock" };

export function publicUrl(path: string) {
  return new URL(path, origin).href;
}

export function publicMetadata(path: string, title: string, description: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: publicUrl(path) },
    openGraph: { type: "website", siteName: "DawaiRadar", locale: "en_PK", alternateLocale: ["ur_PK"], url: publicUrl(path), title, description, images: [socialImage] },
    twitter: { card: "summary_large_image", title, description, images: [socialImage.url] },
  };
}

export const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${publicUrl("/")}#website`,
  name: "DawaiRadar",
  url: publicUrl("/"),
  inLanguage: ["en-PK", "ur-PK"],
  potentialAction: {
    "@type": "SearchAction",
    target: { "@type": "EntryPoint", urlTemplate: `${publicUrl("/")}?q={search_term_string}` },
    "query-input": "required name=search_term_string",
  },
};

export function pharmacySchema(pharmacy: Pharmacy) {
  const url = publicUrl(pharmacyHref(pharmacy));
  const openingHours = pharmacy.opens && pharmacy.closes && /^\d{2}:\d{2}$/.test(pharmacy.opens) && /^\d{2}:\d{2}$/.test(pharmacy.closes)
    ? { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], opens: pharmacy.opens, closes: pharmacy.closes }
    : undefined;
  return {
    "@context": "https://schema.org",
    "@type": "Pharmacy",
    "@id": `${url}#pharmacy`,
    name: pharmacy.name,
    url,
    address: {
      "@type": "PostalAddress",
      streetAddress: pharmacy.address || undefined,
      addressLocality: pharmacy.city || "Peshawar",
      addressRegion: !pharmacy.city || pharmacy.city === "Peshawar" ? "Khyber Pakhtunkhwa" : undefined,
      addressCountry: "PK",
    },
    telephone: pharmacy.phone ? `+${pharmacy.phone}` : undefined,
    geo: pharmacy.coordinates ? { "@type": "GeoCoordinates", latitude: pharmacy.coordinates.lat, longitude: pharmacy.coordinates.lng } : undefined,
    openingHoursSpecification: openingHours,
  };
}
