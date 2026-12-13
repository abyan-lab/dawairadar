"use client";

import { useState } from "react";
import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { Modal, useClinicalLanguage } from "../clinical";
import { cities, type City } from "../patient-copy";
import { PharmacyForm } from "../pharmacy-form";
import type { AdminPharmacy, StoreFields } from "../release";
import { adminRequest, useAdminData } from "./admin-tools";

const endpoint = "/api/admin/pharmacies";

export function PharmacyPanel({ pin }: { pin: string }) {
  const { language, tr } = useClinicalLanguage();
  const { data, error, refresh } = useAdminData<{ pharmacies: AdminPharmacy[] }>(endpoint, pin);
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("");
  const [editor, setEditor] = useState<AdminPharmacy | "new" | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<"copied" | "saved" | "failed" | "copyFailed" | null>(null);
  const [link, setLink] = useState("");
  const visible = data?.pharmacies.filter((pharmacy) => (!city || pharmacy.city === city)
    && `${pharmacy.name} ${pharmacy.neighborhood} ${pharmacy.address}`.toLowerCase().includes(query.trim().toLowerCase())) ?? [];

  async function update(method: string, fields: unknown) {
    setBusy(true);
    setNotice(null);
    try {
      await adminRequest(endpoint, pin, method, fields);
      setNotice("saved");
      await refresh();
    } catch {
      setNotice("failed");
      throw new Error("Pharmacy save failed");
    } finally { setBusy(false); }
  }

  async function save(fields: StoreFields) {
    if (editor === "new") await update("POST", fields);
    else if (editor) await update("PATCH", { action: "edit", id: editor.id, ...fields });
    setEditor(null);
  }

  function action(method: string, fields: unknown) {
    void update(method, fields).catch(() => {});
  }

  async function copyLink(token: string) {
    const url = `${window.location.origin}/partner/${encodeURIComponent(token)}`;
    try {
      await navigator.clipboard.writeText(url);
      setNotice("copied");
    } catch {
      setLink(url);
      setNotice("copyFailed");
    }
  }

  const notices = {
    copied: tr("Partner link copied.", "پارٹنر لنک کاپی ہو گیا۔"),
    saved: tr("Pharmacy updated.", "اسٹور کی معلومات محفوظ ہو گئیں۔"),
    failed: tr("The pharmacy change could not be saved.", "اسٹور کی تبدیلی محفوظ نہیں ہو سکی۔"),
    copyFailed: tr("Select and copy the link below.", "نیچے دیا گیا لنک منتخب کر کے کاپی کریں۔"),
  };

  return <section aria-labelledby="pharmacies-title">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <h2 id="pharmacies-title" className="text-2xl font-bold">{tr("Pharmacies Manager", "میڈیکل اسٹورز کا انتظام")}</h2>
      <button type="button" className="button button-primary" onClick={() => setEditor("new")}><Plus size={19} aria-hidden="true" />{tr("Add Pharmacy", "اسٹور شامل کریں")}</button>
    </div>
    <div className="patient-card p-4">
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <label className="clinical-label">{tr("Search pharmacies", "اسٹور تلاش کریں")}<input type="search" className="clinical-input" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
        <label className="clinical-label">{tr("City", "شہر")}<select className="clinical-input" value={city} onChange={(e) => setCity(e.target.value)}>
          <option value="">{tr("All cities", "تمام شہر")}</option>
          {(Object.keys(cities) as City[]).map((name) => <option key={name} value={name}>{language === "ur" ? cities[name] : name}</option>)}
        </select></label>
      </div>
      {error && <p role="alert" className="mt-3 text-rose-800">{tr("Could not load pharmacies.", "اسٹورز لوڈ نہیں ہو سکے۔")}</p>}
      {notice && <p role="status" className="mt-3 font-semibold">{notices[notice]}</p>}
      {notice === "copyFailed" && <input className="clinical-input mt-2" aria-label={tr("Partner magic link", "پارٹنر لنک")} value={link} dir="ltr" readOnly onFocus={(e) => e.target.select()} />}
      <ul className="mt-4 divide-y divide-slate-200">{visible.map((pharmacy) => <li key={pharmacy.id} className="py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><bdi className="block text-lg font-bold">{pharmacy.name}</bdi><p className="text-slate-600"><bdi>{pharmacy.neighborhood}</bdi> · {language === "ur" ? cities[pharmacy.city as City] ?? pharmacy.city : pharmacy.city}</p></div>
          <span className={`pill ${pharmacy.status === "active" ? "pill-stock" : "pill-neutral"}`}>{pharmacy.status === "active" ? tr("Active", "فعال") : tr("Pending", "زیر التوا")}</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {pharmacy.partner_token && <button type="button" className="button button-outlined" onClick={() => { if (pharmacy.partner_token) void copyLink(pharmacy.partner_token); }}>
            <Copy size={17} aria-hidden="true" />{tr("Copy Partner Magic Link", "پارٹنر لنک کاپی کریں")}
          </button>}
          {pharmacy.status === "pending" && <button type="button" className="button button-add" disabled={busy} onClick={() => action("PATCH", { id: pharmacy.id, action: "approve" })}>{tr("Approve Pending", "درخواست منظور کریں")}</button>}
          <button type="button" className="button button-outlined" aria-pressed={pharmacy.is_verified} disabled={busy} onClick={() => action("PATCH", { id: pharmacy.id, action: "license", verified: !pharmacy.is_verified })}>
            {tr("Verified License", "تصدیق شدہ لائسنس")} · {pharmacy.is_verified ? tr("Yes", "ہاں") : tr("No", "نہیں")}
          </button>
          <button type="button" className="button button-outlined" onClick={() => setEditor(pharmacy)}><Pencil size={17} aria-hidden="true" />{tr("Edit", "ترمیم")}</button>
          <button type="button" className="button button-outlined !text-rose-800" disabled={busy}
            onClick={() => { if (window.confirm(tr("Permanently delete this pharmacy and its inventory?", "اس اسٹور اور اس کے اسٹاک کو مستقل حذف کریں؟"))) action("DELETE", { id: pharmacy.id }); }}>
            <Trash2 size={17} aria-hidden="true" />{tr("Delete Pharmacy", "اسٹور حذف کریں")}
          </button>
        </div>
      </li>)}</ul>
      {visible.length === 0 && !error && <p className="text-slate-600">{data ? tr("No matching pharmacies.", "کوئی اسٹور نہیں ملا۔") : tr("Loading pharmacies…", "اسٹورز لوڈ ہو رہے ہیں…")}</p>}
    </div>
    {editor && <Modal title={editor === "new" ? tr("Add Pharmacy", "اسٹور شامل کریں") : tr("Edit Pharmacy", "اسٹور کی معلومات میں ترمیم")} close={() => setEditor(null)}>
      <PharmacyForm founder pharmacy={editor === "new" ? undefined : editor} label={tr("Save pharmacy", "محفوظ کریں")} onSubmit={save} />
    </Modal>}
  </section>;
}
