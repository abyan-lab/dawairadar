"use client";

import { useState } from "react";
import Image from "next/image";
import { Activity, Droplet, Pill, Utensils } from "lucide-react";
import type { Category } from "./inventory";
import { httpsImageUrl } from "./release";

export function MedicinePhoto({ src, alt, category = "all", large = false }: { src?: string | null; alt: string; category?: Category; large?: boolean }) {
  const [failed, setFailed] = useState<string | null>(null);
  const Icon = category === "fever" ? Activity : category === "diabetes" ? Droplet : category === "stomach" ? Utensils : Pill;
  const valid = src !== failed && httpsImageUrl(src);
  return <span className={`medicine-photo category-${category}${large ? " medicine-photo-large" : ""}`}>
    {valid
      ? <Image unoptimized src={src} alt={alt} width={large ? 160 : 72} height={large ? 160 : 72} referrerPolicy="no-referrer" onError={() => setFailed(src)} />
      : <Icon size={large ? 40 : 27} aria-hidden="true" />}
  </span>;
}
