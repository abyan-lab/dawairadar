import type { Language } from "./patient-copy";
import type { ReviewTag } from "./release";

const labels: Record<ReviewTag, Record<Language, string>> = {
  stock_confirmed: { en: "Stock Confirmed", ur: "اسٹاک دستیاب تھا" },
  matched_drap: { en: "Matched DRAP Price", ur: "قیمت سرکاری حد کے مطابق تھی" },
  out_on_arrival: { en: "Out of Stock on Arrival", ur: "پہنچنے پر اسٹاک دستیاب نہیں تھا" },
};

export function reviewLabel(tag: ReviewTag, language: Language) {
  return labels[tag][language];
}
