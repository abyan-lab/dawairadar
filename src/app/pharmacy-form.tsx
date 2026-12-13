"use client";

import { useId, useState, type FormEvent } from "react";
import { cities, type City } from "./patient-copy";
import { useClinicalLanguage } from "./clinical";
import type { AdminPharmacy, StoreFields } from "./release";

type Props = {
  pharmacy?: AdminPharmacy;
  onSubmit: (values: StoreFields) => Promise<void>;
  label: string;
  founder?: boolean;
};

export function PharmacyForm({ pharmacy, onSubmit, label, founder }: Props) {
  const { language, tr } = useClinicalLanguage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const phoneHelp = useId();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(false);
    const fields = Object.fromEntries(new FormData(event.currentTarget)) as StoreFields;
    try { await onSubmit(fields); } catch { setError(true); } finally { setBusy(false); }
  }

  return <form className="space-y-4" onSubmit={submit}>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="clinical-label">{tr("Pharmacy name", "میڈیکل اسٹور کا نام")}<input className="clinical-input" name="name" defaultValue={pharmacy?.name} maxLength={100} required /></label>
      <label className="clinical-label">{tr("City", "شہر")}<select className="clinical-input" name="city" defaultValue={pharmacy?.city ?? "Peshawar"}>
        {(Object.keys(cities) as City[]).map((city) => <option key={city} value={city}>{language === "ur" ? cities[city] : city}</option>)}
      </select></label>
      <label className="clinical-label">{tr("Neighborhood", "علاقہ")}<input className="clinical-input" name="neighborhood" defaultValue={pharmacy?.neighborhood} maxLength={100} required /></label>
      <div>
        <label className="clinical-label">{tr("WhatsApp number", "واٹس ایپ نمبر")}<input className="clinical-input" name="whatsapp" type="tel" dir="ltr"
          placeholder="+92 300 1234567" maxLength={30} defaultValue={pharmacy?.whatsapp_number ?? ""} aria-describedby={phoneHelp} required /></label>
        <p id={phoneHelp} className="mt-1 text-sm text-slate-600">{tr("Patients can call or message this number to confirm stock before travelling.", "مریض روانگی سے پہلے اسٹاک کی تصدیق کے لیے اس نمبر پر فون یا پیغام کر سکتے ہیں۔")}</p>
      </div>
      <label className="clinical-label sm:col-span-2">{tr("Street address", "مکمل پتہ")}<input className="clinical-input" name="address" defaultValue={pharmacy?.address} maxLength={200} required /></label>
      <label className="clinical-label">{tr("Opening time", "کھلنے کا وقت")}<input className="clinical-input" name="openTime" type="time" defaultValue={pharmacy?.open_time?.slice(0, 5)} /></label>
      <label className="clinical-label">{tr("Closing time", "بند ہونے کا وقت")}<input className="clinical-input" name="closeTime" type="time" defaultValue={pharmacy?.close_time?.slice(0, 5)} /></label>
      {founder && <>
        <label className="clinical-label">{tr("Latitude", "عرض بلد")}<input className="clinical-input" type="number" step="any" min="-90" max="90" name="lat" defaultValue={pharmacy?.location_confirmed ? pharmacy.lat : undefined} /></label>
        <label className="clinical-label">{tr("Longitude", "طول بلد")}<input className="clinical-input" type="number" step="any" min="-180" max="180" name="lng" defaultValue={pharmacy?.location_confirmed ? pharmacy.lng : undefined} /></label>
      </>}
    </div>
    {founder && <p className="text-sm text-slate-600">{tr("Enter exact store coordinates to enable distance and Google Maps directions.", "فاصلہ اور گوگل میپس کی سمت دکھانے کے لیے اسٹور کے درست کوآرڈینیٹس درج کریں۔")}</p>}
    {error && <p role="alert" className="text-rose-800">{tr("Could not save. Check the number and enter both hours if known.", "محفوظ نہیں ہو سکا۔ نمبر چیک کریں اور اوقات معلوم ہوں تو دونوں درج کریں۔")}</p>}
    <button className="button button-primary" disabled={busy}>{busy ? tr("Saving…", "محفوظ ہو رہا ہے…") : label}</button>
  </form>;
}
