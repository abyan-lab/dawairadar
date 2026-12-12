"use client";

import { createClient } from "@supabase/supabase-js";
import { Suspense } from "react";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";

type StockItem = { id: string; name: string; formula: string; inStock: boolean; inventoryId?: string };
type Pharmacy = { id?: string; name: string; neighborhood: string; verified: boolean };

const demoMedicines: StockItem[] = [
  { id: "d1", name: "Insulin Glargine", formula: "100 IU/mL · 3 mL pen", inStock: false },
  { id: "d2", name: "Salbutamol Inhaler", formula: "100 mcg · 200 doses", inStock: true },
  { id: "d3", name: "Amoxicillin + Clavulanate", formula: "625 mg · 6 tablets", inStock: false },
  { id: "d4", name: "Azithromycin", formula: "500 mg · 3 tablets", inStock: true },
  { id: "d5", name: "Amlodipine", formula: "5 mg · 30 tablets", inStock: false },
  { id: "d6", name: "Atorvastatin", formula: "20 mg · 10 tablets", inStock: true },
  { id: "d7", name: "Metformin XR", formula: "500 mg · 30 tablets", inStock: false },
  { id: "d8", name: "Levothyroxine", formula: "50 mcg · 100 tablets", inStock: true },
  { id: "d9", name: "Cefixime", formula: "200 mg · 10 capsules", inStock: false },
  { id: "d10", name: "Montelukast", formula: "10 mg · 14 tablets", inStock: true },
];

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = url && anonKey ? createClient(url, anonKey) : null;

function PartnerStockContent() {
  const params = useParams<{ token: string }>();
  const token = params.token;
  const [pharmacy, setPharmacy] = useState<Pharmacy>({ name: "Dabgari Community Pharmacy", neighborhood: "Dabgari Gardens", verified: true });
  const [items, setItems] = useState<StockItem[]>(demoMedicines);
  const [loading, setLoading] = useState(true);
  const [synced, setSynced] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      if (token === "demo-peshawar") {
        if (active) { setItems(demoMedicines); setLoading(false); }
      }
      if (!supabase || !token) { if (active) setLoading(false); return; }

      const { data: pharmacyRow } = await supabase.from("pharmacies").select("id, name, neighborhood, area, is_verified, verified").eq("partner_token", token).maybeSingle();
      if (!active) return;
      if (pharmacyRow) {
        setPharmacy({ id: pharmacyRow.id, name: pharmacyRow.name ?? "Partner Pharmacy", neighborhood: pharmacyRow.neighborhood ?? pharmacyRow.area ?? "Peshawar", verified: Boolean(pharmacyRow.is_verified ?? pharmacyRow.verified) });
        const { data: rows, error: inventoryError } = await supabase.from("pharmacy_inventory").select("id, in_stock, quantity, medicines(id, brand_name, name, generic_formula, formula)").eq("pharmacy_id", pharmacyRow.id);
        if (active && !inventoryError && rows?.length) {
          setItems(rows.map((row: any) => {
            const medicine = Array.isArray(row.medicines) ? row.medicines[0] : row.medicines;
            return { id: String(medicine?.id ?? row.id), inventoryId: String(row.id), name: medicine?.brand_name ?? medicine?.name ?? "Medicine", formula: medicine?.generic_formula ?? medicine?.formula ?? "Formula not listed", inStock: Boolean(row.in_stock ?? row.quantity > 0) };
          }));
        }
      }
      if (active) setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, [token]);

  const toggle = useCallback(async (item: StockItem) => {
    const nextValue = !item.inStock;
    setError("");
    setSynced(false);
    if (item.inventoryId && token !== "demo-peshawar") {
      const response = await fetch("/api/partner/toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, inventoryId: item.inventoryId, inStock: nextValue }),
      });
      if (!response.ok) { setError("Could not sync this change. Please try again."); return; }
      setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, inStock: nextValue } : entry));
      setSynced(true);
      return;
    }
    setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, inStock: nextValue } : entry));
    setSynced(true);
  }, [token]);

  return (
    <main className="min-h-screen bg-slate-950 px-4 pb-12 pt-5 text-slate-100 sm:px-6">
      <div className="mx-auto max-w-xl">
        <header className="mb-5 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2 text-sm font-bold"> <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-400 text-slate-950">✳</span> Dawai<span className="-ml-2 text-emerald-400">Radar</span></a>
          {synced && <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-[11px] font-semibold text-emerald-300"><span className="mr-1.5">●</span>Live Synced</span>}
        </header>

        <section className="rounded-2xl border border-white/10 bg-slate-900 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div><p className="text-[11px] font-semibold uppercase tracking-[.18em] text-emerald-400">Partner counter</p><h1 className="mt-2 text-xl font-semibold">{pharmacy.name}</h1><p className="mt-1 text-sm text-slate-400">{pharmacy.neighborhood}</p></div>
            {pharmacy.verified && <span className="shrink-0 rounded-full bg-sky-400/10 px-3 py-1.5 text-[11px] font-semibold text-sky-300">✓ Verified</span>}
          </div>
        </section>

        <div className="mb-3 mt-7 flex items-end justify-between"><div><p className="text-[11px] font-semibold uppercase tracking-[.18em] text-slate-500">3-click stock update</p><h2 className="mt-1 text-lg font-semibold">Tap a medicine to update</h2></div><span className="text-xs text-slate-500">{items.length} items</span></div>
        {error && <p role="alert" className="mb-3 rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-300">{error}</p>}
        {loading ? <div className="rounded-2xl border border-white/10 bg-slate-900 p-8 text-center text-sm text-slate-400">Loading pharmacy stock…</div> : <div className="space-y-3">{items.map((item) => <button key={item.id} type="button" onClick={() => void toggle(item)} aria-pressed={item.inStock} aria-label={`${item.name}: ${item.inStock ? "in stock" : "out of stock"}. Tap to change.`} className="flex min-h-[88px] w-full items-center justify-between gap-4 rounded-2xl border border-white/10 bg-slate-900 px-4 py-4 text-left transition active:scale-[.99] hover:border-white/20 sm:px-5"><span className="min-w-0"><span className="block truncate font-semibold">{item.name}</span><span className="mt-1 block text-xs text-slate-400">{item.formula}</span></span><span className={`flex h-12 min-w-[138px] shrink-0 items-center justify-center gap-2 rounded-xl text-xs font-extrabold tracking-wide text-slate-950 shadow-lg ${item.inStock ? "bg-emerald-400 shadow-emerald-950/30" : "bg-rose-400 shadow-rose-950/30"}`}><span className="h-2 w-2 rounded-full bg-slate-950/70" />{item.inStock ? "IN STOCK" : "OUT OF STOCK"}</span></button>)}</div>}
        <p className="mt-5 text-center text-xs leading-5 text-slate-500">Tap any row once to change its availability. Updates appear on DawaiRadar shortly.</p>
      </div>
    </main>
  );
}

export default function PartnerStockPage() {
  return (
    <Suspense fallback={<div className="p-6 text-slate-300">Loading pharmacy portal...</div>}>
      <PartnerStockContent />
    </Suspense>
  );
}
