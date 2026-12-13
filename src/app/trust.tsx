"use client";

import { Clock3, ShieldCheck } from "lucide-react";
import { useSyncExternalStore } from "react";
import type { Language } from "./patient-copy";

function subscribe(callback: () => void) {
  const interval = window.setInterval(callback, 15_000);
  return () => window.clearInterval(interval);
}

export function useStockClock() {
  return useSyncExternalStore(subscribe, () => Math.floor(Date.now() / 15_000) * 15_000, () => null);
}

const karachiTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Karachi", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

export function pakistanMinutes(now: number | null) {
  if (now === null) return null;
  const [hour, minute] = karachiTime.format(now).split(":").map(Number);
  return hour * 60 + minute;
}

export function StockTrust({ synced, now, language, freshnessOnly = false }: {
  synced: string | null; now: number | null; language: Language; freshnessOnly?: boolean;
}) {
  if (now === null) return null;
  const timestamp = synced === null ? NaN : Date.parse(synced);
  const hours = Math.max(0, (now - timestamp) / 3_600_000);
  const urdu = language === "ur";
  if (!Number.isFinite(hours) || hours > 168) return <span className="pill pill-neutral">
    <Clock3 size={15} aria-hidden="true" />{freshnessOnly
      ? urdu ? "اسٹاک کی تازہ معلومات پوچھیں" : "Confirm latest stock"
      : urdu ? "فون پر تصدیق کریں" : "Call to Confirm"}
  </span>;
  const minutes = Math.floor(hours * 60);
  const age = hours >= 24 ? (urdu ? `${Math.floor(hours / 24)} دن پہلے` : `${Math.floor(hours / 24)}d ago`)
    : hours >= 1 ? (urdu ? `${Math.floor(hours)} گھنٹے پہلے` : `${Math.floor(hours)}h ago`)
      : urdu ? `${minutes} منٹ پہلے` : `${minutes}m ago`;
  return <span className="pill pill-stock"><ShieldCheck size={15} aria-hidden="true" />{urdu ? `اسٹاک کی تصدیق ${age}` : `Stock Verified ${age}`}</span>;
}
