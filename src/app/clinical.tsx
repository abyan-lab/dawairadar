"use client";

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { Cross, Store, X } from "lucide-react";
import type { Language } from "./patient-copy";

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

export function ClinicalHeader({ partnerLink = false }: { partnerLink?: boolean }) {
  const { language, dir, tr } = useClinicalLanguage();
  return <header className="patient-header">
    <div className="patient-width flex min-h-18 flex-wrap items-center justify-between gap-x-3" dir="ltr">
      <Link href="/" className="brand" aria-label={tr("DawaiRadar home", "دوائی ریڈار کا مرکزی صفحہ")}>
        <span className="brand-mark"><Cross size={21} strokeWidth={2.6} aria-hidden="true" /></span>
        <span>Dawai<span className="text-emerald-700">Radar</span></span>
      </Link>
      <div className="language-toggle order-2">
        <button type="button" lang="en" aria-pressed={language === "en"} onClick={() => setLanguage("en")}>English</button>
        <button type="button" lang="ur" aria-pressed={language === "ur"} onClick={() => setLanguage("ur")}>اردو</button>
      </div>
      {partnerLink && <Link href="/partner" dir={dir} className="order-3 inline-flex min-h-12 w-full items-center gap-2 font-semibold text-slate-600 hover:text-emerald-800 sm:order-1 sm:ms-auto sm:w-auto">
        <Store size={18} aria-hidden="true" />{tr("Pharmacist portal", "فارماسسٹ پورٹل")}
      </Link>}
    </div>
  </header>;
}

export function ClinicalShell({ children }: { children?: ReactNode }) {
  const { language, dir } = useClinicalLanguage();
  return <main lang={language} dir={dir} className="patient-page"><ClinicalHeader /><div className="patient-width py-7 sm:py-10">{children}</div></main>;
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
