"use client";

import { useMemo, useRef } from "react";
import { ChevronUp, ClipboardList, MessageCircle, Minus, Plus, X } from "lucide-react";
import { formatPkr, pickupUrl, rankPharmacies, type ChecklistLine, type Coordinates, type Listing, type Medicine } from "./inventory";
import { areaLabel, copy, type Language } from "./patient-copy";
import { trackPickup, type PendingPickup } from "./patient-feedback";

type Props = {
  checklist: ChecklistLine[];
  listings: Listing[];
  distances: Map<string, number>;
  coordinates: Coordinates | null;
  changeQuantity: (medicine: Medicine, change: number) => void;
  language: Language;
  demo: boolean;
  pickups: PendingPickup[];
  review: (pickup: PendingPickup) => void;
};

export function PrescriptionChecklist({ checklist, listings, distances, coordinates, changeQuantity, language, demo, pickups, review }: Props) {
  const t = copy[language];
  const drawer = useRef<HTMLDialogElement>(null);
  const offers = useMemo(() => rankPharmacies(listings, checklist, distances), [listings, checklist, distances]);
  const count = checklist.length;

  return (
    <>
      {count > 0 && <aside className="checklist-bar" aria-label={t.checklist}>
        <div className="patient-width flex items-center justify-between gap-3 py-2.5 sm:py-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="checklist-icon"><ClipboardList size={23} aria-hidden="true" /></span>
            <div><p className="font-bold">{t.checklist}</p><p className="text-sm text-slate-600" aria-live="polite">{t.selected(count)}</p></div>
          </div>
          <button type="button" aria-haspopup="dialog" aria-controls="prescription-checklist" className="button button-primary shrink-0" onClick={() => drawer.current?.showModal()}>
            {t.viewChecklist}<ChevronUp size={19} aria-hidden="true" />
          </button>
        </div>
      </aside>}

      <dialog id="prescription-checklist" ref={drawer} className="checklist-drawer" aria-labelledby="checklist-title">
        <div className="checklist-heading">
          <div className="flex items-center gap-3">
            <span className="checklist-icon"><ClipboardList size={23} aria-hidden="true" /></span>
            <div><h2 id="checklist-title" className="text-xl font-bold">{t.checklist}</h2>{count > 0 && <p className="text-sm text-slate-600">{t.selected(count)}</p>}</div>
          </div>
          <button type="button" className="button button-outlined icon-button" aria-label={t.close} onClick={() => drawer.current?.close()} autoFocus>
            <X size={21} aria-hidden="true" />
          </button>
        </div>
        <div className="space-y-6 px-4 py-5 sm:px-7">
          <p className="text-slate-600">{t.checklistHelp}</p>
          {count > 0 && (
            <>
              <ul className="divide-y divide-slate-200 rounded-2xl border border-slate-200">
                {checklist.map(({ medicine, quantity }) => (
                  <li key={medicine.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-4">
                    <div className="min-w-0"><bdi className="block font-bold">{medicine.brand}</bdi><bdi className="block text-sm text-slate-600">{medicine.pack}</bdi></div>
                    <div className="flex items-center gap-1">
                      <button type="button" className="button button-outlined icon-button" aria-label={`${quantity === 1 ? t.remove : t.decrease} — ${medicine.brand}`} onClick={() => changeQuantity(medicine, -1)}>
                        <Minus size={18} aria-hidden="true" />
                      </button>
                      <bdi className="min-w-9 text-center font-semibold" aria-live="polite">{quantity}x</bdi>
                      <button type="button" className="button button-outlined icon-button" aria-label={`${t.increase} — ${medicine.brand}`} onClick={() => changeQuantity(medicine, 1)}>
                        <Plus size={18} aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
              <section aria-labelledby="pickup-options">
                <h3 id="pickup-options" className="text-xl font-bold">{t.offers}</h3>
                <p className="mt-1 text-sm text-slate-600">{t.availability}</p>
                {coordinates && !demo && offers.some(({ pharmacy }) => pharmacy.whatsapp) && <p className="mt-1 text-sm text-slate-600">{t.pinNotice}</p>}
                {offers.length === 0 && <p className="mt-3 text-slate-600">{t.noOffers}</p>}
                <ol className="mt-4 space-y-3">
                  {offers.map((offer) => {
                    const { pharmacy, available, missing, total, ceiling } = offer;
                    const distance = distances.get(pharmacy.id);
                    const pending = pickups.find((pickup) => pickup.pharmacyId === pharmacy.id);
                    return (
                      <li key={pharmacy.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <bdi className="block font-bold">{pharmacy.name}</bdi>
                            <p className="text-sm text-slate-600"><bdi>{areaLabel(pharmacy.neighborhood, language)}</bdi>{distance !== undefined && <> · {distance.toFixed(1)} {t.away}</>}</p>
                          </div>
                          <span className={`pill ${missing.length ? "pill-neutral" : "pill-stock"}`}>{t.coverage(available.length, count)}</span>
                        </div>
                        {missing.length > 0 && <p className="mt-2 text-sm text-slate-600">{t.missing}{": "}<bdi>{missing.map(({ medicine }) => medicine.brand).join(", ")}</bdi></p>}
                        <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
                          <div>
                            <p className="text-sm text-slate-600">{missing.length ? t.partial : t.total}</p>
                            <p className="font-bold">{total === null ? t.confirmTotal : <bdi>PKR {formatPkr(total)}</bdi>}</p>
                          </div>
                          <span className={`pill ${demo ? "pill-neutral" : ceiling === "within" ? "pill-stock" : ceiling === "above" ? "pill-out" : "pill-neutral"}`}>
                            {demo ? t.demoPrice : t[ceiling]}
                          </span>
                        </div>
                        {pharmacy.whatsapp && !demo ? (
                          <a className="button button-primary mt-4 w-full" href={pickupUrl(offer, coordinates)} target="_blank" rel="noreferrer"
                            onClick={() => { void trackPickup(pharmacy.id, pharmacy.name).catch(() => {}); }}>
                            <MessageCircle size={20} aria-hidden="true" />{t.send}
                          </a>
                        ) : <p className="mt-3 text-sm font-semibold text-slate-600">{t.noWhatsApp}</p>}
                        {pending && <button className="button button-outlined mt-2 w-full" type="button" onClick={() => review(pending)}>
                          {language === "ur" ? "اسٹاک کی درستگی پر رائے دیں" : "Rate Stock Accuracy"}
                        </button>}
                      </li>
                    );
                  })}
                </ol>
              </section>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
