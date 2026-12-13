import { ShieldCheck } from "lucide-react";
import { formatPkr, priceCheck, type Listing } from "./inventory";
import { copy, type Language } from "./patient-copy";

export function ListingAvailability({ item, language }: { item: Listing; language: Language }) {
  const t = copy[language];
  const confirm = language === "ur" ? "فون پر تصدیق کریں" : "Call to Confirm";
  return <span className={`pill ${item.inStock ? "pill-stock" : item.unreported ? "pill-neutral" : "pill-out"}`}>
    <span className="h-2 w-2 rounded-full bg-current" />{item.inStock ? t.inStock : item.unreported ? confirm : t.outOfStock}
  </span>;
}

export function ListingPrice({ item, language, demo }: { item: Listing; language: Language; demo?: boolean }) {
  const t = copy[language];
  const check = priceCheck(item);
  const badge = demo ? t.demoPrice : item.price === null ? t.priceMissing : check === "unknown" ? t.ceilingMissing : t[check];
  const style = demo || check === "unknown" ? "pill-neutral" : check === "within" ? "pill-stock" : "pill-out";
  return <div className="flex flex-wrap items-center justify-between gap-2">
    {(item.price !== null || !demo && item.medicine.mrp !== null) && <div>
      {item.price !== null && <>
        <p className="text-sm text-slate-600">{t.price}</p>
        <p className="text-lg font-bold"><bdi>PKR {formatPkr(item.price)}</bdi></p>
      </>}
      {!demo && item.medicine.mrp !== null && <p className="text-sm text-slate-600">{t.mrp} <bdi>PKR {formatPkr(item.medicine.mrp)}</bdi></p>}
    </div>}
    <span className={`pill ${style}`}>
      {check === "within" && !demo && <ShieldCheck size={16} aria-hidden="true" />}{badge}
    </span>
  </div>;
}
