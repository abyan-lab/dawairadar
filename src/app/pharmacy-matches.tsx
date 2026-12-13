"use client";

import Link from "next/link";
import { useState } from "react";
import { medicineDescription, pharmacyHref, type Pharmacy } from "./inventory";
import { ListingAvailability, ListingPrice } from "./listing-details";
import type { PharmacyMatch } from "./medicine-search";
import { areaLabel, copy, type Language } from "./patient-copy";
import type { PendingPickup } from "./patient-feedback";
import { PharmacyActions } from "./pharmacy-actions";
import type { LocationMatch } from "./peshawar-location";

export function PharmacyMatches({ matches, distances, language, demo, onWhatsApp, pickups, review, locationMatches }: {
  matches: PharmacyMatch[];
  distances: Map<string, number>;
  language: Language;
  demo: boolean;
  onWhatsApp?: (pharmacy: Pharmacy) => void;
  pickups?: PendingPickup[];
  review?: (pickup: PendingPickup) => void;
  locationMatches?: Map<string, LocationMatch | null>;
}) {
  const [limit, setLimit] = useState(4);
  const t = copy[language];
  const urdu = language === "ur";
  if (!matches.length) return <p className="mt-3 text-slate-600">{t.noOffers}</p>;

  return <>
    <ol className="mt-3 space-y-3">
      {matches.slice(0, limit).map(({ pharmacy, confirmed, rows }) => {
        const distance = distances.get(pharmacy.id);
        const location = locationMatches?.get(pharmacy.id);
        const pending = pickups?.find((pickup) => pickup.pharmacyId === pharmacy.id);
        const requested = rows.map(({ target, listing }) => listing ? medicineDescription(listing.medicine) : target.label);
        return <li key={pharmacy.id} className="patient-card min-w-0 p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <Link href={pharmacyHref(pharmacy)} prefetch={false} className="inline-flex min-h-12 items-center font-bold text-emerald-800 underline underline-offset-4">
                <bdi>{pharmacy.name}</bdi>
              </Link>
              <p className="text-sm text-slate-600"><bdi>{areaLabel(pharmacy.neighborhood, language)}</bdi>{distance !== undefined && <> · {distance.toFixed(1)} {t.away}</>}</p>
              {location && <p className={`pill mt-1 ${location.tier === 1 ? "pill-stock" : "pill-neutral"}`}>{location.tier === 1
                ? urdu ? "عین گلی یا مقام کا نتیجہ" : "Exact Street / Landmark Match"
                : urdu ? `${areaLabel(location.area, "ur")} کے قریب` : `Nearby in ${location.area}`}</p>}
            </div>
            <span className={`pill ${confirmed === rows.length ? "pill-stock" : "pill-neutral"}`}>{t.coverage(confirmed, rows.length)}</span>
          </div>
          <ul className="mt-3 divide-y divide-slate-200 border-y border-slate-200">
            {rows.map(({ target, listing }) => <li key={target.key} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div className="min-w-0">
                <bdi className="block font-semibold">{listing ? urdu && listing.medicine.nameUr ? listing.medicine.nameUr : listing.medicine.brand : target.label}</bdi>
                {listing && <bdi className="block text-sm text-slate-600">{listing.medicine.formula} · {listing.medicine.pack}</bdi>}
              </div>
              {listing ? <div className="flex flex-wrap items-center gap-2">
                <ListingAvailability item={listing} language={language} />
                <ListingPrice item={listing} language={language} demo={demo} />
              </div> : <span className="pill pill-neutral">{urdu ? "اس اسٹور پر درج نہیں" : "No matching listing"}</span>}
            </li>)}
          </ul>
          <div className="mt-3 flex flex-wrap gap-2">
            <PharmacyActions pharmacy={pharmacy} medicines={requested} language={language} demo={demo} primary={!!onWhatsApp}
              onWhatsApp={onWhatsApp ? () => onWhatsApp(pharmacy) : undefined} />
            {pending && review && <button className="button button-outlined" type="button" onClick={() => review(pending)}>
              {urdu ? "اسٹاک کی درستگی پر رائے دیں" : "Rate Stock Accuracy"}
            </button>}
          </div>
        </li>;
      })}
    </ol>
    {matches.length > limit && <button type="button" className="button button-outlined mt-3" onClick={() => setLimit((count) => count + 4)}>
      {urdu ? "مزید اسٹورز دکھائیں" : "Show more pharmacies"}
    </button>}
  </>;
}
