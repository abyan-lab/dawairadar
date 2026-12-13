export const serviceName = {
  en: "Pakistan’s Real-Time Medicine & Pharmacy Radar",
  ur: "پاکستان میں ادویات اور میڈیکل اسٹورز کی تازہ معلومات",
};

export const launchStatus = {
  en: "Live in Peshawar • Expanding Across Pakistan",
  ur: "پشاور میں فعال • پورے پاکستان تک توسیع جاری ہے",
};

export const founderEmail = "abyanuddin92@gmail.com";
export const drapIndex = "https://e.dra.gov.pk/public/price";

export function supportWhatsApp(value = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP_NUMBER) {
  const contact = value?.trim();
  if (!contact || !/^\+?[\d\s().-]+$/.test(contact)) return null;
  const digits = contact.replace(/\D/g, "");
  const number = digits.startsWith("00") ? digits.slice(2) : digits;
  return /^[1-9]\d{7,14}$/.test(number) ? `https://wa.me/${number}` : null;
}
