"use client";

import { useMemo, useRef } from "react";
import { ChevronUp, ClipboardList, X } from "lucide-react";
import type { Listing, Medicine } from "./inventory";
import { rankPharmacyMatches } from "./medicine-search";
import { copy, type Language } from "./patient-copy";
import { trackPickup, type PendingPickup } from "./patient-feedback";
import { PharmacyMatches } from "./pharmacy-matches";

export function MyMedicineList({ medicines, listings, distances, remove, language, demo, pickups, review }: {
  medicines: Medicine[];
  listings: Listing[];
  distances: Map<string, number>;
  remove: (medicine: Medicine) => void;
  language: Language;
  demo: boolean;
  pickups: PendingPickup[];
  review: (pickup: PendingPickup) => void;
}) {
  const t = copy[language];
  const dialog = useRef<HTMLDialogElement>(null);
  const matches = useMemo(() => rankPharmacyMatches(listings, medicines.map((medicine) => ({
    key: medicine.id, label: medicine.brand, score: (candidate) => Number(candidate.id === medicine.id),
  })), distances), [distances, listings, medicines]);
  const count = medicines.length;

  return <>
    {count > 0 && <aside className="medicine-list-bar" aria-label={t.medicineList}>
      <div className="patient-width flex items-center justify-between gap-3 py-2.5 sm:py-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
          <ClipboardList size={21} className="hidden shrink-0 text-emerald-700 sm:block" aria-hidden="true" />
          <p className="font-bold">{t.medicineList} <span className="text-sm font-normal text-slate-600" aria-live="polite">· {t.selected(count)}</span></p>
        </div>
        <button type="button" aria-haspopup="dialog" aria-controls="my-medicine-list" className="button button-primary max-w-[52%] shrink-0"
          onClick={() => dialog.current?.showModal()}>{t.findBest}<ChevronUp size={17} aria-hidden="true" /></button>
      </div>
    </aside>}
    <dialog id="my-medicine-list" ref={dialog} className="medicine-list-drawer" aria-labelledby="medicine-list-title">
      <div className="medicine-list-heading">
        <h2 id="medicine-list-title" className="text-xl font-bold">{t.medicineList}</h2>
        <button type="button" className="button button-outlined icon-button" aria-label={t.close} onClick={() => dialog.current?.close()} autoFocus>
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <div className="space-y-4 px-4 py-5 sm:px-7">
        <p className="text-slate-600">{count > 0 ? t.rankingHelp : t.listHelp}</p>
        {count > 0 && <>
          <ul className="flex flex-wrap gap-2">
            {medicines.map((medicine) => <li key={medicine.id}>
              <button type="button" className="button button-outlined popular-search text-sm" aria-label={`${t.remove} ${medicine.brand}`} onClick={() => remove(medicine)}>
                <bdi>{language === "ur" && medicine.nameUr ? medicine.nameUr : medicine.brand}</bdi><X size={16} aria-hidden="true" />
              </button>
            </li>)}
          </ul>
          <PharmacyMatches matches={matches} distances={distances} language={language} demo={demo} pickups={pickups} review={review}
            onWhatsApp={(pharmacy) => { void trackPickup(pharmacy.id, pharmacy.name).catch(() => {}); }} />
        </>}
      </div>
    </dialog>
  </>;
}
