"use client";

import { useRouter } from "next/navigation";
import { KeyRound, Store } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ClinicalShell, jsonRequest, useClinicalLanguage } from "../clinical";
import { PharmacyForm } from "../pharmacy-form";
import type { StoreFields } from "../release";

export default function PartnerHub() {
  const { tr } = useClinicalLanguage();
  const router = useRouter();
  const [submitted, setSubmitted] = useState(false);

  function openDashboard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = String(new FormData(event.currentTarget).get("token") ?? "").trim();
    if (token && token !== "." && token !== "..") router.push(`/partner/${encodeURIComponent(token)}`);
  }

  async function register(fields: StoreFields) {
    await jsonRequest("/api/partner/register", "POST", fields);
    setSubmitted(true);
  }

  return <ClinicalShell>
    <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">{tr("Pharmacist portal", "فارماسسٹ پورٹل")}</h1>
    <div className="mt-7 grid items-start gap-4 md:grid-cols-[.8fr_1.2fr]">
      <section className="patient-card p-5 sm:p-6">
        <h2 className="mb-4 flex items-center gap-2 text-xl font-bold"><KeyRound className="text-emerald-700" size={22} aria-hidden="true" />{tr("Open your store dashboard", "اپنے اسٹور کا ڈیش بورڈ کھولیں")}</h2>
        <form onSubmit={openDashboard} className="space-y-4">
          <label className="clinical-label">{tr("Partner Token / Code", "پارٹنر ٹوکن یا کوڈ")}
            <input className="clinical-input" name="token" dir="ltr" autoCapitalize="none" autoComplete="off" spellCheck={false} maxLength={200} required />
          </label>
          <button className="button button-primary">{tr("Open dashboard", "ڈیش بورڈ کھولیں")}</button>
        </form>
      </section>
      <section className="patient-card p-5 sm:p-6">
        <h2 className="mb-4 flex items-center gap-2 text-xl font-bold"><Store className="text-emerald-700" size={22} aria-hidden="true" />{tr("Register Your Pharmacy", "اپنا میڈیکل اسٹور رجسٹر کریں")}</h2>
        {submitted
          ? <p role="status" className="rounded-xl bg-emerald-50 p-4 font-semibold text-emerald-900">{tr("Application received. Your pharmacy is pending approval.", "درخواست موصول ہو گئی۔ آپ کے اسٹور کی منظوری زیر التوا ہے۔")}</p>
          : <PharmacyForm label={tr("Submit application", "درخواست بھیجیں")} onSubmit={register} />}
      </section>
    </div>
  </ClinicalShell>;
}
