/**
 * Informasi showroom yang dipakai asisten chat.
 * Kolom yang kosong ("") tidak akan ditampilkan.
 */
export interface ShowroomInfo {
  name: string;
  whatsappNumber: string; // format internasional tanpa "+"
  phoneDisplay: string;
  address: string;
  mapsUrl: string;
  openingHours: string;
  email: string;
}

export const SHOWROOM: ShowroomInfo = {
  name: "ZN AUTOCAR",
  whatsappNumber: "6283120996468",
  phoneDisplay: "+62 831-2099-6468",
  address: "", // contoh: "Jl. Contoh No. 1, Jakarta"
  mapsUrl: "", // contoh: "https://maps.app.goo.gl/xxxx"
  openingHours: "", // contoh: "Senin - Sabtu, 09.00 - 17.00 WIB"
  email: "",
};

export function buildWhatsAppUrl(message?: string) {
  const base = `https://wa.me/${SHOWROOM.whatsappNumber}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/** Tombol saran yang tampil di awal percakapan. */
export const QUICK_REPLIES = [
  "Cari mobil Toyota",
  "Mobil bekas matic",
  "Budget di bawah 300 juta",
  "Kontak showroom",
  "Jual mobil saya",
];

export const STATIC_BRANDS = [
  "BMW",
  "Mercedes-Benz",
  "Porsche",
  "Ferrari",
  "Lamborghini",
  "Land Rover",
  "Mini",
  "Audi",
  "Maserati",
  "Aston Martin",
  "Bentley",
  "Rolls-Royce",
  "McLaren",
  "Jaguar",
  "Subaru",
  "Lexus",
  "Honda",
  "Toyota",
  "Hyundai",
  "Kia",
  "Mazda",
  "Nissan",
  "Mitsubishi",
  "Suzuki",
  "Daihatsu",
  "Isuzu",
  "Wuling",
  "Ford",
  "Volkswagen",
  "Volvo",
  "Tesla",
  "Chevrolet",
];

/** Nama panggilan merek (huruf kecil, tanpa tanda baca). */
export const BRAND_ALIASES: Record<string, string> = {
  mercy: "Mercedes-Benz",
  mercedes: "Mercedes-Benz",
  benz: "Mercedes-Benz",
  "range rover": "Land Rover",
  "roll royce": "Rolls-Royce",
  vw: "Volkswagen",
};

/** Model populer, dipakai untuk mengenali kata kunci walau stoknya sedang kosong. */
export const STATIC_MODELS = [
  "avanza",
  "xenia",
  "innova",
  "fortuner",
  "rush",
  "agya",
  "ayla",
  "calya",
  "sigra",
  "yaris",
  "vios",
  "camry",
  "corolla",
  "alphard",
  "vellfire",
  "hiace",
  "raize",
  "rocky",
  "terios",
  "brio",
  "jazz",
  "civic",
  "accord",
  "crv",
  "hrv",
  "brv",
  "mobilio",
  "freed",
  "ertiga",
  "apv",
  "jimny",
  "carry",
  "pajero",
  "xpander",
  "triton",
  "outlander",
  "mirage",
  "livina",
  "march",
  "juke",
  "serena",
  "kicks",
  "almaz",
  "cortez",
  "confero",
  "creta",
  "stargazer",
  "palisade",
  "santafe",
  "ioniq",
  "seltos",
  "sonet",
  "carens",
  "cx5",
  "cx3",
  "mazda2",
  "mazda3",
  "wrx",
  "forester",
  "brz",
  "supra",
  "mustang",
  "cooper",
  "civic",
  "veloz",
  "innova",
  "zenix",
  "gr86",
  "defender",
  "discovery",
];
