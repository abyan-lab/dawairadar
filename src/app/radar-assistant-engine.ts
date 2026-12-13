import type { Medicine } from "./inventory";
import { locationKey, locationMention } from "./peshawar-location";

const emergency = [
  /\b(?:chest (?:pain|hurts|pressure|tightness)|pain (?:in (?:my |the )?)?chest|can(?:not| t|t) breath(?:e)?|unable to breathe|stop(?:ped)? breathing|(?:trouble|difficulty) breathing|short(?:ness)? of breath|breathless|struggling to breathe|faint(?:ed|ing|s)?|passed out|unconscious|loss of consciousness|heavy bleeding|bleeding (?:heavily|won t stop|a lot)|uncontrolled bleeding)\b/,
  /\b(?:(?:seene|seenay|seena|sine|sene) (?:mein |me |main )?dard|sa+a?ns (?:nahi+n? |nai )?(?:a+a? ?|le |lai )?(?:rahi|raha|rhi|sakta|sakti)|sa+a?ns (?:lene |lenay )?(?:mein |me )?(?:mushkil|takleef)|sa+a?ns (?:band|ruk)|behosh(?:i)?|bay hosh|(?:khoon|khun) (?:bohat |bahut |zyada |ziada )?(?:beh|behta|behe)|(?:bohat|bahut|zyada|ziada) (?:khoon|khun))\b/,
  /(?:سینے (?:میں )?(?:درد|دباؤ)|سینہ میں درد|سانس (?:نہیں|نہی|رک|بند|لینے میں (?:مشکل|تکلیف))|بے ?ہوش|(?:زیادہ|بہت) خون|خون (?:بہہ|بہنا|نہیں رک))/,
];

const advice = [
  /\b(?:headache|head hurts|migraine|fever|cough|flu|cold|rash|allerg(?:y|ies|ic)|nausea|vomit(?:ing)?|diarrh(?:ea|oea)|stomach (?:ache|pain)|pain|sore throat|dizzy|dizziness|infection|symptoms?|diagnos\w*|prescrib\w*|recommend\w*|suggest\w*|treat\w*|cure|side effects?|dosage|how (?:much|many|often)|(?:can|could|should|may|do) (?:i|we) (?:take|use|mix|give|stop)|safe to (?:take|use)|(?:which|what) (?:medicine|drug|tablet)|what (?:should|can) i)\b/,
  /\b(?:bukha+r|bukhar|khansi|kha+nsi|nazla|zukam|dard|ulti|qay|dast|chakkar|jalan|soojan|konsi (?:dawa|dawai|goli)|kaunsi (?:dawa|dawai|goli)|kya (?:loon|lun|karun)|(?:dawa|dawai|goli) batao|le sak(?:ta|ti)|ilaaj|ilaj|kitni (?:dawa|goli))\b/,
  /(?:بخار|کھانسی|زکام|نزلہ|درد|الٹی|قے|دست|چکر|علامات|علاج|تشخیص|کون ?سی (?:دوا|گولی)|کیا (?:لوں|کروں)|لے سک(?:تا|تی)|کتنی (?:دوا|گولی))/,
];

const medicineAliases: [string, string[]][] = [
  ["Panadol", ["panadol", "panadole", "پیناڈول", "پیناڈال"]],
  ["Brufen", ["brufen", "brofin", "brofen", "brufin", "brough fen", "بروفن", "برو فین"]],
  ["Rigix", ["rigix", "rigex", "regix", "rejects", "rigeex", "rigiks", "رِجکس", "ریجکس", "رجکس"]],
  ["Augmentin", ["augmentin", "ogmentin", "augmenten", "اگمنٹن", "آگمینٹن"]],
  ["Risek", ["risek", "risik", "rizek", "rizec", "رائزک"]],
  ["Insulin", ["insulin", "انسولین"]],
];

// Speech aliases are only used by the assistant's Peshawar search.
function normalizeSpokenLocation(text: string) {
  return text.replace(/\b(?:sadhar|sadar|sadder)\b/gi, "Saddar")
    .replace(/\b(?:hyderabad|hayat[\s-]+abad)\b/gi, "Hayatabad")
    .replace(/\bdab[\s-]*gari(?:[\s-]+gardens?)?\b/gi, "Dabgari Gardens");
}

export type RadarReply =
  | { kind: "emergency" | "advice" | "unknown" }
  | { kind: "search"; query: string; area: string };

function medicineMentions(text: string, catalog: Medicine[]) {
  const dictionary = new Map<string, string>();
  for (const medicine of catalog) {
    const brand = locationKey(medicine.brand);
    if (brand.length >= 3) {
      dictionary.set(brand, medicine.brand);
      const first = brand.split(" ")[0];
      if (first.length >= 4 && !dictionary.has(first)) dictionary.set(first, medicine.brand.split(/[\s-]/)[0]);
    }
    if (medicine.nameUr) dictionary.set(locationKey(medicine.nameUr), medicine.brand);
    const ingredient = medicine.formula.split(/\s*\d/)[0]?.trim();
    const formula = locationKey(ingredient ?? "");
    if (ingredient && formula.length >= 4 && !/^(unknown|not listed)$/.test(formula) && !dictionary.has(formula)) dictionary.set(formula, ingredient);
  }
  for (const [brand, aliases] of medicineAliases) {
    for (const alias of aliases) dictionary.set(locationKey(alias), brand);
  }
  const haystack = ` ${text} `;
  const found = [...dictionary].flatMap(([alias, label]) => {
    const position = alias ? haystack.indexOf(` ${alias} `) : -1;
    return position < 0 ? [] : [{ position, alias, label }];
  }).sort((a, b) => a.position - b.position || b.alias.length - a.alias.length);
  const names = new Set<string>();
  let end = -1;
  for (const { position, alias, label } of found) {
    if (position < end) continue;
    end = position + alias.length;
    const dose = /^(\d+)(?: decimal (\d+))?\s*(mg|mcg|ml|iu|g)\b/.exec(text.slice(end).trim());
    const name = dose && !/\d\s*(?:mg|mcg|ml|iu|g)\b/i.test(label)
      ? `${label} ${dose[1]}${dose[2] ? `.${dose[2]}` : ""} ${dose[3]}` : label;
    names.add(name);
  }
  return [...names];
}

export function interpretRadarInput(input: string, catalog: Medicine[], neighborhoods: string[]): RadarReply {
  const text = locationKey(input);
  if (emergency.some((pattern) => pattern.test(text))) return { kind: "emergency" };
  if (advice.some((pattern) => pattern.test(text))) return { kind: "advice" };
  const medicines = medicineMentions(locationKey(input.replace(/(\d)\.(?=\d)/g, "$1 decimal ")), catalog);
  const place = locationMention(normalizeSpokenLocation(text), neighborhoods)?.place;
  const street = /\b(?:near|around|on)\s+(.{2,80}\b(?:street|road|lane|chowk|bazaar|bazar)\b[^,،\n]{0,28})/i.exec(input)?.[1]?.trim();
  const area = place?.district ? place.name : street ? normalizeSpokenLocation(street) : place?.name ?? "";
  return medicines.length || area ? { kind: "search", query: medicines.join(", ").slice(0, 200), area: area.slice(0, 100) } : { kind: "unknown" };
}
