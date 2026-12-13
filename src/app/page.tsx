"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity, Check, ChevronDown, Clock3, Droplet, LayoutGrid, LocateFixed,
  MapPin, MessageCircle, MessageSquare, Navigation, Pill, Plus, Search, ShieldCheck, Star, Store, Utensils,
} from "lucide-react";
import {
  categoryFor, demoListings, directionsUrl, distanceKm, isOpenAt, pharmacyHref, readInventory, shareListingUrl, supabase,
  type ChecklistLine, type Category, type Coordinates, type Listing, type Medicine,
} from "./inventory";
import { PrescriptionChecklist } from "./prescription-checklist";
import { ListingAvailability, ListingPrice } from "./listing-details";
import { areaLabel, cities, copy } from "./patient-copy";
import { ClinicalFooter, ClinicalHeader, jsonRequest, useClinicalLanguage } from "./clinical";
import { cityKey, expansionCities, expansionCityLabel, requestCityName } from "./city-requests";
import { MedicinePhoto } from "./medicine-photo";
import { PatientFeedback, usePendingPickups, type FeedbackTarget } from "./patient-feedback";
import { reviewLabel } from "./review-copy";
import { pakistanMinutes, StockTrust, useStockClock } from "./trust";
import { launchStatus, serviceName } from "./service-details";

const categories = [
  { id: "all", icon: LayoutGrid }, { id: "fever", icon: Activity }, { id: "antibiotic", icon: Pill },
  { id: "stomach", icon: Utensils }, { id: "diabetes", icon: Droplet },
] as const;
const cityOptions = Object.keys(expansionCities);
const popularSearches = [
  ["Panadol", "پیناڈول"], ["Augmentin", "اگمنٹن"], ["Risek", "رائزک"], ["Insulin", "انسولین"], ["Brufen", "بروفن"],
] as const;
const urduTerms: Record<string, string> = {
  panadol: "پیناڈول پیناڈال", paracetamol: "پیراسیٹامول پیراسیٹامال", augmentin: "اگمنٹن آگمینٹن",
  brufen: "بروفن", risek: "رائزک", glucophage: "گلوکوفیج", insulin: "انسولین",
};

function searchableText({ medicine, pharmacy }: Listing) {
  const text = `${medicine.brand} ${medicine.nameUr ?? ""} ${medicine.formula} ${medicine.pack} ${pharmacy.name} ${pharmacy.neighborhood}`.toLowerCase();
  const aliases = Object.entries(urduTerms).filter(([word]) => text.includes(word)).map(([, alias]) => alias);
  return [text, areaLabel(pharmacy.neighborhood, "ur"), ...aliases].join(" ");
}

type InventoryState = { listings: Listing[]; source: "loading" | "live" | "offline" | "stale" | "preview" };

export default function Home() {
  const { language, dir, tr } = useClinicalLanguage();
  const [inventory, setInventory] = useState<InventoryState>(supabase
    ? { listings: [], source: "loading" }
    : { listings: demoListings, source: "preview" });
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category>("all");
  const [area, setArea] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [openOnly, setOpenOnly] = useState(false);
  const [city, setCity] = useState("");
  const [otherCity, setOtherCity] = useState("");
  const [requestedCities, setRequestedCities] = useState<string[]>([]);
  const [request, setRequest] = useState<{ city: string; state: "requesting" | "requestError" } | null>(null);
  const [paging, setPaging] = useState<{ filter: string; limit: number }>({ filter: "", limit: 24 });
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const [gpsStatus, setGpsStatus] = useState<"locating" | "gpsUnsupported" | "gpsDenied" | "gpsError" | null>(null);
  const [checklist, setChecklist] = useState<ChecklistLine[]>([]);
  const [feedback, setFeedback] = useState<FeedbackTarget | null>(null);
  const pickups = usePendingPickups();
  const [requestingMedicine, setRequestingMedicine] = useState<string | null>(null);
  const [medicineRequestError, setMedicineRequestError] = useState<string | null>(null);
  const [requestedMedicines, setRequestedMedicines] = useState<string[]>([]);
  const lastSearch = useRef("");
  const now = useStockClock();
  const nowMinutes = pakistanMinutes(now);
  const { listings, source } = inventory;
  const demo = source === "preview";
  const t = copy[language];
  const requestedCity = requestCityName(city === "other" ? otherCity : city);
  const requestedCityKey = requestedCity ? cityKey(requestedCity) : "";

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let active = true;
    let requestId = 0;
    async function refresh() {
      if (!client) return;
      const id = ++requestId;
      try {
        const listings = await readInventory(client);
        if (active && id === requestId) setInventory({ listings, source: "live" });
      } catch {
        if (active && id === requestId) setInventory((current) => ({
          listings: current.listings,
          source: current.source === "live" || current.source === "stale" ? "stale" : "offline",
        }));
      }
    }

    void refresh();
    const channel = client.channel("patient-inventory-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "pharmacy_inventory" }, refresh)
      .subscribe((status) => { if (status === "SUBSCRIBED") void refresh(); });
    const interval = window.setInterval(refresh, 60_000);
    window.addEventListener("dawairadar-inventory-changed", refresh);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("dawairadar-inventory-changed", refresh);
      void client.removeChannel(channel);
    };
  }, []);

  const areas = useMemo(() => [...new Set(listings.map(({ pharmacy }) => pharmacy.neighborhood))].sort(), [listings]);
  const distances = useMemo(() => {
    const result = new Map<string, number>();
    if (coordinates) {
      for (const { pharmacy } of listings) {
        if (pharmacy.coordinates && !result.has(pharmacy.id)) result.set(pharmacy.id, distanceKm(coordinates, pharmacy.coordinates));
      }
    }
    return result;
  }, [coordinates, listings]);
  const activeArea = area.trim().replace(/\s+/g, " ");
  const trimmedQuery = query.trim().replace(/\s+/g, " ");
  const demandKey = `${trimmedQuery.toLowerCase()}/${activeArea}`;
  useEffect(() => {
    if (trimmedQuery.length < 2) {
      lastSearch.current = "";
      return;
    }
    const key = trimmedQuery.toLowerCase();
    const timer = window.setTimeout(() => {
      if (lastSearch.current === key) return;
      lastSearch.current = key;
      void jsonRequest("/api/patient", "POST", { action: "search" }).catch(() => {});
    }, 650);
    return () => window.clearTimeout(timer);
  }, [trimmedQuery]);

  const visible = useMemo(() => {
    const needle = trimmedQuery.toLowerCase();
    const areaNeedle = area.trim().replace(/\s+/g, " ").toLowerCase();
    const matches = listings.filter((item) =>
      (!needle || searchableText(item).includes(needle))
      && (category === "all" || categoryFor(item.medicine) === category)
      && (!areaNeedle || `${item.pharmacy.neighborhood} ${areaLabel(item.pharmacy.neighborhood, "ur")} ${item.pharmacy.address ?? ""}`.toLowerCase().includes(areaNeedle))
      && (!inStockOnly || item.inStock === true)
      && (!openOnly || isOpenAt(item.pharmacy, nowMinutes) === true));
    matches.sort((a, b) => Number(b.inStock) - Number(a.inStock)
      || (distances.get(a.pharmacy.id) ?? Infinity) - (distances.get(b.pharmacy.id) ?? Infinity));
    return matches;
  }, [area, category, distances, inStockOnly, listings, nowMinutes, openOnly, trimmedQuery]);
  const filterKey = JSON.stringify([trimmedQuery, category, activeArea, inStockOnly, openOnly]);
  const limit = paging.filter === filterKey ? paging.limit : 24;
  const quantities = useMemo(() => new Map(checklist.map(({ medicine, quantity }) => [medicine.id, quantity])), [checklist]);
  const trustPillars = [
    [ShieldCheck, tr("DRAP Price Verified", "سرکاری قیمت کی تصدیق")],
    [MessageCircle, tr("Direct Pharmacy WhatsApp", "اسٹور سے براہ راست واٹس ایپ")],
    [Activity, tr("Real-Time Peshawar Stock", "پشاور میں اسٹاک کی تازہ معلومات")],
  ] as const;

  function changeQuantity(medicine: Medicine, change: number) {
    setChecklist((current) => {
      const line = current.find((item) => item.medicine.id === medicine.id);
      if (!line) return change > 0 ? [...current, { medicine, quantity: change }] : current;
      const quantity = line.quantity + change;
      return quantity < 1
        ? current.filter((item) => item !== line)
        : current.map((item) => item === line ? { medicine, quantity } : item);
    });
  }

  function toggleLocation() {
    if (coordinates) {
      setCoordinates(null);
      setGpsStatus(null);
      return;
    }
    if (!navigator.geolocation) {
      setGpsStatus("gpsUnsupported");
      return;
    }
    setGpsStatus("locating");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setCoordinates({ lat: coords.latitude, lng: coords.longitude });
        setGpsStatus(null);
      },
      ({ code }) => setGpsStatus(code === 1 ? "gpsDenied" : "gpsError"),
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 0 },
    );
  }

  async function requestCity() {
    if (!requestedCity || request?.state === "requesting" || requestedCities.includes(requestedCityKey)) return;
    setRequest({ city: requestedCityKey, state: "requesting" });
    try {
      await jsonRequest("/api/patient", "POST", { action: "city_request", city: requestedCity });
      setRequestedCities((current) => [...current, requestedCityKey]);
      setRequest(null);
    } catch {
      setRequest({ city: requestedCityKey, state: "requestError" });
    }
  }

  async function requestMedicine() {
    if (trimmedQuery.length < 2 || requestingMedicine || requestedMedicines.includes(demandKey)) return;
    setRequestingMedicine(demandKey);
    setMedicineRequestError(null);
    try {
      await jsonRequest("/api/patient", "POST", { action: "unmet_demand", query: trimmedQuery, neighborhood: activeArea || "Peshawar" });
      setRequestedMedicines((previous) => [...previous, demandKey]);
    } catch { setMedicineRequestError(demandKey); }
    finally { setRequestingMedicine(null); }
  }

  return (
    <main className="patient-page" lang={language} dir={dir}>
      <ClinicalHeader partnerLink />

      <div className="patient-width pb-9">
        <section className="patient-hero">
          <div className="min-w-0">
            <span className={`pill ${source === "live" ? "pill-stock" : "pill-neutral"}`} role="status"><span className="h-2 w-2 rounded-full bg-current" />{t[source]}</span>
            <h1 className="mt-3 text-[2rem] leading-[1.12] font-bold tracking-tight sm:mt-4 sm:text-5xl lg:text-6xl">
              {serviceName[language]}
            </h1>
            <p className="mt-3 text-lg font-bold text-emerald-800">{launchStatus[language]}</p>
            <p className="mt-3 max-w-132 leading-relaxed text-slate-600 sm:mt-4 sm:text-lg">{t.intro}</p>
          </div>
          <div className="location-panel">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="city-selector" className="flex items-center gap-2 font-bold"><MapPin size={20} className="text-emerald-700" aria-hidden="true" />{tr("Request Your City", "اپنے شہر کی درخواست دیں")}</label>
              <span className="pill pill-stock">{tr("Peshawar live", `${cities.Peshawar} میں فعال`)}</span>
            </div>
            <div className="select-wrap mt-2.5">
              <select id="city-selector" value={city} onChange={(event) => setCity(event.target.value)}>
                <option value="">{tr("Choose your city", "اپنا شہر منتخب کریں")}</option>
                {cityOptions.map((name) => <option key={name} value={name}>{expansionCityLabel(name, language)}</option>)}
                <option value="other">{tr("Other city", "کوئی اور شہر")}</option>
              </select>
              <ChevronDown size={18} aria-hidden="true" />
            </div>
            {city && (
              <div className="mt-2">
                {city === "other" && <label className="clinical-label mb-2">{tr("City name", "شہر کا نام")}
                  <input className="clinical-input" maxLength={80} dir="auto" value={otherCity} onChange={(event) => setOtherCity(event.target.value)} />
                </label>}
                {requestedCities.includes(requestedCityKey) ? <p role="status" className="text-sm font-semibold text-emerald-800">{t.requested}</p> : (
                  <button type="button" className="button button-outlined w-full" disabled={!requestedCity || request?.state === "requesting"} onClick={() => void requestCity()}>
                    {request?.state === "requesting" ? t.requesting : tr("Submit City Vote", "شہر کے لیے ووٹ دیں")}
                  </button>
                )}
                {request?.city === requestedCityKey && request.state === "requestError" && <p role="status" className="mt-2 text-sm text-rose-800">{t.requestError}</p>}
              </div>
            )}
          </div>
        </section>

        <ul className="trust-bar grid gap-px overflow-hidden rounded-2xl border border-emerald-100 bg-emerald-100 sm:grid-cols-3" aria-label={tr("DawaiRadar service features", "دوائی ریڈار کی سہولیات")}>
          {trustPillars.map(([Icon, label]) => <li key={label} className="flex min-h-12 items-center gap-2 bg-emerald-50 px-4 py-2 font-semibold text-emerald-950 sm:justify-center">
            <Icon className="shrink-0 text-emerald-700" size={20} aria-hidden="true" />{label}
          </li>)}
        </ul>

        <section className="patient-card mt-5 p-4 sm:p-6" aria-labelledby="search-label">
          <label id="search-label" htmlFor="medicine-search" className="block font-bold">{t.search}</label>
          <div className="search-field mt-2">
            <Search size={22} aria-hidden="true" />
            <input id="medicine-search" type="search" dir="auto" value={query} maxLength={200} onChange={(event) => setQuery(event.target.value)} placeholder={t.placeholder} />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label={tr("Popular searches", "عام تلاشیں")}>
            <span className="text-sm font-semibold text-slate-600">{tr("Popular searches", "عام تلاشیں")}</span>
            {popularSearches.map(([english, urdu]) => <button key={english} type="button" className="button button-outlined popular-search text-sm"
              aria-pressed={trimmedQuery.toLowerCase() === english.toLowerCase() || trimmedQuery === urdu}
              onClick={() => { setQuery(tr(english, urdu)); setCategory("all"); }}>{tr(english, urdu)}</button>)}
          </div>
          <div className="mt-5 grid items-end gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
            <label className="clinical-label">{tr("Area / Neighborhood", "علاقہ یا محلہ")}
              <input type="search" list="known-neighborhoods" className="clinical-input" maxLength={100} dir="auto" value={area}
                placeholder={tr("Type area, e.g. Hayatabad, Dabgari, Saddar…", "علاقہ لکھیں، مثلاً حیات آباد، ڈبگری، صدر…")}
                onChange={(event) => setArea(event.target.value)} />
              <datalist id="known-neighborhoods">{areas.map((name) => <option key={name} value={areaLabel(name, language)} />)}</datalist>
            </label>
            <button type="button" className="button button-primary" onClick={toggleLocation} disabled={gpsStatus === "locating"} aria-pressed={!!coordinates}>
              <LocateFixed size={20} aria-hidden="true" />{t[gpsStatus === "locating" ? gpsStatus : coordinates ? "gpsOff" : "gps"]}
            </button>
          </div>
          {(gpsStatus && gpsStatus !== "locating" || coordinates) && <p role="status" className="mt-2 text-sm text-slate-700">{gpsStatus ? t[gpsStatus] : tr("In-stock results first, nearest within each group.", "دستیاب ادویات پہلے، ہر گروپ میں قریبی اسٹور پہلے۔")}</p>}
          <h2 className="mt-5 mb-2.5 font-bold">{t.category}</h2>
          <div className="category-grid">
            {categories.map(({ id, icon: Icon }) => (
              <button type="button" key={id} aria-pressed={category === id} className="category-tile" onClick={() => setCategory(id)}>
                <span className={`category-icon category-${id}`}><Icon size={21} aria-hidden="true" /></span>
                <span>{t[id]}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="mt-8 sm:mt-10" aria-labelledby="results-heading">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 id="results-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">{t.results}</h2>
            <span className="text-sm font-semibold text-slate-600" aria-live="polite">{t.matches(visible.length)}</span>
          </div>
          <div className="mt-4 mb-4 flex flex-wrap items-center gap-2">
            <button type="button" className="button button-outlined stock-toggle" aria-pressed={inStockOnly} onClick={() => setInStockOnly((current) => !current)}>{inStockOnly && <Check size={18} aria-hidden="true" />}{t.inStockOnly}</button>
            <button type="button" className="button button-outlined" aria-pressed={openOnly} onClick={() => setOpenOnly(!openOnly)}><Clock3 size={18} aria-hidden="true" />{t.openOnly}</button>
          </div>
          <p className="mb-4 text-sm text-slate-600"><span className="font-semibold text-slate-800">{t.checklist}</span> · {t.checklistHelp}</p>
          {demo && <p className="mb-4 text-sm text-slate-600">{t.demoNotice}</p>}
          {visible.length === 0 ? (
            <div className="patient-card px-6 py-10 text-center">
              <Search className="mx-auto mb-3 text-slate-500" size={25} aria-hidden="true" />
              <p className="text-lg font-bold">{source === "loading" || source === "offline" ? t[source] : listings.length === 0 ? t.emptyInventory : t.noMatches}</p>
              {listings.length > 0 && <p className="mt-1 text-slate-600">{t.tryAgain}</p>}
              {trimmedQuery.length >= 2 && (source === "live" || source === "stale") && <>
                {requestedMedicines.includes(demandKey) ? <p role="status" className="mt-3 font-semibold text-emerald-800">{tr("Medicine request received.", "دوا کی درخواست موصول ہو گئی۔")}</p>
                  : <button type="button" className="button button-primary mt-3" disabled={requestingMedicine !== null} onClick={() => void requestMedicine()}>
                    {requestingMedicine === demandKey ? tr("Sending request…", "درخواست بھیجی جا رہی ہے…") : tr("Request This Medicine", "اس دوا کی درخواست کریں")}
                  </button>}
                {medicineRequestError === demandKey && <p role="status" className="mt-2 text-rose-800">{tr("Could not request the medicine. Try again.", "درخواست نہیں بھیجی جا سکی۔ دوبارہ کوشش کریں۔")}</p>}
              </>}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {visible.slice(0, limit).map((item) => {
                const { medicine, pharmacy } = item;
                const open = isOpenAt(pharmacy, nowMinutes);
                const distance = distances.get(pharmacy.id);
                const quantity = quantities.get(medicine.id);
                return (
                  <article key={item.id} className="patient-card flex min-w-0 flex-col p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex min-w-0 items-start gap-3">
                        <MedicinePhoto src={medicine.imageUrl} alt={tr(`${medicine.brand} reference pack`, `${medicine.brand} کے پیک کی تصویر`)} category={categoryFor(medicine)}
                          pack={medicine.pack} description={`${medicine.brand} ${medicine.formula}`} />
                        <div className="min-w-0">
                          <h3 className="text-xl leading-tight font-bold"><bdi>{language === "ur" && medicine.nameUr ? medicine.nameUr : medicine.brand}</bdi></h3>
                          <p className="mt-1 text-slate-600"><bdi>{medicine.formula} · {medicine.pack}</bdi></p>
                          <p className="mt-1 text-sm text-slate-600">{tr("Verify the mg strength on the physical pack.", "دوا کے اصل پیک پر ملی گرام کی طاقت ضرور چیک کریں۔")}</p>
                        </div>
                      </div>
                      <ListingAvailability item={item} language={language} />
                    </div>
                    {!demo && <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      {!item.unreported && <StockTrust synced={pharmacy.lastSyncedAt ?? null} now={now} language={language} />}
                      {pharmacy.rating !== undefined && <span className="pill pill-neutral" aria-label={tr(`Stock accuracy ${pharmacy.rating} out of 5 from ${pharmacy.reviewCount} reviews`, `اسٹاک کی درستگی ۵ میں سے ${pharmacy.rating}`)}>
                        <Star size={15} className="fill-amber-400 text-amber-800" aria-hidden="true" /><bdi>{Number(pharmacy.rating).toFixed(1)}</bdi>
                      </span>}
                      {pharmacy.recentTags?.map((tag) => <span key={tag} className={`pill ${tag === "out_on_arrival" ? "pill-out" : "pill-stock"}`}>{reviewLabel(tag, language)}</span>)}
                    </div>}
                    <div className="mt-4 flex items-start gap-2.5">
                      <Store size={20} className="mt-0.5 shrink-0 text-slate-500" aria-hidden="true" />
                      <Link className="flex min-h-12 flex-col justify-center" aria-label={pharmacy.name} href={pharmacyHref(pharmacy)} prefetch={false}>
                        <bdi className="font-semibold text-emerald-800 underline underline-offset-4 hover:text-emerald-950">{pharmacy.name}</bdi>
                        <bdi className="text-sm text-slate-600">{areaLabel(pharmacy.neighborhood, language)}</bdi>
                      </Link>
                      {distance !== undefined && <span className="pill pill-neutral ms-auto shrink-0"><MapPin size={14} aria-hidden="true" />{distance.toFixed(1)} {t.away}</span>}
                    </div>
                    <div className="mt-3 mb-4 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                      <Clock3 size={16} aria-hidden="true" />
                      <span className={open ? "font-semibold text-emerald-800" : ""}>{open === null ? t.hoursUnknown : open ? t.openOnly : t.closed}</span>
                      {pharmacy.opens && pharmacy.closes && <span>· <bdi>{pharmacy.opens}–{pharmacy.closes}</bdi> {t.pkt}</span>}
                    </div>
                    <div className="mt-auto border-t border-slate-200 pt-3">
                      <ListingPrice item={item} language={language} demo={demo} />
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button type="button" className="button button-add grow" onClick={() => changeQuantity(medicine, 1)}>
                          <Plus size={19} aria-hidden="true" />{t.add}{quantity ? <span className="quantity-chip" aria-label={`${quantity} ${t.added}`}><bdi>{quantity}x</bdi></span> : null}
                        </button>
                        {pharmacy.coordinates && <a className="button button-outlined grow" href={directionsUrl(pharmacy.coordinates)} target="_blank" rel="noreferrer"><Navigation size={17} aria-hidden="true" />{t.directions}</a>}
                        <a className="button button-outlined grow" href={shareListingUrl(item, language, demo)} target="_blank" rel="noreferrer">
                          <MessageCircle size={17} aria-hidden="true" />{tr("Share on WhatsApp", "واٹس ایپ پر شیئر کریں")}
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          {visible.length > limit && <button type="button" className="button button-outlined mt-4" onClick={() => setPaging({ filter: filterKey, limit: limit + 24 })}>
            {tr("Show more medicines", "مزید ادویات دکھائیں")}
          </button>}
        </section>
      </div>
      <ClinicalFooter>
        <button type="button" className="button button-outlined" onClick={() => setFeedback("app")}><MessageSquare size={17} aria-hidden="true" />{tr("Leave App Feedback", "ایپ کے بارے میں رائے دیں")}</button>
        {pickups.filter(({ pharmacyId }, index) => pickups.findIndex((pickup) => pickup.pharmacyId === pharmacyId) === index).map((pickup) =>
          <button key={pickup.receipt} type="button" className="button button-outlined" onClick={() => setFeedback(pickup)}>{tr("Rate Stock Accuracy", "اسٹاک کی درستگی پر رائے دیں")} · <bdi>{pickup.pharmacyName}</bdi></button>)}
      </ClinicalFooter>
      <PrescriptionChecklist checklist={checklist} listings={listings} distances={distances} coordinates={coordinates} changeQuantity={changeQuantity} language={language} demo={demo}
        pickups={pickups} review={(pickup) => setFeedback(pickup)} />
      {feedback && <PatientFeedback target={feedback} close={() => setFeedback(null)} />}
    </main>
  );
}
