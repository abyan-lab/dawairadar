"use client";

import { Clock3, MapPin, MessageCircle, Navigation, Search, ShieldCheck, Star, Store } from "lucide-react";
import { useState } from "react";
import { useClinicalLanguage } from "../../clinical";
import { categoryFor, isOpenAt, pharmacyDirectionsUrl, type Storefront } from "../../inventory";
import { ListingAvailability, ListingPrice } from "../../listing-details";
import { MedicinePhoto } from "../../medicine-photo";
import { areaLabel, cities, copy, type City } from "../../patient-copy";
import { pakistanMinutes, StockTrust, useStockClock } from "../../trust";

export function StorefrontNotice({ status }: { status: "loading" | "missing" | "unavailable" }) {
  const { tr } = useClinicalLanguage();
  const messages = {
    loading: tr("Loading pharmacy…", "میڈیکل اسٹور لوڈ ہو رہا ہے…"),
    missing: tr("Pharmacy not found", "میڈیکل اسٹور نہیں ملا"),
    unavailable: tr("Pharmacy details are temporarily unavailable", "فی الحال میڈیکل اسٹور کی معلومات دستیاب نہیں"),
  };
  return <section className="patient-card p-6" role="status">
    <h1 className="text-2xl font-bold">{messages[status]}</h1>
    {status === "missing" && <p className="mt-2 text-slate-600">{tr("Return to Home to find a pharmacy.", "میڈیکل اسٹور تلاش کرنے کے لیے ہوم پر واپس جائیں۔")}</p>}
  </section>;
}

export function StorefrontView({ storefront }: { storefront: Storefront }) {
  const { language, tr } = useClinicalLanguage();
  const [query, setQuery] = useState("");
  const [paging, setPaging] = useState({ query: "", count: 24 });
  const t = copy[language];
  const { pharmacy, listings, demo } = storefront;
  const now = useStockClock();
  const open = isOpenAt(pharmacy, pakistanMinutes(now));
  const city = pharmacy.city ?? "Peshawar";
  const localCity = language === "ur" ? cities[city as City] ?? city : city;
  const directions = pharmacyDirectionsUrl(pharmacy);
  const contactText = tr(
    `Assalam-o-Alaikum, I found ${pharmacy.name} on DawaiRadar. Could you confirm my medicine's availability and pickup hours?`,
    `السلام علیکم، مجھے دوائی ریڈار پر ${pharmacy.name} ملا۔ کیا آپ دوا کی دستیابی اور اسے لینے کا وقت بتا سکتے ہیں؟`,
  );
  const needle = query.toLowerCase().trim().replace(/\s+/g, " ");
  const visible = listings.filter(({ medicine }) =>
    !needle || `${medicine.brand} ${medicine.nameUr ?? ""} ${medicine.formula} ${medicine.pack}`.toLowerCase().includes(needle));
  const limit = paging.query === needle ? paging.count : 24;

  return <>
    <section className="patient-card p-5 sm:p-7" aria-labelledby="pharmacy-heading">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <span className="checklist-icon"><Store size={22} aria-hidden="true" /></span>
          <div className="min-w-0">
            <h1 id="pharmacy-heading" className="text-3xl font-bold tracking-tight sm:text-4xl"><bdi>{pharmacy.name}</bdi></h1>
            <p className="mt-1 font-semibold text-slate-600"><bdi>{areaLabel(pharmacy.neighborhood, language)}</bdi> · <bdi>{localCity}</bdi></p>
          </div>
        </div>
        {pharmacy.verified && <span className="pill pill-stock"><ShieldCheck size={16} aria-hidden="true" />{tr("Verified License", "تصدیق شدہ لائسنس")}</span>}
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="flex items-start gap-2.5">
          <MapPin className="mt-0.5 shrink-0 text-emerald-700" size={20} aria-hidden="true" />
          <div><h2 className="font-bold">{tr("Street address", "مکمل پتہ")}</h2>
            <address className="mt-1 text-slate-600 not-italic"><bdi>{pharmacy.address || tr("Address not provided", "پتہ درج نہیں ہے")}</bdi></address>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <Clock3 className="mt-0.5 shrink-0 text-emerald-700" size={20} aria-hidden="true" />
          <div><h2 className="font-bold">{tr("Opening hours", "اسٹور کے اوقات")}</h2>
            {pharmacy.opens && pharmacy.closes
              ? <p className="mt-1 text-slate-600"><bdi>{pharmacy.opens}–{pharmacy.closes}</bdi> {t.pkt}</p>
              : <p className="mt-1 text-slate-600">{t.hoursUnknown}</p>}
            {open !== null && <span className={`pill mt-2 ${open ? "pill-stock" : "pill-neutral"}`}>{open ? tr("Open Now", "ابھی کھلا ہے") : t.closed}</span>}
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span className="pill pill-neutral">
          <Star className={pharmacy.rating != null ? "fill-amber-400 text-amber-800" : "text-slate-500"} size={16} aria-hidden="true" />
          {tr("Stock accuracy", "اسٹاک کی درستگی")} · {pharmacy.rating != null
            ? <bdi>{Number(pharmacy.rating).toFixed(1)}/5 ({pharmacy.reviewCount})</bdi>
            : tr("No reviews yet", "ابھی کوئی رائے نہیں")}
        </span>
        {!demo && <StockTrust synced={pharmacy.lastSyncedAt ?? null} now={now} language={language} />}
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        {directions && <a className="button button-outlined" href={directions} target="_blank" rel="noreferrer">
          <Navigation size={18} aria-hidden="true" />{tr("Google Maps Directions", "گوگل میپس پر راستہ")}
        </a>}
        {pharmacy.whatsapp && !demo
          ? <a className="button button-primary" href={`https://wa.me/${pharmacy.whatsapp}?text=${encodeURIComponent(contactText)}`} target="_blank" rel="noreferrer">
            <MessageCircle size={19} aria-hidden="true" />{tr("Contact on WhatsApp", "واٹس ایپ پر رابطہ کریں")}
          </a>
          : <p className="text-sm text-slate-600">{tr("WhatsApp contact is unavailable.", "واٹس ایپ رابطہ دستیاب نہیں۔")}</p>}
      </div>
    </section>

    <section className="mt-7" aria-labelledby="pharmacy-medicines">
      <h2 id="pharmacy-medicines" className="text-2xl font-bold">{tr("Medicines listed at this pharmacy", "اس اسٹور کی درج شدہ ادویات")}</h2>
      <div className="mt-3 max-w-xl">
        <label htmlFor="storefront-search" className="block font-semibold">{tr("Search this pharmacy’s medicines", "اس اسٹور کی ادویات تلاش کریں")}</label>
        <div className="search-field mt-1">
          <Search size={22} aria-hidden="true" />
          <input id="storefront-search" type="search" dir="auto" maxLength={200} placeholder={tr("Enter a brand or medicine name", "برانڈ یا دوا کا نام لکھیں")}
            value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
      </div>
      <p className="mt-3 text-sm text-slate-600" aria-live="polite">{t.matches(visible.length)}</p>
      {visible.length ? <ul className="mt-3 grid gap-3 md:grid-cols-2">
        {visible.slice(0, limit).map((item) => {
          const { medicine } = item;
          return <li key={item.id} className="patient-card flex min-w-0 flex-col p-4">
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-3">
                <MedicinePhoto src={medicine.imageUrl} alt={tr(`${medicine.brand} reference pack`, `${medicine.brand} کے پیک کی تصویر`)}
                  category={categoryFor(medicine)} pack={medicine.pack} description={`${medicine.brand} ${medicine.formula}`} />
                <div className="min-w-0">
                  <h3 className="text-lg font-bold"><bdi>{language === "ur" && medicine.nameUr ? medicine.nameUr : medicine.brand}</bdi></h3>
                  <p className="text-sm text-slate-600"><bdi>{medicine.formula} · {medicine.pack}</bdi></p>
                </div>
              </div>
              <ListingAvailability item={item} language={language} />
            </div>
            <div className="mt-auto border-t border-slate-200 pt-3"><ListingPrice item={item} language={language} demo={demo} /></div>
          </li>;
        })}
      </ul> : <p className="patient-card mt-3 p-5 text-slate-600">{listings.length ? t.noMatches
        : tr("This pharmacy has not published any medicine listings yet.", "اس اسٹور نے ابھی کوئی دوا درج نہیں کی۔")}</p>}
      {visible.length > limit && <button type="button" className="button button-outlined mt-4" onClick={() => setPaging({ query: needle, count: limit + 24 })}>
        {tr("Show more medicines", "مزید ادویات دکھائیں")}
      </button>}
    </section>
  </>;
}
