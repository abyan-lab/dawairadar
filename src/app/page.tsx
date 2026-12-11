"use client";

import { createClient } from "@supabase/supabase-js";
import { useEffect, useMemo, useState } from "react";

type Listing = {
  id: string;
  brand: string;
  formula: string;
  pharmacy: string;
  neighborhood: string;
  inStock: boolean;
  price: number;
  mrp: number | null;
  phone: string;
  opens: string;
  closes: string;
};

const fallback: Listing[] = [
  { id: "f1", brand: "Panadol", formula: "Paracetamol 500 mg · 20 tablets", pharmacy: "Dabgari Medical Store", neighborhood: "Dabgari Gardens", inStock: true, price: 45, mrp: 45, phone: "923001234567", opens: "09:00", closes: "23:00" },
  { id: "f2", brand: "Augmentin", formula: "Amoxicillin + Clavulanate 625 mg · 6 tablets", pharmacy: "City Care Pharmacy", neighborhood: "Hayatabad", inStock: true, price: 520, mrp: 510, phone: "923001234568", opens: "08:00", closes: "22:00" },
  { id: "f3", brand: "Brufen", formula: "Ibuprofen 400 mg · 30 tablets", pharmacy: "University Road Pharmacy", neighborhood: "University Road", inStock: false, price: 165, mrp: 165, phone: "923001234569", opens: "10:00", closes: "23:30" },
  { id: "f4", brand: "Rigix", formula: "Cetirizine 10 mg · 10 tablets", pharmacy: "Al Shifa Pharmacy", neighborhood: "Dabgari Gardens", inStock: true, price: 95, mrp: null, phone: "923001234570", opens: "09:00", closes: "21:00" },
  { id: "f5", brand: "Napa", formula: "Paracetamol 500 mg · 20 tablets", pharmacy: "Hayatabad Health Mart", neighborhood: "Hayatabad", inStock: true, price: 42, mrp: 45, phone: "923001234571", opens: "08:30", closes: "22:30" },
];

const neighborhoods = ["All", "Dabgari Gardens", "Hayatabad", "University Road"];
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

function isOpenAt(opens: string, closes: string, nowMinutes: number) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
  const toMinutes = (time: string) => {
    const [hour, minute] = time.split(":").map(Number);
    return hour * 60 + minute;
  };
  const start = toMinutes(opens);
  const end = toMinutes(closes);
  return start <= end ? nowMinutes >= start && nowMinutes < end : nowMinutes >= start || nowMinutes < end;
}

function normalizeRows(rows: any[]): Listing[] {
  return rows.map((row, index) => {
    const pharmacy = Array.isArray(row.pharmacies) ? row.pharmacies[0] : row.pharmacies;
    const medicine = Array.isArray(row.medicines) ? row.medicines[0] : row.medicines;
    return {
      id: String(row.id ?? index),
      brand: medicine?.brand_name ?? medicine?.name ?? "Medicine",
      formula: medicine?.generic_formula ?? medicine?.formula ?? "Formula not listed",
      pharmacy: pharmacy?.name ?? "Peshawar Pharmacy",
      neighborhood: pharmacy?.neighborhood ?? pharmacy?.area ?? "Peshawar",
      inStock: Boolean(row.in_stock ?? row.quantity > 0),
      price: Number(row.price ?? row.listed_price ?? 0),
      mrp: row.drap_mrp ?? medicine?.drap_mrp ?? medicine?.mrp ?? null,
      phone: String(pharmacy?.whatsapp_number ?? pharmacy?.phone ?? "923001234567").replace(/\D/g, ""),
      opens: pharmacy?.opens_at ?? "09:00",
      closes: pharmacy?.closes_at ?? "22:00",
    };
  });
}

export default function Home() {
  const [listings, setListings] = useState(fallback);
  const [query, setQuery] = useState("");
  const [area, setArea] = useState("All");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [openOnly, setOpenOnly] = useState(false);
  const [source, setSource] = useState("Peshawar live board");
  const [nowMinutes, setNowMinutes] = useState<number | null>(null);

  useEffect(() => {
    const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
    setNowMinutes(Number(parts.find((part) => part.type === "hour")?.value ?? 0) * 60 + Number(parts.find((part) => part.type === "minute")?.value ?? 0));
  }, []);

  useEffect(() => {
    let active = true;
    async function loadInventory() {
      if (!supabase) return;
      const { data, error } = await supabase
        .from("pharmacy_inventory")
        .select("id, in_stock, quantity, price, listed_price, drap_mrp, pharmacies(name, neighborhood, area, whatsapp_number, phone, opens_at, closes_at), medicines(brand_name, name, generic_formula, formula, drap_mrp, mrp)");
      if (active && !error && data?.length) {
        setListings(normalizeRows(data));
        setSource("Supabase live inventory");
      }
    }
    void loadInventory();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!supabase) return;
    const channel = supabase
      .channel("patient-inventory-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "pharmacy_inventory" }, () => {
        void supabase
          .from("pharmacy_inventory")
          .select("id, in_stock, quantity, price, listed_price, drap_mrp, pharmacies(name, neighborhood, area, whatsapp_number, phone, opens_at, closes_at), medicines(brand_name, name, generic_formula, formula, drap_mrp, mrp)")
          .then(({ data, error }) => {
            if (data?.length && !error) {
              setListings(normalizeRows(data));
              setSource("Supabase live inventory");
            }
          });
      })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, []);

  const visible = useMemo(() => listings.filter((item) => {
    const needle = query.trim().toLowerCase();
    const matchesText = !needle || `${item.brand} ${item.formula} ${item.neighborhood} ${item.pharmacy}`.toLowerCase().includes(needle);
    return matchesText && (area === "All" || item.neighborhood.toLowerCase() === area.toLowerCase()) && (!inStockOnly || item.inStock) && (!openOnly || nowMinutes === null || isOpenAt(item.opens, item.closes, nowMinutes));
  }), [listings, query, area, inStockOnly, openOnly, nowMinutes]);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-7xl px-5 pb-16 pt-6 sm:px-8">
        <header className="flex items-center justify-between border-b border-white/10 pb-5">
          <div className="flex items-center gap-4">
          <a href="#top" className="flex items-center gap-3" aria-label="DawaiRadar home">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-400 text-lg font-black text-slate-950">✳</span>
            <span><span className="block text-lg font-bold tracking-tight">Dawai<span className="text-emerald-400">Radar</span></span><span className="text-xs text-slate-400">PESHAWAR · LIVE MEDICINE STOCK</span></span>
          </a>
          <a href="/partner/demo-peshawar" className="hidden text-xs text-slate-400 transition hover:text-emerald-300 sm:inline">Pharmacist Portal <span className="text-emerald-400">→</span></a>
          </div>
          <div className="hidden items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/5 px-3 py-2 text-xs text-emerald-300 sm:flex"><span className="h-2 w-2 rounded-full bg-emerald-400" /> {source}</div>
        </header>

        <section id="top" className="grid gap-10 py-12 md:grid-cols-[1.1fr_.9fr] md:items-end md:py-16">
          <div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/5 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Peshawar medicine finder</p>
            <h1 className="max-w-2xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">Find your medicine.<br /><span className="text-emerald-400">Know the price.</span></h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-slate-400">Check nearby pharmacy stock and compare listed prices with the DRAP maximum retail price.</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5"><div className="text-2xl font-semibold">{listings.length.toString().padStart(2, "0")}</div><div className="mt-1 text-xs text-slate-400">medicine listings</div></div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5"><div className="text-2xl font-semibold">{new Set(listings.map((item) => item.pharmacy)).size.toString().padStart(2, "0")}</div><div className="mt-1 text-xs text-slate-400">local pharmacies</div></div>
          </div>
        </section>

        <section aria-label="Search medicine stock" className="rounded-3xl border border-white/10 bg-slate-900/70 p-4 shadow-2xl shadow-black/20 sm:p-6">
          <label htmlFor="medicine-search" className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">Search by brand, generic formula, or neighborhood</label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1"><span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">⌕</span><input id="medicine-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Try Panadol, paracetamol, Hayatabad…" className="h-12 w-full rounded-xl border border-white/10 bg-slate-950 pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-600 focus:border-emerald-400/60" /></div>
            <select value={area} onChange={(event) => setArea(event.target.value)} aria-label="Choose neighborhood" className="h-12 rounded-xl border border-white/10 bg-slate-950 px-4 text-sm text-slate-200 outline-none focus:border-emerald-400/60">{neighborhoods.map((neighborhood) => <option key={neighborhood}>{neighborhood}</option>)}</select>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => setInStockOnly(!inStockOnly)} aria-pressed={inStockOnly} className={`rounded-full border px-4 py-2 text-xs font-medium transition ${inStockOnly ? "border-emerald-400 bg-emerald-400 text-slate-950" : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25"}`}><span className="mr-1.5">✓</span>In Stock Only</button>
            <button type="button" onClick={() => setOpenOnly(!openOnly)} aria-pressed={openOnly} className={`rounded-full border px-4 py-2 text-xs font-medium transition ${openOnly ? "border-emerald-400 bg-emerald-400 text-slate-950" : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25"}`}><span className="mr-1.5">◷</span>Open Now (PKT)</button>
            <span className="ml-auto self-center text-xs text-slate-500">{visible.length} result{visible.length === 1 ? "" : "s"}</span>
          </div>
        </section>

        <section className="mt-10" aria-label="Medicine listings">
          <div className="mb-4 flex items-end justify-between"><div><p className="text-xs font-semibold uppercase tracking-[.18em] text-emerald-400">Nearby availability</p><h2 className="mt-1 text-xl font-semibold">Medicine stock in Peshawar</h2></div><span className="hidden text-xs text-slate-500 sm:block">Prices in Pakistani rupees · Hours in PKT</span></div>
          {visible.length ? <div className="grid gap-4 lg:grid-cols-2">{visible.map((item) => {
            const open = nowMinutes === null ? null : isOpenAt(item.opens, item.closes, nowMinutes);
            const verified = item.mrp !== null && Number.isFinite(Number(item.mrp));
            return <article key={item.id} className="rounded-2xl border border-white/10 bg-white/[0.025] p-5 transition hover:border-white/20 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-lg font-semibold">{item.brand}</h3><p className="mt-1 text-sm text-slate-400">{item.formula}</p></div><span className={`rounded-full px-3 py-1.5 text-[11px] font-semibold ${item.inStock ? "bg-emerald-400/10 text-emerald-300" : "bg-rose-400/10 text-rose-300"}`}><span className="mr-1.5">●</span>{item.inStock ? "In Stock" : "Out of Stock"}</span></div>
              <div className="mt-5 flex flex-col gap-1 text-sm"><span className="font-medium text-slate-200">{item.pharmacy}</span><span className="text-slate-500">{item.neighborhood}</span></div>
              <div className="mt-4 flex items-center gap-2 text-xs"><span className={`h-1.5 w-1.5 rounded-full ${open === null ? "bg-slate-600" : open ? "bg-emerald-400" : "bg-slate-500"}`} /><span className={open === null ? "text-slate-500" : open ? "text-emerald-300" : "text-slate-400"}>{open === null ? "Checking PKT status…" : open ? "Open now" : "Closed"}</span><span className="text-slate-600">·</span><span className="text-slate-500">{item.opens}–{item.closes} PKT</span></div>
              <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-white/[0.07] pt-4"><div><div className="text-[11px] uppercase tracking-wider text-slate-500">Listed price</div><div className="mt-1 text-lg font-semibold">Rs {item.price.toLocaleString("en-PK")}{verified && <span className="ml-2 text-xs font-normal text-slate-500">/ MRP Rs {Number(item.mrp).toLocaleString("en-PK")}</span>}</div><div className={`mt-1 text-[11px] font-medium ${verified ? "text-emerald-300" : "text-amber-300"}`}>{verified ? "✓ DRAP Verified" : "• MRP Pending"}</div></div><a href={`https://wa.me/${item.phone}?text=${encodeURIComponent(`Assalam-o-alaikum, is ${item.brand} (${item.formula}) available?`)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-3 text-xs font-bold text-slate-950 transition hover:bg-emerald-300">Reserve via WhatsApp <span aria-hidden="true">↗</span></a></div>
            </article>;
          })}</div> : <div className="rounded-2xl border border-dashed border-white/15 px-6 py-14 text-center"><div className="text-2xl">⌕</div><p className="mt-3 font-medium">No matching medicines found</p><p className="mt-1 text-sm text-slate-500">Try another brand, formula, or neighborhood.</p></div>}
        </section>
        <footer className="mt-12 flex flex-col gap-2 border-t border-white/10 pt-5 text-xs text-slate-500 sm:flex-row sm:justify-between"><span>DawaiRadar · Peshawar, Pakistan</span><span>Price information is a guide. Confirm availability and price with the pharmacy.</span></footer>
      </div>
    </main>
  );
}
