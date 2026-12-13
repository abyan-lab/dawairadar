"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  Activity, ArrowUpRight, Check, ChevronDown, Clock3, Cross, Droplet, LayoutGrid, LocateFixed,
  MapPin, Navigation, Pill, Plus, Search, ShieldCheck, Store, Utensils,
} from "lucide-react";
import {
  categoryFor, demoListings, directionsUrl, distanceKm, formatPkr, isOpenAt, priceCheck, readInventory, supabase,
  type BasketLine, type Category, type Coordinates, type Listing, type Medicine,
} from "./inventory";
import { MedicineBasket } from "./medicine-basket";
import { areaLabel, cities, copy, type City, type Language } from "./patient-copy";

const categories = [
  { id: "all", icon: LayoutGrid }, { id: "fever", icon: Activity }, { id: "antibiotic", icon: Pill },
  { id: "stomach", icon: Utensils }, { id: "diabetes", icon: Droplet },
] as const;
const cityOptions = Object.keys(cities) as City[];
const urduTerms: Record<string, string> = {
  panadol: "پیناڈول پیناڈال", paracetamol: "پیراسیٹامول پیراسیٹامال", augmentin: "اگمنٹن آگمینٹن",
  brufen: "بروفن", risek: "رائزک", glucophage: "گلوکوفیج",
};

const karachiTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Karachi", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

function getMinutes() {
  const [hour, minute] = karachiTime.format(new Date()).split(":").map(Number);
  return hour * 60 + minute;
}

function subscribeToMinute(callback: () => void) {
  const interval = window.setInterval(callback, 1000);
  return () => window.clearInterval(interval);
}

function searchableText({ medicine, pharmacy }: Listing) {
  const text = `${medicine.brand} ${medicine.formula} ${medicine.pack} ${pharmacy.name} ${pharmacy.neighborhood}`.toLowerCase();
  const aliases = Object.entries(urduTerms).filter(([word]) => text.includes(word)).map(([, alias]) => alias);
  return [text, areaLabel(pharmacy.neighborhood, "ur"), ...aliases].join(" ");
}

type InventoryState = { listings: Listing[]; source: "loading" | "live" | "offline" | "stale" | "preview" };

export default function Home() {
  const [language, setLanguage] = useState<Language>("en");
  const [inventory, setInventory] = useState<InventoryState>(supabase
    ? { listings: [], source: "loading" }
    : { listings: demoListings, source: "preview" });
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category>("all");
  const [area, setArea] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [openOnly, setOpenOnly] = useState(false);
  const [city, setCity] = useState<City>("Peshawar");
  const [requestedCities, setRequestedCities] = useState<City[]>([]);
  const [request, setRequest] = useState<{ city: City; state: "requesting" | "requestError" } | null>(null);
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const [gpsStatus, setGpsStatus] = useState<"locating" | "gpsUnsupported" | "gpsDenied" | "gpsError" | null>(null);
  const [basket, setBasket] = useState<BasketLine[]>([]);
  const nowMinutes = useSyncExternalStore(subscribeToMinute, getMinutes, () => null);
  const { listings, source } = inventory;
  const demo = source === "preview";
  const t = copy[language];

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ur" ? "rtl" : "ltr";
    return () => {
      document.documentElement.lang = "en";
      document.documentElement.dir = "ltr";
    };
  }, [language]);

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
    return () => {
      active = false;
      window.clearInterval(interval);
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
  const activeArea = areas.includes(area) ? area : "";
  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matches = listings.filter((item) =>
      (!needle || searchableText(item).includes(needle))
      && (category === "all" || categoryFor(item.medicine) === category)
      && (!activeArea || item.pharmacy.neighborhood === activeArea)
      && (!inStockOnly || item.inStock)
      && (!openOnly || isOpenAt(item.pharmacy, nowMinutes) === true));
    if (coordinates) matches.sort((a, b) => (distances.get(a.pharmacy.id) ?? Infinity) - (distances.get(b.pharmacy.id) ?? Infinity));
    return matches;
  }, [activeArea, category, coordinates, distances, inStockOnly, listings, nowMinutes, openOnly, query]);
  const quantities = useMemo(() => new Map(basket.map(({ medicine, quantity }) => [medicine.id, quantity])), [basket]);

  function changeQuantity(medicine: Medicine, change: number) {
    setBasket((current) => {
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
    if (city === "Peshawar" || request?.state === "requesting" || requestedCities.includes(city)) return;
    setRequest({ city, state: "requesting" });
    try {
      if (!supabase) throw new Error("City requests require Supabase");
      const { error } = await supabase.from("city_requests").insert({ city });
      if (error) throw error;
      setRequestedCities((current) => [...current, city]);
      setRequest(null);
    } catch {
      setRequest({ city, state: "requestError" });
    }
  }

  return (
    <main className="patient-page" lang={language} dir={language === "ur" ? "rtl" : "ltr"}>
      <header className="patient-header">
        <div className="patient-width flex min-h-18 items-center justify-between gap-3" dir="ltr">
          <Link href="/" className="brand" aria-label={t.home}>
            <span className="brand-mark"><Cross size={21} strokeWidth={2.6} aria-hidden="true" /></span>
            <span dir="ltr">Dawai<span className="text-emerald-700">Radar</span></span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/partner/demo-peshawar" dir={language === "ur" ? "rtl" : "ltr"} className="hidden min-h-12 items-center gap-1.5 font-semibold text-slate-600 hover:text-emerald-800 md:inline-flex">
              {t.portal}<ArrowUpRight size={15} aria-hidden="true" className="rtl:-scale-x-100" />
            </Link>
            <div className="language-toggle" dir="ltr">
              <button type="button" lang="en" aria-pressed={language === "en"} onClick={() => setLanguage("en")}>English</button>
              <button type="button" lang="ur" aria-pressed={language === "ur"} onClick={() => setLanguage("ur")}>اردو</button>
            </div>
          </div>
        </div>
      </header>

      <div className="patient-width">
        <section className="patient-hero">
          <div className="min-w-0">
            <span className={`pill ${source === "live" ? "pill-stock" : "pill-neutral"}`} role="status"><span className="h-2 w-2 rounded-full bg-current" />{t[source]}</span>
            <h1 className="mt-3 text-[2rem] leading-[1.12] font-bold tracking-tight sm:mt-4 sm:text-5xl lg:text-6xl">
              {t.title}<br /><span className="text-emerald-700">{t.accent}</span>
            </h1>
            <p className="mt-3 max-w-132 leading-relaxed text-slate-600 sm:mt-4 sm:text-lg">{t.intro}</p>
          </div>
          <div className="location-panel">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="city-selector" className="flex items-center gap-2 font-bold"><MapPin size={20} className="text-emerald-700" aria-hidden="true" />{t.city}</label>
              <span className="text-sm font-medium text-slate-600">{t.currentCity} · {language === "ur" ? cities.Peshawar : "Peshawar"}</span>
            </div>
            <div className="select-wrap mt-2.5">
              <select id="city-selector" value={city} onChange={(event) => setCity(event.target.value as City)}>
                {cityOptions.map((name) => <option key={name} value={name}>{language === "ur" ? cities[name] : name}{name === "Peshawar" ? "" : ` · ${t.comingSoon}`}</option>)}
              </select>
              <ChevronDown size={18} aria-hidden="true" />
            </div>
            {city !== "Peshawar" && (
              <div className="mt-2">
                {requestedCities.includes(city) ? <p role="status" className="text-sm font-semibold text-emerald-800">{t.requested}</p> : (
                  <button type="button" className="button button-outlined w-full" disabled={request?.state === "requesting"} onClick={() => void requestCity()}>
                    {request?.state === "requesting" ? t.requesting : t.request}
                  </button>
                )}
                {request?.city === city && request.state === "requestError" && <p role="status" className="mt-2 text-sm text-rose-800">{t.requestError}</p>}
              </div>
            )}
            <button type="button" className="button button-primary mt-3 w-full" onClick={toggleLocation} disabled={gpsStatus === "locating"} aria-pressed={!!coordinates}>
              <LocateFixed size={20} aria-hidden="true" />{t[gpsStatus === "locating" ? gpsStatus : coordinates ? "gpsOff" : "gps"]}
            </button>
            {(gpsStatus && gpsStatus !== "locating" || coordinates) && <p role="status" className="mt-2 text-sm text-slate-700">{gpsStatus ? t[gpsStatus] : t.gpsOn}</p>}
          </div>
        </section>

        <section className="patient-card p-4 sm:p-6" aria-labelledby="search-label">
          <label id="search-label" htmlFor="medicine-search" className="block font-bold">{t.search}</label>
          <div className="search-field mt-2">
            <Search size={22} aria-hidden="true" />
            <input id="medicine-search" type="search" dir="auto" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.placeholder} />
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

        <section className="mt-8 sm:mt-10" aria-labelledby="results-heading">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 id="results-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">{t.results}</h2>
            <span className="text-sm font-semibold text-slate-600" aria-live="polite">{t.matches(visible.length)}</span>
          </div>
          <div className="mt-4 mb-4 flex flex-wrap items-center gap-2">
            <div className="select-wrap">
              <select aria-label={t.area} value={activeArea} onChange={(event) => setArea(event.target.value)}>
                <option value="">{t.allAreas}</option>
                {areas.map((name) => <option key={name} value={name}>{areaLabel(name, language)}</option>)}
              </select>
              <ChevronDown size={18} aria-hidden="true" />
            </div>
            <button type="button" className="button button-outlined" aria-pressed={inStockOnly} onClick={() => setInStockOnly(!inStockOnly)}><Check size={18} aria-hidden="true" />{t.inStockOnly}</button>
            <button type="button" className="button button-outlined" aria-pressed={openOnly} onClick={() => setOpenOnly(!openOnly)}><Clock3 size={18} aria-hidden="true" />{t.openOnly}</button>
          </div>
          {demo && <p className="mb-4 text-sm text-slate-600">{t.demoNotice}</p>}
          {visible.length === 0 ? (
            <div className="patient-card px-6 py-10 text-center">
              <Search className="mx-auto mb-3 text-slate-500" size={25} aria-hidden="true" />
              <p className="text-lg font-bold">{source === "loading" || source === "offline" ? t[source] : listings.length === 0 ? t.emptyInventory : t.noMatches}</p>
              {listings.length > 0 && <p className="mt-1 text-slate-600">{t.tryAgain}</p>}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {visible.map((item) => {
                const { medicine, pharmacy } = item;
                const open = isOpenAt(pharmacy, nowMinutes);
                const distance = distances.get(pharmacy.id);
                const ceiling = priceCheck(item);
                const quantity = quantities.get(medicine.id);
                return (
                  <article key={item.id} className="patient-card flex min-w-0 flex-col p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-xl leading-tight font-bold"><bdi>{medicine.brand}</bdi></h3>
                        <p className="mt-1 text-slate-600"><bdi>{medicine.formula} · {medicine.pack}</bdi></p>
                      </div>
                      <span className={`pill ${item.inStock ? "pill-stock" : "pill-out"}`}><span className="h-2 w-2 rounded-full bg-current" />{item.inStock ? t.inStock : t.outOfStock}</span>
                    </div>
                    <div className="mt-4 flex items-start gap-2.5">
                      <Store size={20} className="mt-0.5 shrink-0 text-slate-500" aria-hidden="true" />
                      <div>
                        <p className="font-semibold"><bdi>{pharmacy.name}</bdi></p>
                        <p className="text-sm text-slate-600"><bdi>{areaLabel(pharmacy.neighborhood, language)}</bdi></p>
                      </div>
                      {distance !== undefined && <span className="pill pill-neutral ms-auto shrink-0"><MapPin size={14} aria-hidden="true" />{distance.toFixed(1)} {t.away}</span>}
                    </div>
                    <div className="mt-3 mb-4 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                      <Clock3 size={16} aria-hidden="true" />
                      <span className={open ? "font-semibold text-emerald-800" : ""}>{open === null ? t.hoursUnknown : open ? t.openOnly : t.closed}</span>
                      {pharmacy.opens && pharmacy.closes && <span>· <bdi>{pharmacy.opens}–{pharmacy.closes}</bdi> {t.pkt}</span>}
                    </div>
                    <div className="mt-auto border-t border-slate-200 pt-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm text-slate-600">{t.price}</p>
                          <p className="text-lg font-bold">{item.price === null ? t.priceMissing : <bdi>PKR {formatPkr(item.price)}</bdi>}</p>
                          {!demo && medicine.mrp !== null && <p className="text-sm text-slate-600">{t.mrp} <bdi>PKR {formatPkr(medicine.mrp)}</bdi></p>}
                        </div>
                        <span className={`pill ${demo ? "pill-neutral" : ceiling === "within" ? "pill-stock" : ceiling === "above" ? "pill-out" : "pill-neutral"}`}>
                          <ShieldCheck size={16} aria-hidden="true" />{demo ? t.demoPrice : t[ceiling]}
                        </span>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button type="button" className="button button-add grow" onClick={() => changeQuantity(medicine, 1)}>
                          <Plus size={19} aria-hidden="true" />{t.add}{quantity ? <span className="quantity-chip" aria-label={`${quantity} ${t.added}`}><bdi>{quantity}x</bdi></span> : null}
                        </button>
                        {pharmacy.coordinates && <a className="button button-outlined grow" href={directionsUrl(pharmacy.coordinates)} target="_blank" rel="noreferrer"><Navigation size={17} aria-hidden="true" />{t.directions}</a>}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
        <footer className="mt-9 flex flex-wrap justify-between gap-2 border-t border-slate-200 py-5 text-sm text-slate-600">
          <span>{t.footer}</span>
          <a href="https://e.dra.gov.pk/public/price" target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center gap-1 font-semibold text-emerald-800 underline underline-offset-4">{t.index}<ArrowUpRight size={15} aria-hidden="true" className="rtl:-scale-x-100" /></a>
        </footer>
      </div>
      <MedicineBasket basket={basket} listings={listings} distances={distances} coordinates={coordinates} changeQuantity={changeQuantity} language={language} demo={demo} />
    </main>
  );
}
