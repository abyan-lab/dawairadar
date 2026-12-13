"use client";

import { useState } from "react";
import Image from "next/image";
import type { Category } from "./inventory";
import { httpsImageUrl } from "./release";
import { dosageForm, DosageFormIcon } from "./dosage-form";

export function MedicinePhoto({ src, alt, category = "all", large = false, pack, description }: {
  src?: string | null; alt: string; category?: Category; large?: boolean; pack?: string; description?: string;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  const valid = src !== failed && httpsImageUrl(src);
  return <span className={`medicine-photo category-${category}${large ? " medicine-photo-large" : ""}`}>
    {valid
      ? <Image unoptimized src={src} alt={alt} width={large ? 160 : 72} height={large ? 160 : 72} referrerPolicy="no-referrer" onError={() => setFailed(src)} />
      : <DosageFormIcon form={dosageForm(pack, description)} size={large ? 48 : 34} />}
  </span>;
}
