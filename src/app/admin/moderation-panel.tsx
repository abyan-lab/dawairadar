"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useClinicalLanguage } from "../clinical";
import { cityKey, expansionCityLabel, requestCityName } from "../city-requests";
import type { ReviewTag } from "../release";
import { reviewLabel } from "../review-copy";
import { adminRequest, useAdminData } from "./admin-tools";

type Pharmacy = { name: string };
type Reports = {
  reviews: { id: string; rating: number; tags: ReviewTag[]; created_at: string; pharmacies: Pharmacy | Pharmacy[] | null }[];
  feedback: { id: string; rating: number; message: string; created_at: string }[];
  cities: { id: string; city: string; requested_at: string }[];
};
const endpoint = "/api/admin/moderation";

export function ModerationPanel({ pin }: { pin: string }) {
  const { language, tr } = useClinicalLanguage();
  const { data, error, refresh } = useAdminData<Reports>(endpoint, pin);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const date = new Intl.DateTimeFormat(language === "ur" ? "ur-PK" : "en-PK", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi",
  }).format;
  const groups = new Map<string, { city: string; votes: Reports["cities"] }>();
  for (const vote of data?.cities ?? []) {
    const city = requestCityName(vote.city) ?? vote.city.trim();
    const key = cityKey(city);
    const group = groups.get(key) ?? { city, votes: [] };
    group.votes.push(vote);
    groups.set(key, group);
  }
  const ranked = Array.from(groups.values()).sort((a, b) => b.votes.length - a.votes.length || a.city.localeCompare(b.city));
  async function remove(kind: keyof Reports, id: string) {
    if (!window.confirm(tr("Permanently delete this submission?", "اس اندراج کو مستقل حذف کریں؟"))) return;
    setBusy(true);
    setFailed(false);
    try { await adminRequest(endpoint, pin, "DELETE", { kind, id }); await refresh(); }
    catch { setFailed(true); }
    finally { setBusy(false); }
  }

  const sections = [
    { key: "reviews", label: tr("Stock-accuracy reports", "اسٹاک کی درستگی کی رپورٹس"), rows: data?.reviews.map((row) => ({
      id: row.id, time: row.created_at, title: (Array.isArray(row.pharmacies) ? row.pharmacies[0]?.name : row.pharmacies?.name) ?? tr("Pharmacy", "میڈیکل اسٹور"),
      tags: row.tags.map((tag) => reviewLabel(tag, language)), rating: row.rating, message: null,
    })) },
    { key: "feedback", label: tr("App feedback", "ایپ کے بارے میں رائے"), rows: data?.feedback.map((row) => ({
      id: row.id, time: row.created_at, title: tr("DawaiRadar review", "دوائی ریڈار کے بارے میں رائے"), tags: [], rating: row.rating, message: row.message,
    })) },
  ] as const;

  return <section aria-labelledby="moderation-title">
    <h2 id="moderation-title" className="mb-4 text-2xl font-bold">{tr("Reviews & City Requests Moderation", "آراء اور شہروں کی درخواستوں کا جائزہ")}</h2>
    {(error || failed) && <p role="alert" className="mb-3 text-rose-800">{failed ? tr("Could not delete the submission.", "اندراج حذف نہیں ہو سکا۔") : tr("Could not load submissions.", "اندراجات لوڈ نہیں ہو سکے۔")}</p>}
    <div className="grid gap-4 md:grid-cols-3">{sections.map(({ key, label, rows }) => <section className="patient-card min-w-0 p-4" key={key}>
      <h3 className="text-lg font-bold">{label}</h3>
      {rows?.length ? <ul className="mt-2 divide-y divide-slate-200">{rows.map((row) => <li className="space-y-2 py-3" key={row.id}>
        <p className="font-semibold"><bdi>{row.title}</bdi><span> · {row.rating} ★</span></p>
        <p className="text-sm text-slate-600">{date(new Date(row.time))}</p>
        {row.message && <p className="break-words"><bdi>{row.message}</bdi></p>}
        {row.tags.length > 0 && <div className="flex flex-wrap gap-1">{row.tags.map((tag) => <span key={tag} className="pill pill-neutral">{tag}</span>)}</div>}
        <button type="button" className="button button-outlined !text-rose-800" disabled={busy} onClick={() => void remove(key, row.id)}><Trash2 size={16} aria-hidden="true" />{tr("Delete Spam", "اسپیم حذف کریں")}</button>
      </li>)}</ul> : <p className="mt-2 text-sm text-slate-600">{data ? tr("No submissions.", "کوئی اندراج نہیں۔") : tr("Loading…", "لوڈ ہو رہا ہے…")}</p>}
    </section>)}
      <section className="patient-card min-w-0 p-4" aria-labelledby="city-demand-title">
        <h3 id="city-demand-title" className="text-lg font-bold">{tr("City request votes", "شہروں کے لیے ووٹ")}</h3>
        {ranked.length ? <ul className="mt-2 divide-y divide-slate-200">
          {ranked.map(({ city, votes }) => <li key={cityKey(city)} className="py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <bdi className="font-semibold">{expansionCityLabel(city, language)}</bdi>
              <span className="pill pill-stock">{tr(`${votes.length} patient request${votes.length === 1 ? "" : "s"}`, `${votes.length} مریضوں کی درخواستیں`)}</span>
            </div>
            <details className="mt-2">
              <summary className="w-fit cursor-pointer py-2 font-semibold text-rose-800 underline underline-offset-4">{tr("Clear spam", "اسپیم صاف کریں")}</summary>
              <ul className="space-y-2">
                {votes.map((vote) => <li key={vote.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 p-2">
                  <time className="text-sm text-slate-600" dateTime={vote.requested_at}>{date(new Date(vote.requested_at))}</time>
                  <button type="button" className="button button-outlined !text-rose-800" disabled={busy} onClick={() => void remove("cities", vote.id)}>
                    <Trash2 size={16} aria-hidden="true" />{tr("Delete vote", "ووٹ حذف کریں")}
                  </button>
                </li>)}
              </ul>
            </details>
          </li>)}
        </ul> : <p className="mt-2 text-sm text-slate-600">{data ? tr("No city requests.", "کسی شہر کی درخواست موصول نہیں ہوئی۔") : tr("Loading…", "لوڈ ہو رہا ہے…")}</p>}
      </section>
    </div>
  </section>;
}
