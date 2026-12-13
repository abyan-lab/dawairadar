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
    intro: "Find medicines in Peshawar, compare listed prices with DRAP ceilings, and confirm stock directly with the pharmacy.",
    search: "Search medicines or pharmacies", placeholder: "Panadol, Augmentin, Risek",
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
    above: "Above DRAP ceiling", ceilingMissing: "DRAP ceiling not listed", demoPrice: "Example price",
    add: "Add Medicine", removeSelection: "Selected (Remove)", noMatches: "No matching medicines",
    tryAgain: "Try another search or change your filters.", emptyInventory: "No active pharmacy listings are available yet.",
    demoNotice: "Sample listings for preview. Prices and stock are illustrative, and pickup is unavailable.",
    footer: "Confirm stock and prices with the pharmacy before travelling.",
    medicineList: "My Medicine List", findBest: "Find Best Pharmacy", close: "Close medicine list",
    listHelp: "Select multiple medicines to find which pharmacy has them in stock.",
    rankingHelp: "Showing Peshawar pharmacies ranked by how many of your listed medicines are confirmed in stock.",
    selected: (count: number) => `${count} Selected`, remove: "Remove",
    coverage: (found: number, total: number) => `${found} of ${total} Medicines In Stock`,
    stockCounter: (inStock: number, total: number) => `${inStock} confirmed in stock · ${total} catalog listings`,
    noOffers: "No pharmacies match the listed medicines.",
    addedToList: (name: string) => `${name} added to My Medicine List — finding Peshawar pharmacies with all items`,
  },
  ur: {
    home: "دوائی ریڈار کا مرکزی صفحہ", portal: "فارماسسٹ پورٹل", live: "تازہ اسٹاک", preview: "نمونہ اسٹاک",
    loading: "اسٹاک لوڈ ہو رہا ہے…", offline: "تازہ اسٹاک دستیاب نہیں", stale: "اسٹاک کی آخری دستیاب معلومات",
    title: "اپنی دوا تلاش کریں۔", accent: "قیمت معلوم کریں۔",
    intro: "پشاور میں ادویات تلاش کریں، درج قیمت کا سرکاری حد سے موازنہ کریں اور دستیابی کی براہ راست اسٹور سے تصدیق کریں۔",
    search: "دوا یا میڈیکل اسٹور تلاش کریں", placeholder: "پیناڈول، اگمنٹن، رائزک",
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
    above: "قیمت سرکاری حد سے زیادہ ہے", ceilingMissing: "سرکاری حد درج نہیں", demoPrice: "نمونہ قیمت",
    add: "دوا شامل کریں", removeSelection: "منتخب شدہ (ہٹائیں)", noMatches: "کوئی دوا نہیں ملی",
    tryAgain: "دوسرا نام تلاش کریں یا فلٹر تبدیل کریں۔", emptyInventory: "ابھی کسی فعال اسٹور کی فہرست دستیاب نہیں۔",
    demoNotice: "یہ نمونہ اسٹاک ہے۔ قیمتیں اور دستیابی مثال کے طور پر ہیں۔ پک اَپ دستیاب نہیں۔",
    footer: "روانہ ہونے سے پہلے اسٹور سے اسٹاک اور قیمت کی تصدیق کر لیں۔",
    medicineList: "میری ادویات کی فہرست", findBest: "بہترین میڈیکل اسٹور تلاش کریں", close: "ادویات کی فہرست بند کریں",
    listHelp: "ایک سے زیادہ ادویات منتخب کریں اور دیکھیں کہ کس اسٹور پر دستیاب ہیں۔",
    rankingHelp: "پشاور کے اسٹورز اس ترتیب سے دکھائے گئے ہیں کہ آپ کی فہرست کی کتنی ادویات وہاں دستیاب بتائی گئی ہیں۔",
    selected: (count: number) => `${count} منتخب`, remove: "ہٹائیں",
    coverage: (found: number, total: number) => `${total} میں سے ${found} ادویات دستیاب`,
    stockCounter: (inStock: number, total: number) => `${inStock} دستیاب ہونے کی تصدیق · ${total} کیٹلاگ اندراجات`,
    noOffers: "کسی اسٹور پر درج ادویات نہیں ملیں۔",
    addedToList: (name: string) => `${name} میری ادویات کی فہرست میں شامل ہو گئی — پشاور میں تمام ادویات والے اسٹور تلاش کیے جا رہے ہیں`,
  },
};

export type Language = keyof typeof copy;
