"use client";

import { createClient } from "@supabase/supabase-js";
import { FormEvent, useState } from "react";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;
const neighborhoods = ["Dabgari Gardens", "Hayatabad", "University Road", "Saddar"];
const seedMedicines = [
  { brand_name: "Insulin Glargine", generic_formula: "Insulin glargine 100 IU/mL · 3 mL pen" },
  { brand_name: "Salbutamol Inhaler", generic_formula: "Salbutamol 100 mcg · 200 doses" },
  { brand_name: "Amoxicillin + Clavulanate", generic_formula: "Amoxicillin + clavulanate 625 mg · 6 tablets" },
  { brand_name: "Azithromycin", generic_formula: "Azithromycin 500 mg · 3 tablets" },
  { brand_name: "Amlodipine", generic_formula: "Amlodipine 5 mg · 30 tablets" },
];

function makeToken() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID().replaceAll("-", "");
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

export default function AdminPage() {
  const [pin, setPin] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [name, setName] = useState("");
  const [neighborhood, setNeighborhood] = useState(neighborhoods[0]);
  const [address, setAddress] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [openTime, setOpenTime] = useState("09:00");
  const [closeTime, setCloseTime] = useState("22:00");
  const [seed, setSeed] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [partnerLink, setPartnerLink] = useState("");

  function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pin === (process.env.NEXT_PUBLIC_ADMIN_PIN || "peshawar2026")) {
      setUnlocked(true);
      setMessage("");
    } else setMessage("That passcode is not correct.");
  }

  async function addPharmacy(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setPartnerLink("");
    if (!supabase) { setMessage("Supabase is not configured. Add the public URL and anon key, then try again."); return; }
    setBusy(true);
    const partnerToken = makeToken();
    const { data: pharmacy, error } = await supabase.from("pharmacies").insert({
      name: name.trim(), neighborhood, address: address.trim(), whatsapp_number: whatsapp.replace(/\D/g, ""),
      open_time: openTime, close_time: closeTime, partner_token: partnerToken,
    }).select("id").single();

    if (error || !pharmacy) {
      setMessage(`Could not add pharmacy: ${error?.message ?? "No pharmacy record returned."}`);
      setBusy(false);
      return;
    }

    if (seed) {
      const { data: knownMedicines } = await supabase.from("medicines").select("id, brand_name, name");
      const medicineIds: string[] = [];
      for (const medicine of seedMedicines) {
        const match = knownMedicines?.find((row: any) => (row.brand_name ?? row.name)?.toLowerCase() === medicine.brand_name.toLowerCase());
        if (match) { medicineIds.push(match.id); continue; }
        const { data: added } = await supabase.from("medicines").insert(medicine).select("id").single();
        if (added?.id) medicineIds.push(added.id);
      }
      if (medicineIds.length) {
        const inventory = medicineIds.map((medicineId) => ({ pharmacy_id: pharmacy.id, medicine_id: medicineId, in_stock: false }));
        const { error: inventoryError } = await supabase.from("pharmacy_inventory").insert(inventory);
        if (inventoryError) setMessage(`Pharmacy created, but seed stock could not be added: ${inventoryError.message}`);
      }
    }

    const link = `${window.location.origin}/partner/${partnerToken}`;
    setPartnerLink(link);
    if (!message) setMessage("Pharmacy added successfully. Save the partner link for the pharmacist.");
    setBusy(false);
  }

  async function copyLink() {
    try { await navigator.clipboard.writeText(partnerLink); setMessage("Partner link copied."); }
    catch { setMessage("Copy failed. Select and copy the partner link below."); }
  }

  return <main className="min-h-screen bg-slate-950 px-4 py-10 text-slate-100 sm:px-6"><div className="mx-auto max-w-2xl">
    <header className="mb-8"><a href="/" className="text-sm font-bold">✳ Dawai<span className="text-emerald-400">Radar</span></a><p className="mt-8 text-xs font-semibold uppercase tracking-[.18em] text-emerald-400">Peshawar operations</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">Admin Quick-Add</h1><p className="mt-2 text-sm text-slate-400">Add a partner pharmacy and prepare its counter stock list.</p></header>
    {!unlocked ? <form onSubmit={unlock} className="rounded-2xl border border-white/10 bg-slate-900 p-6"><label htmlFor="admin-pin" className="mb-2 block text-sm font-medium">Admin passcode</label><input id="admin-pin" type="password" value={pin} onChange={(event) => setPin(event.target.value)} autoComplete="current-password" required className="h-12 w-full rounded-xl border border-white/10 bg-slate-950 px-4 outline-none focus:border-emerald-400/60" /><button className="mt-4 h-12 w-full rounded-xl bg-emerald-400 font-semibold text-slate-950 hover:bg-emerald-300">Unlock admin panel</button>{message && <p role="alert" className="mt-3 text-sm text-rose-300">{message}</p>}<p className="mt-4 text-xs leading-5 text-slate-500">This is a simple client-side gate for quick setup. Restrict database writes with Supabase policies before public deployment.</p></form> : <form onSubmit={addPharmacy} className="space-y-5 rounded-2xl border border-white/10 bg-slate-900 p-6">
      <div><h2 className="text-lg font-semibold">New pharmacy</h2><p className="mt-1 text-xs text-slate-400">The partner token is generated automatically after saving.</p></div>
      <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm text-slate-300">Pharmacy name<input value={name} onChange={(e) => setName(e.target.value)} required className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-slate-950 px-3 outline-none focus:border-emerald-400/60" placeholder="e.g. City Care Pharmacy" /></label><label className="text-sm text-slate-300">Neighborhood<select value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-slate-950 px-3 outline-none focus:border-emerald-400/60">{neighborhoods.map((area) => <option key={area}>{area}</option>)}</select></label></div>
      <label className="block text-sm text-slate-300">Street address<input value={address} onChange={(e) => setAddress(e.target.value)} required className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-slate-950 px-3 outline-none focus:border-emerald-400/60" placeholder="Shop, street, landmark" /></label>
      <label className="block text-sm text-slate-300">WhatsApp number<input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} required type="tel" className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-slate-950 px-3 outline-none focus:border-emerald-400/60" placeholder="923001234567" /><span className="mt-1 block text-xs text-slate-500">Include country code, for example 92.</span></label>
      <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm text-slate-300">Opening time<input type="time" value={openTime} onChange={(e) => setOpenTime(e.target.value)} required className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-slate-950 px-3 outline-none focus:border-emerald-400/60" /></label><label className="text-sm text-slate-300">Closing time<input type="time" value={closeTime} onChange={(e) => setCloseTime(e.target.value)} required className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-slate-950 px-3 outline-none focus:border-emerald-400/60" /></label></div>
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-slate-950/70 p-4"><input type="checkbox" checked={seed} onChange={(e) => setSeed(e.target.checked)} className="mt-1 accent-emerald-400" /><span><span className="block text-sm font-medium">Seed 5 scarce medicines</span><span className="mt-1 block text-xs leading-5 text-slate-500">Add insulin, inhaler, antibiotic, and common chronic care items as out of stock.</span></span></label>
      <button disabled={busy} className="h-12 w-full rounded-xl bg-emerald-400 font-bold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-wait disabled:opacity-60">{busy ? "Saving pharmacy…" : "Add pharmacy"}</button>
      {message && <p role="status" className="text-sm text-slate-300">{message}</p>}
      {partnerLink && <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4"><p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">Pharmacist magic link</p><div className="mt-2 flex flex-col gap-3 sm:flex-row"><input readOnly value={partnerLink} className="min-w-0 flex-1 rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm text-slate-300" /><button type="button" onClick={() => void copyLink()} className="rounded-lg bg-emerald-400 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-emerald-300">Copy Partner Link</button></div></div>}
    </form>}
  </div></main>;
}
