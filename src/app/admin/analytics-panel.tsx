"use client";

import { CalendarCheck, MessageCircle, Search, Store } from "lucide-react";
import { useClinicalLanguage } from "../clinical";
import { useAdminData } from "./admin-tools";

type Stats = { pharmacies: number; synced: number; searches: number; pickups: number; demand: { query: string; count: number }[] };

export function AnalyticsPanel({ pin }: { pin: string }) {
  const { language, tr } = useClinicalLanguage();
  const { data, error, refresh } = useAdminData<Stats>("/api/admin/analytics", pin, 10_000);
  const format = new Intl.NumberFormat(language === "ur" ? "ur-PK" : "en-PK").format;
  const cards = [
    [tr("Active pharmacies", "فعال میڈیکل اسٹورز"), data?.pharmacies, Store],
    [tr("Synced in the last 7 days", "گزشتہ ۷ دن میں اسٹاک کی تصدیق"), data?.synced, CalendarCheck],
    [tr("Total searches", "کل تلاشیں"), data?.searches, Search],
    [tr("WhatsApp stock inquiry clicks", "اسٹاک پوچھنے کے واٹس ایپ کلکس"), data?.pickups, MessageCircle],
  ] as const;

  return <section aria-labelledby="kpi-title">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h2 id="kpi-title" className="text-2xl font-bold">{tr("Live KPIs & Analytics", "تازہ اعداد و شمار")}</h2>
      <button type="button" className="button button-outlined" onClick={() => void refresh()}>{tr("Refresh", "تازہ کریں")}</button>
    </div>
    {error && <p role="status" className="mb-3 text-rose-800">{tr("Could not refresh analytics.", "اعداد و شمار تازہ نہیں ہو سکے۔")}</p>}
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">{cards.map(([label, value, Icon]) => (
      <div key={label} className="patient-card p-4">
        <Icon className="mb-3 text-emerald-700" size={22} aria-hidden="true" />
        <dt className="font-semibold text-slate-600">{label}</dt><dd className="mt-1 text-3xl font-bold">{value == null ? "—" : format(value)}</dd>
      </div>
    ))}</dl>
    <div className="patient-card mt-4 p-4 sm:p-5">
      <h3 className="text-xl font-bold">{tr("Top unmet-demand searches", "سب سے زیادہ مانگی گئی غیر دستیاب ادویات")}</h3>
      {!data ? <p className="mt-2 text-slate-600">{tr("Loading demand…", "درخواستیں لوڈ ہو رہی ہیں…")}</p>
        : data.demand.length ? <ol className="mt-3 divide-y divide-slate-200">{data.demand.map(({ query, count }) => <li key={query} className="flex items-center justify-between gap-3 py-3"><bdi>{query}</bdi><span className="pill pill-stock">{format(count)}</span></li>)}</ol>
          : <p className="mt-2 text-slate-600">{tr("No medicine requests yet.", "ابھی دوا کی کوئی درخواست نہیں۔")}</p>}
    </div>
  </section>;
}
