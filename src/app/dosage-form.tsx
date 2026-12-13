import type { ReactNode } from "react";

type DosageForm = "liquid" | "tablet" | "capsule" | "injection" | "inhaler" | "unknown";

export function dosageForm(pack = "", description = ""): DosageForm {
  const identify = (text: string): DosageForm => {
    if (/\b(?:inhalers?|rotahalers?|accuhalers?|turbohalers?|nebulisers?|nebulizers?|(?:metered\s+)?doses)\b/i.test(text)) return "inhaler";
    if (/\b(?:injections?|injectables?|syringes?|amp(?:ou|u)les?|vials?|cartridges?|pens?|prefilled)\b/i.test(text)) return "injection";
    if (/\b(?:syrups?|liquids?|suspensions?|solutions?|drops?|elixirs?|bottles?)\b/i.test(text)) return "liquid";
    if (/\b(?:capsules?|caps\.?)\b/i.test(text)) return "capsule";
    if (/\b(?:tablets?|tabs\.?|blisters?|caplets?)\b/i.test(text)) return "tablet";
    return "unknown";
  };
  const fromDescription = identify(description);
  if (fromDescription === "inhaler" || fromDescription === "injection") return fromDescription;
  const fromPack = identify(pack);
  if (fromPack !== "unknown") return fromPack;
  if (fromDescription !== "unknown") return fromDescription;
  return /\b\d+(?:\.\d+)?\s*m[lℓ]\b/i.test(pack) ? "liquid" : "unknown";
}

const shapes: Record<DosageForm, ReactNode> = {
  liquid: <><path d="M9 3h6v4H9zM9 7v2l-3 3v7a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-7l-3-3V7M6 13h12M6 17h12" /><path d="M11 4v1m2-1v1" /></>,
  tablet: <><rect x="4" y="3" width="16" height="18" rx="3" /><circle cx="9" cy="8" r="1.5" /><circle cx="15" cy="8" r="1.5" /><circle cx="9" cy="15" r="1.5" /><circle cx="15" cy="15" r="1.5" /></>,
  capsule: <><path d="M12.8 4.8a4.5 4.5 0 0 1 6.4 6.4l-8 8a4.5 4.5 0 0 1-6.4-6.4zM9 9l6 6" /></>,
  injection: <><path d="m18 3 3 3M16 8l2-2m-9 4 5 5m-3-7 5 5-6 6-5-5zm-4 9-4 4m13-8 3-3-5-5-3 3M7 16l2-2" /></>,
  inhaler: <><path d="M10 3h7v10l3 2v5H6v-4l4-3V3zM10 6h7M6 17h6m5-4h-4v3h7" /></>,
  unknown: <><path d="M6 7h12v13H6zM9 7V4h6v3M9 12h6m-6 4h4" /></>,
};

export function DosageFormIcon({ form, size }: { form: DosageForm; size: number }) {
  return <svg data-dosage-form={form} aria-hidden="true" viewBox="0 0 24 24" width={size} height={size}
    fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
    {shapes[form]}
  </svg>;
}
