"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import { Modal, jsonRequest, useClinicalLanguage } from "./clinical";
import { reviewTags, type ReviewTag } from "./release";
import { reviewLabel } from "./review-copy";

export type PendingPickup = { receipt: string; pharmacyId: string; pharmacyName: string; time: number };
export type FeedbackTarget = "app" | PendingPickup;
const pickupKey = "dawairadar-pickup-reviews";
let inMemory = "[]";

function readPickups() {
  try { return window.localStorage.getItem(pickupKey) ?? inMemory; } catch { return inMemory; }
}

function subscribe(callback: () => void) {
  window.addEventListener(pickupKey, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(pickupKey, callback);
    window.removeEventListener("storage", callback);
  };
}

function pending(raw: string): PendingPickup[] {
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.filter((entry) => entry && typeof entry.receipt === "string" && typeof entry.pharmacyName === "string"
      && typeof entry.pharmacyId === "string" && typeof entry.time === "number" && Date.now() - entry.time < 604_800_000);
  } catch { return []; }
}

function writePickups(items: PendingPickup[]) {
  inMemory = JSON.stringify(items);
  try { window.localStorage.setItem(pickupKey, inMemory); } catch { /* In-memory fallback. */ }
  window.dispatchEvent(new Event(pickupKey));
}

export function usePendingPickups() {
  return pending(useSyncExternalStore(subscribe, readPickups, () => "[]"));
}

export async function trackPickup(pharmacyId: string, pharmacyName: string) {
  const { receipt } = await jsonRequest<{ receipt: string }>("/api/patient", "POST", { action: "whatsapp_pickup", pharmacyId });
  writePickups([{ receipt, pharmacyId, pharmacyName, time: Date.now() }, ...pending(readPickups())].slice(0, 20));
}

export function PatientFeedback({ target, close }: { target: FeedbackTarget; close: () => void }) {
  const { tr, language } = useClinicalLanguage();
  const [tags, setTags] = useState<ReviewTag[]>([]);
  const [result, setResult] = useState<"saving" | "saved" | "error" | null>(null);
  const app = target === "app";
  const title = app ? tr("Leave App Feedback", "ایپ کے بارے میں رائے دیں") : tr("Rate Stock Accuracy", "اسٹاک کی درستگی پر رائے دیں");

  function changeTag(tag: ReviewTag) {
    setTags((selected) => selected.includes(tag) ? selected.filter((item) => item !== tag)
      : [...selected.filter((item) => !(tag === "stock_confirmed" && item === "out_on_arrival") && !(tag === "out_on_arrival" && item === "stock_confirmed")), tag]);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const rating = Number(fields.get("rating"));
    setResult("saving");
    try {
      await jsonRequest("/api/patient", "POST", app ? { action: "feedback", rating, message: fields.get("message") }
        : { action: "stock_review", rating, tags, receipt: target.receipt });
      if (!app) {
        writePickups(pending(readPickups()).filter((item) => item.receipt !== target.receipt));
        window.dispatchEvent(new Event("dawairadar-inventory-changed"));
      }
      setResult("saved");
    } catch { setResult("error"); }
  }

  return <Modal title={title} close={close}>
    {result === "saved" ? <p role="status" className="rounded-xl bg-emerald-50 p-4 font-semibold text-emerald-900">{tr("Thank you. Your feedback was received.", "شکریہ، آپ کی رائے موصول ہو گئی۔")}</p>
      : <form className="space-y-4" onSubmit={submit}>
        {!app && <p className="font-bold"><bdi>{target.pharmacyName}</bdi></p>}
        <label className="clinical-label">{tr("Rating", "درجہ بندی")}<select className="clinical-input" name="rating" defaultValue="" required>
          <option value="" disabled>{tr("Choose 1–5 stars", "۱ سے ۵ ستارے منتخب کریں")}</option>
          {[5, 4, 3, 2, 1].map((score) => <option key={score} value={score}>{score} ★</option>)}
        </select></label>
        {app ? <label className="clinical-label">{tr("Your feedback", "آپ کی رائے")}<textarea name="message" className="clinical-input" rows={4} maxLength={1000} required /></label>
          : <fieldset><legend className="mb-2 font-semibold">{tr("What happened at pickup?", "پک اَپ پر کیا ہوا؟")}</legend>
            <div className="flex flex-wrap gap-2">{reviewTags.map((tag) => <button key={tag} type="button" className="button button-outlined" aria-pressed={tags.includes(tag)} onClick={() => changeTag(tag)}>{reviewLabel(tag, language)}</button>)}</div>
          </fieldset>}
        {result === "error" && <p role="alert" className="text-rose-800">{tr("Could not submit your feedback. Please try again.", "رائے نہیں بھیجی جا سکی۔ دوبارہ کوشش کریں۔")}</p>}
        <button className="button button-primary" disabled={result === "saving" || (!app && !tags.length)}>{result === "saving" ? tr("Sending…", "بھیجی جا رہی ہے…") : tr("Submit feedback", "رائے بھیجیں")}</button>
      </form>}
  </Modal>;
}
