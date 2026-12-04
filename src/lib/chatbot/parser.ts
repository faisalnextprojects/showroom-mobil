import { CONDITION_LABELS } from "@/types/cars";
import type { ConditionType, FuelType } from "@/types/cars";
import { BRAND_ALIASES, STATIC_BRANDS, STATIC_MODELS } from "./config";

export type ChatIntent =
  | "greeting"
  | "thanks"
  | "bye"
  | "help"
  | "contact"
  | "location"
  | "hours"
  | "sell"
  | "financing"
  | "search"
  | "offtopic";

export interface ChatVocab {
  brands: string[];
  models: string[];
}

export const EMPTY_VOCAB: ChatVocab = { brands: [], models: [] };

export interface SearchCriteria {
  brand?: string;
  keywords: string[];
  year?: number;
  yearMode?: "exact" | "min";
  condition?: ConditionType;
  transmission?: "automatic" | "manual";
  fuel?: FuelType;
  minPrice?: number;
  maxPrice?: number;
  maxKm?: number;
  sort?: "price_asc" | "price_desc";
}

const FUEL_LABELS: Record<FuelType, string> = {
  Petrol: "Bensin",
  Diesel: "Diesel",
  Hybrid: "Hybrid",
  Electric: "Listrik",
};

/** Kata yang tidak boleh dianggap sebagai nama model. */
const RESERVED_WORDS = new Set([
  "matic",
  "otomatis",
  "automatic",
  "manual",
  "cvt",
  "diesel",
  "solar",
  "bensin",
  "petrol",
  "hybrid",
  "hibrida",
  "listrik",
  "electric",
  "baru",
  "bekas",
  "second",
  "seken",
  "eksklusif",
  "exclusive",
  "mobil",
  "unit",
  "tahun",
  "juta",
  "miliar",
  "harga",
  "murah",
  "termurah",
  "termahal",
]);

/* ------------------------------ Pola intent ------------------------------ */

const SELL_RE =
  /(mau|ingin|pengen|pingin|mo|bisa|hendak|tertarik)( saya| aku| gue)? (jual|menjual)|jual (mobil|kendaraan)? ?(saya|ku|aku|gue|sendiri)|tukar tambah|trade ?in|titip jual|jualin mobil/;

const CONTACT_RE =
  /\b(kontak|kontaknya|nomor|nomer|nmr|telepon|telpon|telp|tlp|hubungi|whatsapp|wa|call|cs|customer service|admin|sales|narahubung|email|surel)\b/;

const LOCATION_RE =
  /\b(alamat|lokasi|maps|google maps|peta|rute)\b|(dimana|di mana|letak).{0,15}(showroom|toko|dealer|kantor)|(showroom|toko|dealer|kantor).{0,15}(dimana|di mana)/;

const HOURS_RE =
  /(jam (buka|operasional|kerja|tutup)|buka jam|tutup jam|hari apa buka|buka (hari|sampai|sabtu|minggu)|operasional)/;

const FINANCING_RE =
  /\b(kredit|cicil|cicilan|dp|angsuran|leasing|kpr|simulasi)\b/;

const THANKS_RE =
  /\b(terima ?kasih|makasih|thanks|thank you|thx|tengkyu|trims)\b/;

const BYE_RE = /\b(bye|dadah|sampai jumpa|selamat tinggal)\b/;

const GREETING_RE =
  /^(halo|hallo|hai|hi|hey|hello|assalamualaikum|assalamu alaikum|selamat (pagi|siang|sore|malam)|permisi|test|tes|p)\b/;

const HELP_RE =
  /\b(bantuan|help|bantu|tanya|nanya|bertanya|info|informasi|fitur|menu)\b/;

const STRONG_SEARCH_RE =
  /\b(mobil|mobilnya|kendaraan|unit|stok|stock|rekomendasi|rekomendasikan)\b/;

const WEAK_SEARCH_RE =
  /\b(cari|carikan|cariin|mencari|beli|membeli|harga|ada|tersedia|punya|ready|jual)\b/;

/* ------------------------------ Util teks ------------------------------ */

export const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/[“”"'’`]/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** Huruf/angka saja, dibungkus spasi supaya mudah dicocokkan per kata. */
const flatten = (text: string) =>
  ` ${text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()} `;

const capitalize = (word: string) =>
  word.charAt(0).toUpperCase() + word.slice(1);

function parseNumber(raw: string) {
  if (/^\d{1,3}(\.\d{3})+$/.test(raw)) return Number(raw.replace(/\./g, ""));
  return Number(raw.replace(",", "."));
}

/* ------------------------------ Ekstraksi angka ------------------------------ */

const KM_RE = /(\d+(?:[.,]\d+)*)\s*(ribu|rb|k)?\s*(?:km|kilometer)\b/;

function extractKm(text: string) {
  const match = text.match(KM_RE);
  if (!match) return { value: undefined as number | undefined, rest: text };

  let value = parseNumber(match[1]);
  if (match[2] && value < 1000) value *= 1000;

  return {
    value: Number.isFinite(value) && value > 0 ? Math.round(value) : undefined,
    rest: text.replace(match[0], " "),
  };
}

const PRICE_UNIT_RE = /(\d+(?:[.,]\d+)?)\s*(juta|jt|miliar|milyar|m)\b/;
const BIG_NUMBER_RE = /\b\d{1,3}(?:\.\d{3}){2,}\b/;
const MIN_HINT_RE =
  /(?:di ?atas|diatas|lebih dari|minimal|min|mulai dari|>)\s*(?:rp\.?)?$/;

const PRICE_MULTIPLIER: Record<string, number> = {
  juta: 1e6,
  jt: 1e6,
  miliar: 1e9,
  milyar: 1e9,
  m: 1e9,
};

function extractPrice(text: string): {
  min?: number;
  max?: number;
  rest: string;
} {
  let value: number | undefined;
  let matched = "";
  let index = 0;

  const unitMatch = text.match(PRICE_UNIT_RE);

  if (unitMatch && unitMatch.index !== undefined) {
    value = parseNumber(unitMatch[1]) * (PRICE_MULTIPLIER[unitMatch[2]] ?? 0);
    matched = unitMatch[0];
    index = unitMatch.index;
  } else {
    const bigMatch = text.match(BIG_NUMBER_RE);

    if (bigMatch && bigMatch.index !== undefined) {
      const parsed = Number(bigMatch[0].replace(/\./g, ""));
      if (parsed >= 10_000_000) {
        value = parsed;
        matched = bigMatch[0];
        index = bigMatch.index;
      }
    }
  }

  if (!value || !Number.isFinite(value) || value <= 0) return { rest: text };

  const before = text.slice(Math.max(0, index - 16), index).trimEnd();
  const rest = text.replace(matched, " ");

  return MIN_HINT_RE.test(before)
    ? { min: Math.round(value), rest }
    : { max: Math.round(value), rest };
}

const YEAR_RE = /\b(19[89]\d|20[0-4]\d)\b/;

function extractYear(text: string): {
  year?: number;
  mode?: "exact" | "min";
  rest: string;
} {
  const match = text.match(YEAR_RE);
  if (!match || match.index === undefined) return { rest: text };

  const year = Number(match[1]);
  const before = text
    .slice(Math.max(0, match.index - 18), match.index)
    .replace(/\s+$/, "")
    .replace(/\btahun$/, "")
    .trimEnd();
  const after = text.slice(match.index + 4, match.index + 16);

  const isMin =
    /(minimal|min|dari|di ?atas|diatas|mulai)$/.test(before) ||
    /^\s*(ke ?atas|keatas|\+|up|lebih)/.test(after);

  return {
    year,
    mode: isMin ? "min" : "exact",
    rest: `${text.slice(0, match.index)} ${text.slice(match.index + 4)}`,
  };
}

/* ------------------------------ Merek & model ------------------------------ */

function detectBrand(flat: string, vocab: ChatVocab) {
  const keys = new Map<string, string>();

  for (const brand of STATIC_BRANDS) keys.set(flatten(brand).trim(), brand);
  for (const [alias, brand] of Object.entries(BRAND_ALIASES)) {
    keys.set(alias, brand);
  }
  for (const brand of vocab.brands) keys.set(flatten(brand).trim(), brand);

  let best: { key: string; brand: string } | undefined;

  for (const [key, brand] of keys) {
    if (!key || !flat.includes(` ${key} `)) continue;
    if (!best || key.length > best.key.length) best = { key, brand };
  }

  return best;
}

/* ------------------------------ Parser utama ------------------------------ */

export function parseCriteria(
  content: string,
  vocab: ChatVocab,
): SearchCriteria {
  const text = normalize(content);

  const km = extractKm(text);
  const price = extractPrice(km.rest);
  const year = extractYear(price.rest);
  const flat = flatten(year.rest);

  const brandMatch = detectBrand(flat, vocab);
  const brandTokens = new Set(brandMatch ? brandMatch.key.split(" ") : []);
  const modelWords = new Set([...STATIC_MODELS, ...vocab.models]);

  const keywords: string[] = [];
  for (const token of flat.trim().split(" ")) {
    if (!token || /^\d+$/.test(token)) continue;
    if (token.length < 3 && !/\d/.test(token)) continue;
    if (brandTokens.has(token) || RESERVED_WORDS.has(token)) continue;
    if (!modelWords.has(token)) continue;
    if (!keywords.includes(token)) keywords.push(token);
  }

  let condition: ConditionType | undefined;
  if (/\b(eksklusif|exclusive)\b/.test(text)) condition = "Exclusive";
  else if (/\b(bekas|second|seken|used|preloved|secondhand)\b/.test(text)) {
    condition = "Used";
  } else if (/\b(baru|new|anyar)\b/.test(text)) condition = "New";

  let transmission: SearchCriteria["transmission"];
  if (/\b(matic|otomatis|automatic|cvt|at)\b/.test(text)) {
    transmission = "automatic";
  } else if (/\b(manual|mt)\b/.test(text)) transmission = "manual";

  let fuel: FuelType | undefined;
  if (/\b(diesel|solar)\b/.test(text)) fuel = "Diesel";
  else if (/\b(bensin|petrol|gasoline)\b/.test(text)) fuel = "Petrol";
  else if (/\b(hybrid|hibrida)\b/.test(text)) fuel = "Hybrid";
  else if (/\b(listrik|electric|ev)\b/.test(text)) fuel = "Electric";

  let sort: SearchCriteria["sort"];
  if (/\b(termurah|paling murah|murah)\b/.test(text)) sort = "price_asc";
  else if (/\b(termahal|paling mahal)\b/.test(text)) sort = "price_desc";

  return {
    brand: brandMatch?.brand,
    keywords: keywords.slice(0, 3),
    year: year.year,
    yearMode: year.mode,
    condition,
    transmission,
    fuel,
    minPrice: price.min,
    maxPrice: price.max,
    maxKm: km.value,
    sort,
  };
}

const extrasCount = (c: SearchCriteria) =>
  [c.year, c.condition, c.transmission, c.fuel].filter(Boolean).length;

/** Kriteria yang cukup kuat untuk dianggap sebagai pencarian mobil. */
export function hasSearchSignal(c: SearchCriteria) {
  return (
    Boolean(
      c.brand || c.keywords.length || c.minPrice || c.maxPrice || c.maxKm,
    ) || extrasCount(c) >= 2
  );
}

export function hasAnyCriteria(c: SearchCriteria) {
  return hasSearchSignal(c) || extrasCount(c) > 0 || Boolean(c.sort);
}

export function detectIntent(
  content: string,
  vocab: ChatVocab,
  hasContext = false,
): ChatIntent {
  const text = normalize(content);
  if (!text) return "offtopic";

  const words = text.split(" ").length;
  const criteria = parseCriteria(content, vocab);
  const signal = hasSearchSignal(criteria);
  const strong = STRONG_SEARCH_RE.test(text);

  if (SELL_RE.test(text)) return "sell";
  if (CONTACT_RE.test(text)) return "contact";
  if (HOURS_RE.test(text)) return "hours";
  if (LOCATION_RE.test(text)) return "location";
  if (FINANCING_RE.test(text)) return "financing";

  if (!signal && words <= 6 && THANKS_RE.test(text)) return "thanks";
  if (!signal && BYE_RE.test(text)) return "bye";
  if (
    !signal &&
    !strong &&
    words <= 8 &&
    GREETING_RE.test(text) &&
    !WEAK_SEARCH_RE.test(text)
  ) {
    return "greeting";
  }
  if (!signal && !strong && HELP_RE.test(text)) return "help";

  if (signal || strong) return "search";
  if (WEAK_SEARCH_RE.test(text) && hasAnyCriteria(criteria)) return "search";
  if (hasContext && words <= 8 && hasAnyCriteria(criteria)) return "search";

  return "offtopic";
}

/**
 * Pesan lanjutan seperti "yang matic" digabung dengan pencarian sebelumnya.
 * Pesan yang menyebut merek/model baru atau kata "cari/mobil" dianggap pencarian baru.
 */
export function mergeCriteria(
  next: SearchCriteria,
  prev: SearchCriteria | null,
  content: string,
): SearchCriteria {
  if (!prev) return next;

  const text = normalize(content);
  const hasNewSubject = Boolean(next.brand) || next.keywords.length > 0;
  const mentionsSearch =
    STRONG_SEARCH_RE.test(text) ||
    /\b(cari|carikan|cariin|mencari)\b/.test(text);

  if (hasNewSubject || mentionsSearch) return next;

  const overrides = Object.fromEntries(
    Object.entries(next).filter(
      ([, value]) =>
        value !== undefined && !(Array.isArray(value) && value.length === 0),
    ),
  ) as Partial<SearchCriteria>;

  return { ...prev, ...overrides };
}

/* ------------------------------ Ringkasan ------------------------------ */

function trimNumber(value: number) {
  return value.toLocaleString("id-ID", { maximumFractionDigits: 1 });
}

export function formatRupiahShort(value: number) {
  if (value >= 1e9) return `Rp ${trimNumber(value / 1e9)} Miliar`;
  if (value >= 1e6) return `Rp ${trimNumber(value / 1e6)} Juta`;
  return `Rp ${value.toLocaleString("id-ID")}`;
}

/** Contoh: "Toyota Avanza 2025 · Bekas · Matic · di bawah Rp 300 Juta" */
export function summarizeCriteria(c: SearchCriteria) {
  const title = [
    c.brand,
    ...c.keywords.map(capitalize),
    c.year ? (c.yearMode === "min" ? `${c.year} ke atas` : String(c.year)) : "",
  ]
    .filter(Boolean)
    .join(" ");

  const extras: string[] = [];
  if (c.condition) extras.push(CONDITION_LABELS[c.condition]);
  if (c.transmission) {
    extras.push(c.transmission === "automatic" ? "Matic" : "Manual");
  }
  if (c.fuel) extras.push(FUEL_LABELS[c.fuel]);
  if (c.minPrice) extras.push(`di atas ${formatRupiahShort(c.minPrice)}`);
  if (c.maxPrice) extras.push(`di bawah ${formatRupiahShort(c.maxPrice)}`);
  if (c.maxKm) extras.push(`maks. ${c.maxKm.toLocaleString("id-ID")} km`);

  return [title, ...extras].filter(Boolean).join(" · ");
}
