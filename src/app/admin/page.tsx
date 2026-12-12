"use client";

import { FormEvent, useState } from "react";

const neighborhoods = ["Dabgari Gardens", "Hayatabad", "University Road", "Saddar"];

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

  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await fetch("/api/admin/pharmacies", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "verify", pin }) });
      const result = await response.json();
      if (!response.ok) { setMessage(result.error ?? "That passcode is not correct."); return; }
      setUnlocked(true);
      setMessage("");
    } catch { setMessage("Could not reach the server. Please try again."); }
    finally { setBusy(false); }
  }

  async function addPharmacy(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setPartnerLink("");
    setBusy(true);
    try {
      const response = await fetch("/api/admin/pharmacies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin, name, neighborhood, address, whatsapp: whatsapp.replace(/\D/g, ""), openTime, closeTime, seed }),
      });
      const result = await response.json();
      if (!response.ok) { setMessage(result.error ?? "Could not add pharmacy."); return; }
      setPartnerLink(`${window.location.origin}/partner/${result.partnerToken}`);
      setMessage(result.warning ?? "Pharmacy added successfully. Save the partner link for the pharmacist.");
    } catch { setMessage("Could not reach the server. Please try again."); }
    finally { setBusy(false); }
  }

  async function copyLink() {
    try { await navigator.clipboard.writeText(partnerLink); setMessage("Partner link copied."); }
    catch { setMessage("Copy failed. Select and copy the partner link below."); }
  }

  return <main className="min-h-screen bg-slate-950 px-4 py-10 text-slate-100 sm:px-6"><div className="mx-auto max-w-2xl">
    <header className="mb-8"><a href="/" className="text-sm font-bold">✳ Dawai<span className="text-emerald-400">Radar</span></a><p className="mt-8 text-xs font-semibold uppercase tracking-[.18em] text-emerald-400">Peshawar operations</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">Admin Quick-Add</h1><p className="mt-2 text-sm text-slate-400">Add a partner pharmacy and prepare its counter stock list.</p></header>
    {!unlocked ? <form onSubmit={unlock} className="rounded-2xl border border-white/10 bg-slate-900 p-6"><label htmlFor="admin-pin" className="mb-2 block text-sm font-medium">Admin passcode</label><input id="admin-pin" type="password" value={pin} onChange={(event) => setPin(event.target.value)} autoComplete="current-password" required className="h-12 w-full rounded-xl border border-white/10 bg-slate-950 px-4 outline-none focus:border-emerald-400/60" /><button disabled={busy} className="mt-4 h-12 w-full rounded-xl bg-emerald-400 font-semibold text-slate-950 hover:bg-emerald-300">{busy ? "Checking…" : "Unlock admin panel"}</button>{message && <p role="alert" className="mt-3 text-sm text-rose-300">{message}</p>}<p className="mt-4 text-xs leading-5 text-slate-500">Your passcode is checked by the server.</p></form> : <form onSubmit={addPharmacy} className="space-y-5 rounded-2xl border border-white/10 bg-slate-900 p-6">
      <div><h2 className="text-lg font-semibold">New pharmacy</h2><p className="mt-1 text-xs text-slate-400">The partner token is generated automatically after saving.</p></div>
      <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm text-slate-300">Pharmacy name<input value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-slate-950 px-3 outline-none focus:border-emerald-400/60" placeholder="e.g. City Care Pharmacy" /></label><label className="text-sm text-slate-300">Neighborhood<select value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-slate-950 px-3 outline-none focus:border-emerald-400/60">{neighborhoods.map((area) => <option key={area}>{area}</option>)}</select></label></div>
      <label className="block text-sm text-slate-300">Street address<input value={address} onChange={(e) => setAddress(e.target.value)} required maxLength={200} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-slate-950 px-3 outline-none focus:border-emerald-400/60" placeholder="Shop, street, landmark" /></label>
      <label className="block text-sm text-slate-300">WhatsApp number<input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} required type="tel" className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-slate-950 px-3 outline-none focus:border-emerald-400/60" placeholder="923001234567" /><span className="mt-1 block text-xs text-slate-500">Include country code, for example 92.</span></label>
      <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm text-slate-300">Opening time<input type="time" value={openTime} onChange={(e) => setOpenTime(e.target.value)} required className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-slate-950 px-3 outline-none focus:border-emerald-400/60" /></label><label className="text-sm text-slate-300">Closing time<input type="time" value={closeTime} onChange={(e) => setCloseTime(e.target.value)} required className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-slate-950 px-3 outline-none focus:border-emerald-400/60" /></label></div>
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-slate-950/70 p-4"><input type="checkbox" checked={seed} onChange={(e) => setSeed(e.target.checked)} className="mt-1 accent-emerald-400" /><span><span className="block text-sm font-medium">Seed default medicines</span><span className="mt-1 block text-xs leading-5 text-slate-500">Add matching medicines as out of stock.</span></span></label>
      <button disabled={busy} className="h-12 w-full rounded-xl bg-emerald-400 font-bold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-wait disabled:opacity-60">{busy ? "Saving pharmacy…" : "Add pharmacy"}</button>
      {message && <p role="status" className="text-sm text-slate-300">{message}</p>}
      {partnerLink && <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4"><p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">Pharmacist magic link</p><div className="mt-2 flex flex-col gap-3 sm:flex-row"><input readOnly value={partnerLink} className="min-w-0 flex-1 rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm text-slate-300" /><button type="button" onClick={() => void copyLink()} className="rounded-lg bg-emerald-400 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-emerald-300">Copy Partner Link</button></div></div>}
    </form>}
  </div></main>;
}
