export const cities = {
  Peshawar: "پشاور", Mardan: "مردان", Islamabad: "اسلام آباد", Lahore: "لاہور", Karachi: "کراچی",
};
export type City = keyof typeof cities;

const neighborhoods: Record<string, string> = {
  "Dabgari Gardens": "ڈبگری گارڈنز",
  "Hayatabad": "حیات آباد",
  "Hayatabad Phase 4": "حیات آباد فیز ۴",
  "Hayatabad Phase 5": "حیات آباد فیز ۵",
  "University Road": "یونیورسٹی روڈ",
  "Saddar": "صدر",
  "Peshawar": "پشاور",
};

export function areaLabel(area: string, language: Language) {
  return language === "ur" ? neighborhoods[area] ?? area : area;
}

export const copy = {
  en: {
    home: "DawaiRadar home", portal: "Pharmacist portal", live: "Live stock", preview: "Demo inventory",
    loading: "Loading inventory…", offline: "Live inventory is unavailable", stale: "Showing the last stock update",
    title: "Find your medicine.", accent: "Know the price.",
    intro: "Check nearby pharmacies for stock, compare prices with DRAP limits, and confirm pickup with a pharmacy.",
    search: "Search medicines or pharmacies", placeholder: "Try Panadol or Hayatabad",
    category: "Browse by category", all: "All", fever: "Fever & Pain", antibiotic: "Antibiotic", stomach: "Stomach", diabetes: "Diabetes",
    city: "City", currentCity: "Current city", comingSoon: "Coming Soon — Request City", request: "Request City",
    requesting: "Sending request…", requested: "City request received.", requestError: "City request could not be sent. Please try again.",
    gps: "Use My Live Location", locating: "Finding your location…", gpsOff: "Turn off live location", gpsOn: "Sorted by nearest pharmacy",
    gpsUnsupported: "Location is unavailable in this browser.",
    gpsDenied: "Location access was denied. Allow it in your browser to sort by distance.",
    gpsError: "Your location could not be found. Please try again.", away: "km away",
    results: "Medicine stock in Peshawar", matches: (count: number) => `${count} ${count === 1 ? "result" : "results"}`,
    area: "Neighborhood", allAreas: "All neighborhoods", inStockOnly: "In stock only", openOnly: "Open now",
    inStock: "In Stock", outOfStock: "Out of Stock", closed: "Closed", hoursUnknown: "Hours unavailable", pkt: "PKT",
    price: "Listed price", priceMissing: "Store price not listed yet", mrp: "DRAP ceiling", within: "DRAP Price Verified ✓",
    above: "Above DRAP ceiling", unknown: "DRAP comparison unavailable", ceilingMissing: "DRAP ceiling not listed", demoPrice: "Example price",
    directions: "Directions", add: "Add to Checklist", added: "on checklist", noMatches: "No matching medicines",
    tryAgain: "Try another search or change your filters.", emptyInventory: "No active pharmacy listings are available yet.",
    demoNotice: "Sample listings for preview. Prices and stock are illustrative, and pickup is unavailable.",
    footer: "Confirm stock and prices with the pharmacy before travelling.",
    checklist: "Prescription Checklist", viewChecklist: "View Checklist", close: "Close checklist",
    checklistHelp: "Add multiple medicines to find which pharmacy has all of them in stock.",
    selected: (count: number) => `${count} ${count === 1 ? "medicine" : "medicines"} selected`,
    decrease: "Decrease quantity", increase: "Increase quantity", remove: "Remove",
    offers: "Matching pharmacies", coverage: (found: number, total: number) => `${found}/${total} Medicines In Stock`,
    noOffers: "No pharmacy currently lists these medicines in stock.", missing: "Ask about availability",
    total: "Estimated pharmacy total", partial: "Estimated total for available medicines", confirmTotal: "Ask the pharmacy for a total",
    send: "Confirm Express Pickup on WhatsApp", noWhatsApp: "WhatsApp pickup unavailable",
    pinNotice: "Your live location pin will be included in the WhatsApp draft.",
    availability: "Stock is listed per medicine. Confirm pack quantities with the pharmacy.", index: "DRAP PharmaPrice Index",
  },
  ur: {
    home: "دوائی ریڈار کا مرکزی صفحہ", portal: "فارماسسٹ پورٹل", live: "تازہ اسٹاک", preview: "نمونہ اسٹاک",
    loading: "اسٹاک لوڈ ہو رہا ہے…", offline: "تازہ اسٹاک دستیاب نہیں", stale: "اسٹاک کی آخری دستیاب معلومات",
    title: "اپنی دوا تلاش کریں۔", accent: "قیمت معلوم کریں۔",
    intro: "قریبی میڈیکل اسٹورز میں دوا کی دستیابی دیکھیں، قیمت کا سرکاری حد سے موازنہ کریں اور دوا لینے کے لیے اسٹور سے رابطہ کریں۔",
    search: "دوا یا میڈیکل اسٹور تلاش کریں", placeholder: "مثلاً پیناڈول یا حیات آباد",
    category: "دوا کی قسم منتخب کریں", all: "تمام", fever: "بخار اور درد", antibiotic: "اینٹی بائیوٹک", stomach: "معدہ", diabetes: "شوگر",
    city: "شہر", currentCity: "موجودہ شہر", comingSoon: "جلد دستیاب — شہر کی درخواست", request: "شہر کی درخواست بھیجیں",
    requesting: "درخواست بھیجی جا رہی ہے…", requested: "شہر کی درخواست موصول ہو گئی۔", requestError: "درخواست نہیں بھیجی جا سکی۔ دوبارہ کوشش کریں۔",
    gps: "قریبی میڈیکل اسٹور", locating: "آپ کا مقام تلاش کیا جا رہا ہے…", gpsOff: "موجودہ مقام بند کریں", gpsOn: "قریبی اسٹور پہلے دکھائے جا رہے ہیں",
    gpsUnsupported: "اس براؤزر میں مقام کی سہولت دستیاب نہیں۔",
    gpsDenied: "مقام کی اجازت نہیں ملی۔ فاصلے کے مطابق نتائج کے لیے براؤزر میں اجازت دیں۔",
    gpsError: "آپ کا مقام معلوم نہیں ہو سکا۔ دوبارہ کوشش کریں۔", away: "کلومیٹر دور",
    results: "پشاور میں ادویات کی دستیابی", matches: (count: number) => `${count} نتائج`,
    area: "علاقہ", allAreas: "تمام علاقے", inStockOnly: "صرف دستیاب", openOnly: "ابھی کھلے ہیں",
    inStock: "دستیاب", outOfStock: "دستیاب نہیں", closed: "بند ہے", hoursUnknown: "اوقات دستیاب نہیں", pkt: "پاکستانی وقت",
    price: "درج قیمت", priceMissing: "اسٹور نے ابھی قیمت درج نہیں کی", mrp: "سرکاری حد", within: "سرکاری قیمت کی تصدیق ✓",
    above: "قیمت سرکاری حد سے زیادہ ہے", unknown: "سرکاری قیمت سے موازنہ دستیاب نہیں", ceilingMissing: "سرکاری حد درج نہیں", demoPrice: "نمونہ قیمت",
    directions: "نقشہ", add: "نسخے کی فہرست میں شامل کریں", added: "نسخے کی فہرست میں", noMatches: "کوئی دوا نہیں ملی",
    tryAgain: "دوسرا نام تلاش کریں یا فلٹر تبدیل کریں۔", emptyInventory: "ابھی کسی فعال اسٹور کی فہرست دستیاب نہیں۔",
    demoNotice: "یہ نمونہ اسٹاک ہے۔ قیمتیں اور دستیابی مثال کے طور پر ہیں۔ پک اَپ دستیاب نہیں۔",
    footer: "روانہ ہونے سے پہلے اسٹور سے اسٹاک اور قیمت کی تصدیق کر لیں۔",
    checklist: "نسخے کی فہرست", viewChecklist: "فہرست دیکھیں", close: "فہرست بند کریں",
    checklistHelp: "ایک سے زیادہ ادویات شامل کریں اور دیکھیں کہ کس اسٹور پر سب دستیاب ہیں۔",
    selected: (count: number) => `${count} ادویات منتخب`,
    decrease: "تعداد کم کریں", increase: "تعداد بڑھائیں", remove: "ہٹائیں",
    offers: "ادویات والے اسٹورز", coverage: (found: number, total: number) => `${total} میں سے ${found} ادویات دستیاب`,
    noOffers: "فی الحال کسی اسٹور نے یہ ادویات دستیاب نہیں دکھائیں۔", missing: "دستیابی معلوم کریں",
    total: "تخمینی بل", partial: "دستیاب ادویات کا تخمینی بل", confirmTotal: "اسٹور سے کل قیمت معلوم کریں",
    send: "واٹس ایپ پر دوا لینے کی تصدیق کریں", noWhatsApp: "واٹس ایپ پر پک اَپ دستیاب نہیں",
    pinNotice: "واٹس ایپ کے مسودے میں آپ کے موجودہ مقام کا پن شامل ہوگا۔",
    availability: "اسٹاک ہر دوا کے لیے درج ہے۔ پیک کی تعداد اسٹور سے معلوم کریں۔", index: "سرکاری قیمتوں کی فہرست",
  },
};

export type Language = keyof typeof copy;
