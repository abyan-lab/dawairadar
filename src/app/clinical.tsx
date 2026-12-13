"use client";

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, House, Mail, MessageCircle, Store, X } from "lucide-react";
import { DawaiRadarLogo } from "./dawairadar-logo";
import type { Language } from "./patient-copy";
import { drapIndex, founderEmail, launchStatus, serviceName, supportWhatsApp } from "./service-details";

const languageEvent = "dawairadar-language";
let currentLanguage: Language | null = null;

function subscribe(callback: () => void) {
  window.addEventListener(languageEvent, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(languageEvent, callback);
    window.removeEventListener("storage", callback);
  };
}

function readLanguage(): Language {
  try {
    const stored = window.localStorage.getItem("dawairadar-language");
    return stored === "en" || stored === "ur" ? stored : currentLanguage ?? "en";
  }
  catch { return currentLanguage ?? "en"; }
}

function setLanguage(language: Language) {
  currentLanguage = language;
  try { window.localStorage.setItem("dawairadar-language", language); } catch { /* In-memory fallback. */ }
  window.dispatchEvent(new Event(languageEvent));
}

export function useClinicalLanguage() {
  const language = useSyncExternalStore(subscribe, readLanguage, (): Language => "en");
  const dir = language === "ur" ? "rtl" : "ltr";
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = dir;
  }, [language, dir]);
  return { language, dir, tr: (english: string, urdu: string) => language === "ur" ? urdu : english };
}

export type Translate = ReturnType<typeof useClinicalLanguage>["tr"];

function Brand() {
  const { tr } = useClinicalLanguage();
  return <Link href="/" className="brand" dir="ltr" aria-label={tr("DawaiRadar home", "دوائی ریڈار کا مرکزی صفحہ")}>
    <DawaiRadarLogo size={34} />
    <span>Dawai<span className="text-[#047857]">Radar</span></span>
  </Link>;
}

export function ClinicalHeader({ partnerLink = false }: { partnerLink?: boolean }) {
  const { language, dir, tr } = useClinicalLanguage();
  return <header className="patient-header">
    <div className="patient-width flex min-h-18 flex-wrap items-center justify-between gap-x-3" dir="ltr">
      <Brand />
      <div className="language-toggle order-2">
        <button type="button" lang="en" aria-pressed={language === "en"} onClick={() => setLanguage("en")}>English</button>
        <button type="button" lang="ur" aria-pressed={language === "ur"} onClick={() => setLanguage("ur")}>اردو</button>
      </div>
      <nav dir={dir} aria-label={tr("Main navigation", "مرکزی مینو")} className="order-3 flex w-full flex-wrap items-center gap-x-4 sm:order-1 sm:ms-auto sm:w-auto">
        <Link href="/" aria-current={partnerLink ? "page" : undefined} className="nav-link">
          <House size={18} aria-hidden="true" />{tr("Home", "ہوم")}
        </Link>
        {partnerLink && <Link href="/partner" className="nav-link">
          <Store size={18} aria-hidden="true" />{tr("Pharmacist portal", "فارماسسٹ پورٹل")}
        </Link>}
      </nav>
    </div>
  </header>;
}

export function ServiceContact() {
  const { tr } = useClinicalLanguage();
  const whatsapp = supportWhatsApp();
  const linkClass = "flex min-h-12 w-fit items-center gap-2 font-semibold text-emerald-800 underline underline-offset-4";
  return <address className="not-italic">
    <p>{tr("Headquartered in Peshawar, Khyber Pakhtunkhwa, Pakistan", "مرکزی دفتر پشاور، خیبر پختونخوا، پاکستان")}</p>
    <p className="mt-1 font-semibold">{tr("Partner Onboarding & Support Desk", "پارٹنر رجسٹریشن اور سپورٹ ڈیسک")}</p>
    <a href={`mailto:${founderEmail}`} className={linkClass}>
      <Mail size={17} aria-hidden="true" /><bdi>{founderEmail}</bdi>
    </a>
    {whatsapp ? <a href={whatsapp} target="_blank" rel="noreferrer" className={linkClass}>
      <MessageCircle size={17} aria-hidden="true" />{tr("WhatsApp Partner Onboarding & Support", "واٹس ایپ پر پارٹنر رجسٹریشن اور سپورٹ")}
    </a> : <Link href="/partner" className={linkClass}>
      <Store size={17} aria-hidden="true" />{tr("Pharmacy onboarding", "میڈیکل اسٹور رجسٹریشن")}
    </Link>}
  </address>;
}

export function ClinicalFooter({ children }: { children?: ReactNode }) {
  const { language, tr } = useClinicalLanguage();
  return <footer className="clinical-footer">
    <div className="patient-width grid gap-4 py-5 text-sm text-slate-600 sm:grid-cols-2 sm:gap-6">
      <div>
        <Brand />
        <p className="mt-1 font-semibold text-slate-800">{serviceName[language]}</p>
        <p className="mt-1">{launchStatus[language]}</p>
      </div>
      <div className="pt-2"><ServiceContact /></div>
      {children && <div className="flex flex-wrap gap-2 sm:col-span-2">{children}</div>}
      <div className="border-t border-slate-200 pt-4 sm:col-span-2">
        <p>{tr("DRAP ceilings are reference prices for the exact pack when available. Pharmacy-reported stock and prices can change after verification. Confirm both with the pharmacy before travelling or paying.", "دستیاب ہونے پر سرکاری حد مخصوص پیک کی حوالہ قیمت ہے۔ اسٹور کی بتائی ہوئی دستیابی اور قیمت تصدیق کے بعد بدل سکتی ہے۔ روانگی یا ادائیگی سے پہلے اسٹور سے دونوں کی تصدیق کریں۔")}</p>
        <div className="flex flex-wrap gap-x-5">
          <Link href="/privacy" className="inline-flex min-h-12 items-center font-semibold text-emerald-800 underline underline-offset-4">{tr("Privacy", "رازداری")}</Link>
          <a href={drapIndex} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center font-semibold text-emerald-800 underline underline-offset-4">{tr("DRAP PharmaPrice Index", "سرکاری قیمتوں کی فہرست")}</a>
        </div>
      </div>
    </div>
  </footer>;
}

export function ClinicalShell({ children }: { children?: ReactNode }) {
  const { language, dir, tr } = useClinicalLanguage();
  return <main lang={language} dir={dir} className="patient-page">
    <ClinicalHeader />
    <div className="patient-width grow py-5 sm:py-7">
      <Link href="/" className="button button-outlined mb-5"><ArrowLeft className="rtl:rotate-180" size={18} aria-hidden="true" />{tr("Back to Home", "ہوم پر واپس جائیں")}</Link>
      {children}
    </div>
    <ClinicalFooter />
  </main>;
}

export function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { tr } = useClinicalLanguage();
  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);
  return <dialog ref={dialog} className="clinical-modal patient-card" aria-label={title} onClose={close}>
    <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-6">
      <h2 className="text-xl font-bold">{title}</h2>
      <button type="button" className="button button-outlined icon-button" aria-label={tr("Close", "بند کریں")} onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true" /></button>
    </div>
    <div className="p-4 sm:p-6">{children}</div>
  </dialog>;
}

export async function jsonRequest<T>(path: string, method: string, body?: unknown, pin?: string): Promise<T> {
  const response = await fetch(path, {
    method, cache: "no-store",
    headers: { ...(body === undefined ? {} : { "Content-Type": "application/json" }), ...(pin ? { "x-admin-pin": pin } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "Request failed.");
  return data as T;
}
