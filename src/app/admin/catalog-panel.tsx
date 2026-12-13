"use client";

import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { Modal, useClinicalLanguage } from "../clinical";
import { formatPkr } from "../inventory";
import { MedicinePhoto } from "../medicine-photo";
import type { CatalogMedicine } from "../release";
import { adminRequest, useAdminData } from "./admin-tools";

const endpoint = "/api/admin/medicines";

function CatalogForm({ medicine, onSave }: { medicine?: CatalogMedicine; onSave: (fields: Record<string, unknown>) => Promise<void> }) {
  const { tr } = useClinicalLanguage();
  const [image, setImage] = useState(medicine?.image_url ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError(false);
    try { await onSave({ ...fields, drap_max_price: fields.drap_max_price === "" ? null : Number(fields.drap_max_price) }); }
    catch { setError(true); }
    finally { setBusy(false); }
  }
  return <form className="space-y-4" onSubmit={submit}>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="clinical-label">{tr("Brand name", "برانڈ کا نام")}<input className="clinical-input" name="brand_name" maxLength={140} defaultValue={medicine?.brand_name} required /></label>
      <label className="clinical-label">{tr("Generic name and strength", "جینیرک نام اور طاقت")}<input className="clinical-input" name="generic_name" maxLength={180} defaultValue={medicine?.generic_formula} required /></label>
      <label className="clinical-label">{tr("Urdu name", "اردو نام")}<input className="clinical-input" dir="rtl" name="name_ur" maxLength={140} defaultValue={medicine?.name_ur ?? ""} /></label>
      <label className="clinical-label">{tr("Pack size", "پیک کا سائز")}<input className="clinical-input" name="pack_size" maxLength={80} defaultValue={medicine?.pack_size} required /></label>
      <label className="clinical-label">{tr("Category", "دوا کی قسم")}<input className="clinical-input" name="category" list="catalog-categories" maxLength={70} defaultValue={medicine?.category} required /></label>
      <datalist id="catalog-categories">{["Pain relief", "Antibiotic", "Gastrointestinal", "Diabetes", "Pediatric", "Respiratory"].map((category) => <option key={category} value={category} />)}</datalist>
      <label className="clinical-label">{tr("DRAP maximum price (PKR)", "سرکاری زیادہ سے زیادہ قیمت (روپے)")}<input className="clinical-input" name="drap_max_price" type="number" min="0" max="99999999.99" step=".01" defaultValue={medicine?.drap_mrp_pkr ?? ""} /></label>
      <label className="clinical-label sm:col-span-2">{tr("Medicine pack photo URL (HTTPS)", "دوا کے پیک کی تصویر کا HTTPS لنک")}<input className="clinical-input" name="image_url" type="url" dir="ltr" maxLength={2048} value={image} onChange={(e) => setImage(e.target.value)} /></label>
    </div>
    <MedicinePhoto src={image.trim()} alt={tr("Pack photo preview", "پیک کی تصویر کا پیش منظر")} large />
    {error && <p role="alert" className="text-rose-800">{tr("Could not save. Check the brand, pack, price, and HTTPS photo URL.", "محفوظ نہیں ہو سکا۔ برانڈ، پیک، قیمت اور تصویر کا لنک چیک کریں۔")}</p>}
    <button className="button button-primary" disabled={busy}>{busy ? tr("Saving…", "محفوظ ہو رہا ہے…") : tr("Save medicine", "دوا محفوظ کریں")}</button>
  </form>;
}

export function CatalogPanel({ pin }: { pin: string }) {
  const { tr } = useClinicalLanguage();
  const { data, error, refresh } = useAdminData<{ medicines: CatalogMedicine[] }>(endpoint, pin);
  const [editor, setEditor] = useState<CatalogMedicine | "new" | null>(null);
  const [query, setQuery] = useState("");
  const visible = data?.medicines.filter((medicine) => `${medicine.brand_name} ${medicine.generic_formula} ${medicine.name_ur ?? ""}`.toLowerCase().includes(query.trim().toLowerCase())) ?? [];

  async function save(fields: Record<string, unknown>) {
    const existing = editor && editor !== "new" ? editor : null;
    await adminRequest(endpoint, pin, existing ? "PATCH" : "POST", { ...fields, id: existing?.id });
    setEditor(null);
    await refresh();
  }

  return <section aria-labelledby="catalog-title">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <h2 id="catalog-title" className="text-2xl font-bold">{tr("Master Medicine & Photo Catalog", "ادویات اور تصاویر کا کیٹلاگ")}</h2>
      <button type="button" className="button button-primary" onClick={() => setEditor("new")}><Plus size={19} aria-hidden="true" />{tr("Add Medicine", "دوا شامل کریں")}</button>
    </div>
    <div className="patient-card p-4">
      <label className="clinical-label">{tr("Search catalog", "کیٹلاگ میں تلاش کریں")}<input type="search" className="clinical-input" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
      {error && <p role="alert" className="mt-3 text-rose-800">{tr("Could not load medicines.", "ادویات لوڈ نہیں ہو سکیں۔")}</p>}
      <ul className="mt-3 divide-y divide-slate-200">{visible.map((medicine) => <li key={medicine.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
        <div className="flex items-center gap-3"><MedicinePhoto src={medicine.image_url} alt="" pack={medicine.pack_size}
          description={`${medicine.brand_name} ${medicine.generic_formula}`} /><div>
          <bdi className="block font-bold">{medicine.brand_name}{medicine.name_ur ? ` · ${medicine.name_ur}` : ""}</bdi>
          <bdi className="block text-sm text-slate-600">{medicine.generic_formula} · {medicine.pack_size}</bdi>
          {medicine.drap_mrp_pkr !== null && <bdi className="text-sm text-slate-600">PKR {formatPkr(medicine.drap_mrp_pkr)}</bdi>}
        </div></div>
        <button type="button" className="button button-outlined" onClick={() => setEditor(medicine)}>{tr("Edit", "ترمیم")}</button>
      </li>)}</ul>
      {visible.length === 0 && !error && <p className="text-slate-600">{data ? tr("No matching medicines.", "کوئی دوا نہیں ملی۔") : tr("Loading catalog…", "کیٹلاگ لوڈ ہو رہا ہے…")}</p>}
    </div>
    {editor && <Modal title={editor === "new" ? tr("Add Medicine", "دوا شامل کریں") : tr("Edit Medicine", "دوا میں ترمیم")} close={() => setEditor(null)}>
      <CatalogForm medicine={editor === "new" ? undefined : editor} onSave={save} />
    </Modal>}
  </section>;
}
