"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Activity, Check, Clock3, Droplet, LayoutGrid, LocateFixed, MapPin, MessageCircle, MessageSquare,
  Phone, Pill, Plus, Search, ShieldCheck, Star, Store, Utensils, X,
} from "lucide-react";
import {
  categoryFor, demoListings, distanceKm, isOpenAt, medicineDescription, pharmacyHref, readInventory, shareListingUrl, supabase,
  type Category, type Coordinates, type Listing, type Medicine,
} from "./inventory";
import { MyMedicineList } from "./my-medicine-list";
import { ListingAvailability, ListingPrice } from "./listing-details";
import { areaLabel, copy } from "./patient-copy";
import { ClinicalFooter, ClinicalHeader, jsonRequest, useClinicalLanguage } from "./clinical";
import { MedicinePhoto } from "./medicine-photo";
import { medicineScore, rankPharmacyMatches, sameFormulaAlternatives, searchKey, searchTerms } from "./medicine-search";
import { nearbyAreas } from "./nearby-areas";
import { PharmacyActions } from "./pharmacy-actions";
import { PharmacyMatches } from "./pharmacy-matches";
import { LocationPicker } from "./location-picker";
import { locationFilter, matchLocation } from "./peshawar-location";
import { RadarAssistant } from "./radar-assistant";
import { PatientFeedback, usePendingPickups, type FeedbackTarget } from "./patient-feedback";
import { reviewLabel } from "./review-copy";
import { pakistanMinutes, StockTrust, useStockClock } from "./trust";
import { launchStatus, serviceName } from "./service-details";

const categories = [
  { id: "all", icon: LayoutGrid }, { id: "fever", icon: Activity }, { id: "antibiotic", icon: Pill },
  { id: "stomach", icon: Utensils }, { id: "diabetes", icon: Droplet },
] as const;
const popularSearches = [
  ["Panadol", "پیناڈول"], ["Augmentin", "اگمنٹن"], ["Risek", "رائزک"], ["Insulin", "انسولین"], ["Brufen", "بروفن"],
] as const;
type InventoryState = { listings: Listing[]; source: "loading" | "live" | "offline" | "stale" | "preview" };

function SearchUrl({ apply }: { apply: (query: string) => void }) {
  const query = useSearchParams().get("q");
  useEffect(() => { if (query !== null) apply(query.slice(0, 200)); }, [apply, query]);
  return null;
}

export function RadarHome() {
  const { language, dir, tr } = useClinicalLanguage();
  const [inventory, setInventory] = useState<InventoryState>(supabase
    ? { listings: [], source: "loading" }
    : { listings: demoListings, source: "preview" });
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category>("all");
  const [area, setArea] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [openOnly, setOpenOnly] = useState(false);
  const [showClosedFor, setShowClosedFor] = useState("");
  const [paging, setPaging] = useState<{ filter: string; limit: number }>({ filter: "", limit: 24 });
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const [gpsStatus, setGpsStatus] = useState<"locating" | "gpsUnsupported" | "gpsDenied" | "gpsError" | null>(null);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [toast, setToast] = useState<{ medicine: Medicine } | null>(null);
  const [feedback, setFeedback] = useState<FeedbackTarget | null>(null);
  const pickups = usePendingPickups();
  const [requestingMedicine, setRequestingMedicine] = useState<string | null>(null);
  const [medicineRequestError, setMedicineRequestError] = useState<string | null>(null);
  const [requestedMedicines, setRequestedMedicines] = useState<string[]>([]);
  const lastSearch = useRef("");
  const search = useRef<HTMLTextAreaElement>(null);
  const now = useStockClock();
  const nowMinutes = pakistanMinutes(now);
  const { listings, source } = inventory;
  const demo = source === "preview";
  const t = copy[language];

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

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const pharmacies = useMemo(() => Array.from(new Map(listings.map(({ pharmacy }) => [pharmacy.id, pharmacy])).values()), [listings]);
  const areas = useMemo(() => [...new Set(pharmacies.map(({ neighborhood }) => neighborhood))].sort(), [pharmacies]);
  const catalog = useMemo(() => Array.from(new Map(listings.map(({ medicine }) => [medicine.id, medicine])).values()), [listings]);
  const location = useMemo(() => locationFilter(area, areas), [area, areas]);
  const locationMatches = useMemo(() => new Map(location ? pharmacies.map((pharmacy) =>
    [pharmacy.id, matchLocation(pharmacy, location)] as const) : []), [pharmacies, location]);
  const opening = useMemo(() => new Map(pharmacies.map((pharmacy) => [pharmacy.id, isOpenAt(pharmacy, nowMinutes)])), [pharmacies, nowMinutes]);
  const closedVisible = !!location && showClosedFor === location.key;
  const distances = useMemo(() => {
    const result = new Map<string, number>();
    if (coordinates) {
      for (const pharmacy of pharmacies) {
        if (pharmacy.coordinates) result.set(pharmacy.id, distanceKm(coordinates, pharmacy.coordinates));
      }
    }
    return result;
  }, [coordinates, pharmacies]);
  const activeArea = area.trim().replace(/\s+/g, " ");
  const terms = useMemo(() => searchTerms(query), [query]);
  const trimmedQuery = terms.map(({ label }) => label).join(", ");
  const demandKey = `${searchKey(trimmedQuery)}/${searchKey(activeArea)}`;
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

  const scopedListings = useMemo(() => listings.filter((item) =>
    (category === "all" || categoryFor(item.medicine) === category) && (!location || locationMatches.get(item.pharmacy.id))
    && (location || !openOnly || opening.get(item.pharmacy.id) === true)), [category, listings, location, locationMatches, opening, openOnly]);
  const locationRanks = useMemo(() => new Map(Array.from(locationMatches, ([id, match]) =>
    [id, (opening.get(id) === true ? 0 : 2) + (match?.tier ?? 2)])), [locationMatches, opening]);
  const matchingCatalog = useMemo(() => {
    const matches = scopedListings.filter((item) =>
      !terms.length || terms.some(({ key }) => medicineScore(item.medicine, key) > 0 ||
        terms.length === 1 && searchKey(`${item.pharmacy.name} ${item.pharmacy.neighborhood} ${areaLabel(item.pharmacy.neighborhood, "ur")}`).includes(key)));
    matches.sort((a, b) => (locationRanks.get(a.pharmacy.id) ?? 0) - (locationRanks.get(b.pharmacy.id) ?? 0)
      || Number(b.inStock) - Number(a.inStock)
      || (distances.get(a.pharmacy.id) ?? Infinity) - (distances.get(b.pharmacy.id) ?? Infinity));
    return matches;
  }, [distances, locationRanks, scopedListings, terms]);
  const hiddenStoreCount = location ? new Set(matchingCatalog.filter((item) => opening.get(item.pharmacy.id) !== true
    && (!inStockOnly || item.inStock)).map(({ pharmacy }) => pharmacy.id)).size : 0;
  const visibleCatalog = useMemo(() => location && !closedVisible
    ? matchingCatalog.filter(({ pharmacy }) => opening.get(pharmacy.id) === true) : matchingCatalog,
  [closedVisible, location, matchingCatalog, opening]);
  const confirmed = visibleCatalog.filter((item) => item.inStock === true).length;
  const visible = useMemo(() => inStockOnly ? visibleCatalog.filter((item) => item.inStock === true) : visibleCatalog, [inStockOnly, visibleCatalog]);
  const matches = useMemo(() => terms.length < 2 ? [] : rankPharmacyMatches(visible, terms.map((term) => ({
    ...term, score: (medicine) => medicineScore(medicine, term.key),
  })), distances).sort((a, b) => (locationRanks.get(a.pharmacy.id) ?? 0) - (locationRanks.get(b.pharmacy.id) ?? 0)), [distances, locationRanks, terms, visible]);
  const alternatives = useMemo(() => sameFormulaAlternatives(
    scopedListings, terms.filter(({ key }) => key.length > 1), inStockOnly,
  ), [inStockOnly, scopedListings, terms]);
  const filterKey = JSON.stringify([trimmedQuery, category, activeArea, inStockOnly, openOnly, closedVisible]);
  const limit = paging.filter === filterKey ? paging.limit : 24;
  const selected = new Set(medicines.map(({ id }) => id));
  const trustPillars = [
    [ShieldCheck, tr("DRAP Price Verified", "سرکاری قیمت کی تصدیق")],
    [Phone, tr("Direct Pharmacy Call & WhatsApp", "اسٹور سے براہ راست فون اور واٹس ایپ")],
    [Activity, tr("Real-Time Peshawar Stock", "پشاور میں اسٹاک کی تازہ معلومات")],
  ] as const;

  function removeMedicine(medicine: Medicine) {
    setMedicines((current) => current.filter(({ id }) => id !== medicine.id));
    setToast(null);
  }

  function toggleMedicine(medicine: Medicine) {
    if (selected.has(medicine.id)) {
      removeMedicine(medicine);
      return;
    }
    setMedicines((current) => current.some(({ id }) => id === medicine.id) ? current : [...current, medicine]);
    setToast({ medicine });
  }

  function clearSearch() {
    setQuery("");
    search.current?.focus();
  }

  function resetFilters() {
    setArea("");
    setCategory("all");
    setInStockOnly(false);
    setOpenOnly(false);
    setShowClosedFor("");
  }

  function chooseArea(value: string) {
    setArea(value);
    setShowClosedFor("");
  }

  function applyFromAssistant(medicines: string, location: string) {
    resetFilters();
    lastSearch.current = medicines.toLowerCase();
    setQuery(medicines);
    setArea(location);
    window.requestAnimationFrame(() => {
      search.current?.scrollIntoView({ block: "center" });
      search.current?.focus({ preventScroll: true });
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

  async function requestMedicine() {
    if (trimmedQuery.length < 2 || requestingMedicine || requestedMedicines.includes(demandKey)) return;
    setRequestingMedicine(demandKey);
    setMedicineRequestError(null);
    try {
      await jsonRequest("/api/patient", "POST", { action: "unmet_demand", query: trimmedQuery.slice(0, 200), neighborhood: activeArea || "Peshawar" });
      setRequestedMedicines((previous) => [...previous, demandKey]);
    } catch { setMedicineRequestError(demandKey); }
    finally { setRequestingMedicine(null); }
  }

  return (
    <main className="patient-page" lang={language} dir={dir}>
      <Suspense fallback={null}><SearchUrl apply={setQuery} /></Suspense>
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
            <ul className="mt-4 flex flex-wrap gap-2" aria-label={tr("DawaiRadar service features", "دوائی ریڈار کی سہولیات")}>
              {trustPillars.map(([Icon, label]) => <li key={label} className="pill value-pill">
                <Icon size={15} aria-hidden="true" />{label}
              </li>)}
            </ul>
          </div>
          <section className="location-panel" aria-labelledby="peshawar-network">
            <h2 id="peshawar-network" className="flex items-center gap-2 text-lg font-bold">
              <MapPin size={20} className="text-emerald-700" aria-hidden="true" />{tr("Peshawar Live Network", "پشاور کا لائیو نیٹ ورک")}
            </h2>
            <button type="button" className="button button-primary mt-3 w-full" onClick={toggleLocation} disabled={gpsStatus === "locating"} aria-pressed={!!coordinates}>
              <LocateFixed size={20} aria-hidden="true" />{t[gpsStatus === "locating" ? gpsStatus : coordinates ? "gpsOff" : "gps"]}
            </button>
            {(gpsStatus && gpsStatus !== "locating" || coordinates) && <p role="status" className="mt-2 text-sm text-slate-700">{gpsStatus ? t[gpsStatus] : tr("In-stock results first, nearest within each group.", "دستیاب ادویات پہلے، ہر گروپ میں قریبی اسٹور پہلے۔")}</p>}
            <LocationPicker value={area} onChange={chooseArea} neighborhoods={areas} />
            <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label={tr("Quick area filters", "علاقہ فوراً منتخب کریں")}>
              {nearbyAreas.map((option) => {
                const active = [option.en, option.ur].some((name) => searchKey(area) === searchKey(name));
                return <button type="button" key={option.en} className="button button-outlined popular-search text-sm" aria-pressed={active}
                  onClick={() => chooseArea(active ? "" : option[language])}>{option[language]}</button>;
              })}
            </div>
          </section>
        </section>

        <section className="patient-card p-4 sm:p-6" aria-labelledby="search-label">
          <RadarAssistant catalog={catalog} neighborhoods={areas} listVisible={medicines.length > 0} apply={applyFromAssistant} />
          <label id="search-label" htmlFor="medicine-search" className="block font-bold">{t.search}</label>
          <div className="search-field medicine-search-field mt-2">
            <Search size={22} aria-hidden="true" />
            <textarea id="medicine-search" ref={search} role="searchbox" dir="auto" rows={1} value={query} maxLength={200} aria-describedby="medicine-search-tip"
              onChange={(event) => setQuery(event.target.value)} placeholder={t.placeholder} />
            {query && <button type="button" className="search-clear" aria-label={tr("Clear search", "تلاش صاف کریں")} onClick={clearSearch}>
              <X size={20} aria-hidden="true" />
            </button>}
          </div>
          <p id="medicine-search-tip" className="mt-1.5 text-sm text-slate-600">{tr(
            "Tip: Search multiple medicines at once separated by commas — e.g., Panadol, Augmentin, Risek",
            "مشورہ: ایک سے زیادہ ادویات کو کامے سے الگ کر کے تلاش کریں، مثلاً پیناڈول، اگمنٹن، رائزک",
          )}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label={tr("Popular searches", "عام تلاشیں")}>
            <span className="text-sm font-semibold text-slate-600">{tr("Popular searches", "عام تلاشیں")}</span>
            {popularSearches.map(([english, urdu]) => <button key={english} type="button" className="button button-outlined popular-search text-sm"
              aria-pressed={trimmedQuery.toLowerCase() === english.toLowerCase() || trimmedQuery === urdu}
              onClick={() => { setQuery(tr(english, urdu)); setCategory("all"); }}>{tr(english, urdu)}</button>)}
          </div>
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

        {terms.length > 1 && (source === "live" || source === "stale" || demo) && <section className="mt-7" aria-labelledby="single-store-heading">
          <h2 id="single-store-heading" className="text-2xl font-bold tracking-tight">{tr("Best Single-Store Matches", "ایک ہی اسٹور پر بہترین نتائج")}</h2>
          <p className="mt-1 text-sm text-slate-600">{t.rankingHelp}</p>
          <PharmacyMatches key={filterKey} matches={matches} distances={distances} language={language} demo={demo} locationMatches={locationMatches} />
        </section>}

        <section className="mt-8 sm:mt-10" aria-labelledby="results-heading">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 id="results-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">{t.results}</h2>
            <span className="text-sm font-semibold text-slate-600" aria-live="polite">{t.stockCounter(confirmed, visibleCatalog.length)}</span>
          </div>
          <div className="mt-4 mb-4 flex flex-wrap items-center gap-2">
            <button type="button" className="button button-outlined stock-toggle" aria-pressed={inStockOnly} onClick={() => setInStockOnly((current) => !current)}>{inStockOnly && <Check size={18} aria-hidden="true" />}{t.inStockOnly}</button>
            {!location && <button type="button" className="button button-outlined" aria-pressed={openOnly} onClick={() => setOpenOnly(!openOnly)}><Clock3 size={18} aria-hidden="true" />{t.openOnly}</button>}
          </div>
          {visible.length > 0 && <p className="clinical-notice mb-4"><ShieldCheck size={17} aria-hidden="true" />
            {tr("Verify the mg strength on the physical pack.", "دوا کے اصل پیک پر ملی گرام کی طاقت ضرور چیک کریں۔")}
          </p>}
          {alternatives.length > 0 && <section className="mb-4 rounded-xl border border-emerald-100 bg-emerald-50 p-3" aria-labelledby="formula-alternatives">
            <h3 id="formula-alternatives" className="pill pill-stock">{tr("Same Formula Alternatives", "اسی فارمولے کی دوسری ادویات")}</h3>
            <p className="mt-1.5 text-sm text-slate-700">{tr("Confirm brand switch with your pharmacist or doctor.", "برانڈ تبدیل کرنے سے پہلے فارماسسٹ یا ڈاکٹر سے تصدیق کریں۔")}</p>
            <div className="mt-2 flex flex-wrap gap-2">{alternatives.slice(0, 5).map((medicine) => <button key={medicine.id} type="button"
              className="button button-outlined popular-search text-sm" onClick={() => setQuery(language === "ur" && medicine.nameUr ? medicine.nameUr : medicine.brand)}>
              <bdi>{language === "ur" && medicine.nameUr ? medicine.nameUr : medicine.brand}</bdi>
            </button>)}</div>
          </section>}
          {demo && <p className="mb-4 text-sm text-slate-600">{t.demoNotice}</p>}
          {visible.length === 0 ? (
            <div className="patient-card px-6 py-10 text-center">
              <Search className="mx-auto mb-3 text-slate-500" size={25} aria-hidden="true" />
              <p className="text-lg font-bold">{source === "loading" || source === "offline" ? t[source] : listings.length === 0 ? t.emptyInventory : t.noMatches}</p>
              {listings.length > 0 && <p className="mt-1 text-slate-600">{t.tryAgain}</p>}
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {trimmedQuery.length >= 2 && (source === "live" || source === "stale") && !requestedMedicines.includes(demandKey)
                  && <button type="button" className="button button-primary" disabled={requestingMedicine !== null} onClick={() => void requestMedicine()}>
                    {requestingMedicine === demandKey ? t.requesting : terms.length > 1
                      ? tr("Request These Medicines", "ان ادویات کی درخواست کریں") : tr("Request This Medicine", "اس دوا کی درخواست کریں")}
                  </button>}
                {query && <button type="button" className="button button-outlined" onClick={clearSearch}>{tr("Clear Search", "تلاش صاف کریں")}</button>}
                {(area || category !== "all" || inStockOnly || openOnly) && <button type="button" className="button button-outlined" onClick={resetFilters}>
                  {tr("Reset Filters", "فلٹر ختم کریں")}
                </button>}
              </div>
              {requestedMedicines.includes(demandKey) && <p role="status" className="mt-3 font-semibold text-emerald-800">{tr("Medicine request received.", "دوا کی درخواست موصول ہو گئی۔")}</p>}
              {medicineRequestError === demandKey && <p role="status" className="mt-2 text-rose-800">{tr("Could not request the medicine. Try again.", "درخواست نہیں بھیجی جا سکی۔ دوبارہ کوشش کریں۔")}</p>}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {visible.slice(0, limit).map((item) => {
                const { medicine, pharmacy } = item;
                const open = opening.get(pharmacy.id);
                const place = locationMatches.get(pharmacy.id);
                const distance = distances.get(pharmacy.id);
                const isSelected = selected.has(medicine.id);
                return (
                  <article key={item.id} className="patient-card flex min-w-0 flex-col p-3.5 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex min-w-0 items-start gap-3">
                        <MedicinePhoto src={medicine.imageUrl} alt={tr(`${medicine.brand} reference pack`, `${medicine.brand} کے پیک کی تصویر`)} category={categoryFor(medicine)}
                          pack={medicine.pack} description={`${medicine.brand} ${medicine.formula}`} />
                        <div className="min-w-0">
                          <h3 className="text-xl leading-tight font-bold"><bdi>{language === "ur" && medicine.nameUr ? medicine.nameUr : medicine.brand}</bdi></h3>
                          <p className="mt-1 text-slate-600"><bdi>{medicine.formula} · {medicine.pack}</bdi></p>
                        </div>
                      </div>
                      <ListingAvailability item={item} language={language} />
                    </div>
                    {!demo && <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {!item.unreported && <StockTrust synced={pharmacy.lastSyncedAt ?? null} now={now} language={language} freshnessOnly />}
                      {pharmacy.rating !== undefined && <span className="pill pill-neutral" aria-label={tr(`Stock accuracy ${pharmacy.rating} out of 5 from ${pharmacy.reviewCount} reviews`, `اسٹاک کی درستگی ۵ میں سے ${pharmacy.rating}`)}>
                        <Star size={15} className="fill-amber-400 text-amber-800" aria-hidden="true" /><bdi>{Number(pharmacy.rating).toFixed(1)}</bdi>
                      </span>}
                      {pharmacy.recentTags?.map((tag) => <span key={tag} className={`pill result-review-tag ${tag === "out_on_arrival" ? "pill-out" : "pill-stock"}`}>{reviewLabel(tag, language)}</span>)}
                    </div>}
                    <div className="mt-2 flex items-center gap-2">
                      <Store size={18} className="shrink-0 text-slate-500" aria-hidden="true" />
                      <Link className="flex min-h-12 flex-col justify-center" aria-label={pharmacy.name} href={pharmacyHref(pharmacy)} prefetch={false}>
                        <bdi className="font-semibold text-emerald-800 underline underline-offset-4 hover:text-emerald-950">{pharmacy.name}</bdi>
                        <bdi className="text-sm text-slate-600">{areaLabel(pharmacy.neighborhood, language)}</bdi>
                      </Link>
                      {distance !== undefined && <span className="pill pill-neutral ms-auto shrink-0"><MapPin size={14} aria-hidden="true" />{distance.toFixed(1)} {t.away}</span>}
                      <a href={shareListingUrl(item, language, demo)} className="field-icon-button ms-auto"
                        aria-label={tr("Share on WhatsApp", "واٹس ایپ پر شیئر کریں")} title={tr("Share on WhatsApp", "واٹس ایپ پر شیئر کریں")} target="_blank" rel="noreferrer">
                        <MessageCircle size={17} aria-hidden="true" />
                      </a>
                    </div>
                    {place && <p className={`pill mb-2 ${place.tier === 1 ? "pill-stock" : "pill-neutral"}`}>{place.tier === 1
                      ? tr("Exact Street / Landmark Match", "عین گلی یا مقام کا نتیجہ")
                      : tr(`Nearby in ${place.area}`, `${areaLabel(place.area, "ur")} کے قریب`)}</p>}
                    {pharmacy.opens && pharmacy.closes && <div className="mb-2 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                      <Clock3 size={16} aria-hidden="true" />
                      {open != null && <span className={open ? "font-semibold text-emerald-800" : ""}>{open ? t.openOnly : t.closed} ·</span>}
                      <span><bdi>{pharmacy.opens}–{pharmacy.closes}</bdi> {t.pkt}</span>
                    </div>}
                    <div className="mt-auto border-t border-slate-200 pt-2">
                      <ListingPrice item={item} language={language} demo={demo} />
                      <div className="result-actions mt-2">
                        <button type="button" className={`button ${isSelected ? "button-selected" : "button-add"}`}
                          aria-pressed={isSelected} onClick={() => toggleMedicine(medicine)}>
                          {isSelected ? <Check size={19} aria-hidden="true" /> : <Plus size={19} aria-hidden="true" />}{isSelected ? t.removeSelection : t.add}
                        </button>
                        <PharmacyActions pharmacy={pharmacy} medicines={[medicineDescription(medicine)]} language={language} demo={demo} />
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
          {location && <div className="mt-4">
            {hiddenStoreCount > 0 ? <button type="button" className="button button-outlined popular-search text-sm" aria-pressed={closedVisible}
              onClick={() => setShowClosedFor(closedVisible ? "" : location.key)}>
              {closedVisible ? tr("Show open stores only", "صرف کھلے اسٹورز دکھائیں")
                : tr(`Showing open stores only · Show ${hiddenStoreCount} closed/unscheduled stores`, `صرف کھلے اسٹورز دکھائے جا رہے ہیں · ${hiddenStoreCount} بند یا بغیر اوقات اسٹورز دکھائیں`)}
            </button> : <p className="text-sm text-slate-600">{tr("Showing open stores only", "صرف کھلے اسٹورز دکھائے جا رہے ہیں")}</p>}
          </div>}
        </section>
      </div>
      <ClinicalFooter>
        <button type="button" className="button button-outlined" onClick={() => setFeedback("app")}><MessageSquare size={17} aria-hidden="true" />{tr("Leave App Feedback", "ایپ کے بارے میں رائے دیں")}</button>
        {pickups.filter(({ pharmacyId }, index) => pickups.findIndex((pickup) => pickup.pharmacyId === pharmacyId) === index).map((pickup) =>
          <button key={pickup.receipt} type="button" className="button button-outlined" onClick={() => setFeedback(pickup)}>{tr("Rate Stock Accuracy", "اسٹاک کی درستگی پر رائے دیں")} · <bdi>{pickup.pharmacyName}</bdi></button>)}
      </ClinicalFooter>
      <div className="medicine-toast" aria-live="polite" aria-atomic="true">
        {toast && <span className="inline-flex items-start gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-3 text-start text-sm font-semibold text-emerald-950 shadow-lg">
          <Check className="mt-0.5 shrink-0 text-emerald-700" size={16} aria-hidden="true" />
          {t.addedToList(language === "ur" && toast.medicine.nameUr ? toast.medicine.nameUr : toast.medicine.brand)}
        </span>}
      </div>
      <MyMedicineList medicines={medicines} listings={listings} distances={distances} remove={removeMedicine} language={language} demo={demo}
        pickups={pickups} review={(pickup) => setFeedback(pickup)} />
      {feedback && <PatientFeedback target={feedback} close={() => setFeedback(null)} />}
    </main>
  );
}
