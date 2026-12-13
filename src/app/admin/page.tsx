"use client";

import { Activity, BookOpen, MessagesSquare, Store } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ClinicalShell, jsonRequest, useClinicalLanguage } from "../clinical";
import { AnalyticsPanel } from "./analytics-panel";
import { CatalogPanel } from "./catalog-panel";
import { ModerationPanel } from "./moderation-panel";
import { PharmacyPanel } from "./pharmacy-panel";

export default function AdminPage() {
  const { tr } = useClinicalLanguage();
  const [pin, setPin] = useState<string | null>(null);
  const [tab, setTab] = useState(0);
  const [checking, setChecking] = useState(false);
  const [failed, setFailed] = useState(false);
  const tabs = [
    [tr("Analytics", "اعداد و شمار"), Activity, AnalyticsPanel],
    [tr("Pharmacies", "میڈیکل اسٹورز"), Store, PharmacyPanel],
    [tr("Medicine Catalog", "ادویات کا کیٹلاگ"), BookOpen, CatalogPanel],
    [tr("Reviews & Requests", "آراء اور درخواستیں"), MessagesSquare, ModerationPanel],
  ] as const;
  const Panel = tabs[tab][2];

  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("pin") ?? "");
    setChecking(true);
    setFailed(false);
    try {
      await jsonRequest("/api/admin/pharmacies", "POST", { action: "verify", pin: value });
      setPin(value);
    } catch { setFailed(true); }
    finally { setChecking(false); }
  }

  return <ClinicalShell>
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">{tr("Founder Admin Command Center", "بانی کا انتظامی مرکز")}</h1>
      {pin && <button type="button" className="button button-outlined" onClick={() => { setPin(null); setTab(0); }}>{tr("Lock admin", "انتظامی مرکز لاک کریں")}</button>}
    </div>
    {!pin ? <form onSubmit={unlock} className="patient-card max-w-lg space-y-4 p-5 sm:p-6">
      <label className="clinical-label">{tr("Admin passcode", "انتظامی پاس کوڈ")}
        <input name="pin" type="password" className="clinical-input" maxLength={200} autoComplete="current-password" required />
      </label>
      {failed && <p role="alert" className="text-rose-800">{tr("Could not verify the passcode.", "پاس کوڈ کی تصدیق نہیں ہو سکی۔")}</p>}
      <button className="button button-primary" disabled={checking}>{checking ? tr("Checking…", "تصدیق ہو رہی ہے…") : tr("Unlock Command Center", "انتظامی مرکز کھولیں")}</button>
    </form> : <>
      <nav aria-label={tr("Command Center sections", "انتظامی مرکز کے حصے")} className="mb-6 grid grid-cols-2 gap-2 lg:grid-cols-4">
        {tabs.map(([label, Icon], index) => <button key={index} type="button" aria-pressed={index === tab} className="button button-outlined" onClick={() => setTab(index)}>
          <Icon size={18} aria-hidden="true" />{label}
        </button>)}
      </nav>
      <Panel pin={pin} />
    </>}
  </ClinicalShell>;
}
