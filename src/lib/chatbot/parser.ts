import { CONDITION_LABELS } from "@/types/cars";
import type { ConditionType, FuelType } from "@/types/cars";
import {
  BRAND_ALIASES,
  CAR_CATEGORIES,
  MODEL_ALIASES,
  STATIC_BRANDS,
  STATIC_MODELS,
  findCategory,
} from "./config";

/* ------------------------------ Tipe ------------------------------ */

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
  | "negotiate"
  | "pick"
  | "detail"
  | "more"
  | "ack"
  | "clear"
  | "search"
  | "offtopic";

export interface ChatVocab {
  brands: string[];
  models: string[];
}

export const EMPTY_VOCAB: ChatVocab = { brands: [], models: [] };

export type YearMode = "exact" | "min" | "max" | "range";
export type SortMode = "price_asc" | "price_desc" | "year_desc" | "km_asc";

export interface SearchCriteria {
  brand?: string;
  keywords: string[];
  /** Kunci kategori (mpv, suv, sedan, ...), lihat CAR_CATEGORIES. */
  category?: string;
  /** Untuk mode "range" = tahun awal, untuk "max" = batas atas. */
  year?: number;
  yearMax?: number;
  yearMode?: YearMode;
  condition?: ConditionType;
  transmission?: "automatic" | "manual";
  fuel?: FuelType;
  minPrice?: number;
  maxPrice?: number;
  maxKm?: number;
  sort?: SortMode;
}

/** Keadaan percakapan yang membantu memahami pesan lanjutan. */
export interface ChatContext {
  /** Sudah ada pencarian sebelumnya. */
  hasCriteria: boolean;
  /** Jumlah unit yang terakhir ditampilkan. */
  shownCount: number;
  /** Ada satu unit yang sedang dibahas. */
  hasFocus: boolean;
}

const DEFAULT_CONTEXT: ChatContext = {
  hasCriteria: false,
  shownCount: 0,
  hasFocus: false,
};

export interface MessageAnalysis {
  /** Teks bersih apa adanya (sebelum perbaikan typo). */
  raw: string;
  /** Teks bersih setelah typo diperbaiki. */
  text: string;
  criteria: SearchCriteria;
  /** Merek/model hasil perbaikan typo, siap ditampilkan ke pengguna. */
  fixes: string[];
}

const FUEL_LABELS: Record<FuelType, string> = {
  Petrol: "Bensin",
  Diesel: "Diesel",
  Hybrid: "Hybrid",
  Electric: "Listrik",
};

const SORT_LABELS: Record<SortMode, string> = {
  price_asc: "Termurah",
  price_desc: "Termahal",
  year_desc: "Tahun terbaru",
  km_asc: "KM terendah",
};

/** Kata yang tidak boleh dianggap sebagai nama model. */
const RESERVED_WORDS = new Set([
  "matic",
  "matik",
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
  "terbaru",
]);

/* ------------------------------ Pola intent ------------------------------ */

const SELL_RE =
  /(mau|ingin|pengen|pingin|mo|bisa|hendak|tertarik)( saya| aku| gue)? (jual|menjual)|jual (mobil|kendaraan)? ?(saya|ku|aku|gue|sendiri)|tukar tambah|trade ?in|titip jual|jualin mobil/;

const CONTACT_RE =
  /\b(kontak|nomor|nomer|nmr|telepon|telpon|telp|tlp|hubungi|whatsapp|wa|call|cs|customer service|admin|sales|narahubung|email|surel)\b/;

const LOCATION_RE =
  /\b(alamat|lokasi|maps|google maps|peta|rute)\b|(dimana|di mana|letak).{0,15}(showroom|toko|dealer|kantor)|(showroom|toko|dealer|kantor).{0,15}(dimana|di mana)/;

const HOURS_RE =
  /(jam (berapa )?(buka|open|operasional|kerja|tutup)|buka jam|tutup jam|hari apa buka|buka (hari|sampai|sabtu|minggu)|operasional)/;

const FINANCING_RE =
  /\b(kredit|cicil|cicilan|dp|angsuran|leasing|kpr|simulasi)\b/;

const NEGOTIATE_RE =
  /\b(nego|negosiasi|nawar|menawar|tawar|tawaran|diskon|potongan|bisa turun|turun harga|harga pas|test ?drive|tes drive|survey|survei|lihat langsung|lihat unit|booking)\b/;

const THANKS_RE =
  /\b(terima ?kasih|makasih|makasi|mksh|thanks|thank you|thx|tengkyu|trims|tq)\b/;

const BYE_RE = /\b(bye|dadah|sampai jumpa|sampai nanti|selamat tinggal)\b/;

const GREETING_RE =
  /^(h+a+l+l*o+|h+a+i+|h+i+|h+e+y+|hello|assalamualaikum|assalamu alaikum|selamat (pagi|siang|sore|malam)|permisi|test|tes|p|pagi|siang|sore|malam)\b/;

const HELP_RE =
  /\b(bantuan|help|bantu|tanya|nanya|bertanya|info|informasi|fitur|menu)\b/;

const ACK_RE =
  /^(ok|oke|okey|okay|oks|siap|sip|sipp|baik|baiklah|ya|iya|yap|yup|yes|yoi|boleh|mantap|noted|deal|tidak|nggak|gak|enggak|engga|ngga|belum|nope|no|nanti|cukup|sudah|udah)( (deh|dong|ya|kak|min|aja|saja|siap|sip))?$/;

const CLEAR_RE =
  /\b(hapus|bersihkan|clear|reset)\b.{0,15}\b(chat|percakapan|obrolan|pesan|riwayat)\b|\b(chat|percakapan|obrolan)\b.{0,10}\b(baru|ulang)\b|^(reset|mulai ulang)$/;

const MORE_RE =
  /\b(lagi|lainnya|lain|berikutnya|selanjutnya|next|more|tambahan|pilihan lain|opsi lain)\b/;

const STRONG_SEARCH_RE =
  /\b(mobil|kendaraan|unit|stok|stock|rekomendasi|rekomendasikan)\b/;

const WEAK_SEARCH_RE =
  /\b(cari|carikan|cariin|mencari|beli|membeli|harga|ada|tersedia|punya|ready|jual)\b/;

const SEARCH_VERB_RE = /\b(cari|carikan|cariin|mencari)\b/;

/** Pesan yang jelas melanjutkan pencarian sebelumnya. */
const FOLLOW_UP_START_RE =
  /^(kalau|kalo|klo|kl|bagaimana|gimana|gmn|bgmn|atau|coba|terus|lalu|dan|yang|yg|lebih|tapi|cuma|hanya|pakai|pake|dengan|ada yang|ada yg)\b/;

const FOLLOW_UP_ANY_RE =
  /\b(lebih (murah|mahal|baru|rendah|terjangkau)|yang (lebih|paling))\b/;

/** Pesan yang minta pencarian dimulai dari awal. */
const RESET_SEARCH_RE =
  /\b(mulai (dari )?(awal|lagi)|dari awal|semua (mobil|unit|stok)|lihat semua|tampilkan semua|bukan itu|bukan yang itu)\b/;

/** "harganya", "unit ini", "apakah matic": pesan yang menanyakan unit yang sedang dibahas. */
const REFERS_RE =
  /\b\w+nya\b|^(apakah|apa|ini|itu)\b|\b(unit|mobil) (ini|itu)\b/;

/* ------------------------------ Util teks ------------------------------ */

export const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/[“”"'’`]/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** normalize + buang tanda baca yang tidak penting + rapikan huruf berulang ("haloooo"). */
const clean = (text: string) =>
  normalize(text)
    .replace(/[!?;:()[\]{}]+/g, " ")
    .replace(/[.,]+(?=\s|$)/g, "")
    .replace(/([a-z])\1{2,}/g, "$1")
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

/** Model pendek/berangka ditulis kapital: "crv" -> "CRV", "x5" -> "X5", "avanza" -> "Avanza". */
const formatModel = (word: string) =>
  word.length <= 3 || /\d/.test(word) ? word.toUpperCase() : capitalize(word);

function parseNumber(raw: string) {
  if (/^\d{1,3}(\.\d{3})+$/.test(raw)) return Number(raw.replace(/\./g, ""));
  return Number(raw.replace(",", "."));
}

/* ------------------------------ Kamus & koreksi typo ------------------------------ */

/** Kata umum yang tidak boleh "diperbaiki" menjadi merek/model/perintah. */
const STOPWORDS = new Set([
  "yang",
  "yg",
  "dan",
  "atau",
  "dari",
  "dengan",
  "dgn",
  "untuk",
  "buat",
  "bagi",
  "pada",
  "dalam",
  "oleh",
  "akan",
  "sudah",
  "udah",
  "belum",
  "masih",
  "lagi",
  "juga",
  "jg",
  "saja",
  "aja",
  "cuma",
  "hanya",
  "bisa",
  "boleh",
  "mau",
  "ingin",
  "pengen",
  "minta",
  "tolong",
  "coba",
  "tapi",
  "tetapi",
  "karena",
  "kalau",
  "kalo",
  "jika",
  "bila",
  "agar",
  "supaya",
  "biar",
  "sama",
  "tidak",
  "tdk",
  "nggak",
  "ngga",
  "gak",
  "enggak",
  "engga",
  "bukan",
  "jangan",
  "ada",
  "apa",
  "siapa",
  "kapan",
  "dimana",
  "mana",
  "kenapa",
  "mengapa",
  "gimana",
  "bagaimana",
  "berapa",
  "apakah",
  "adalah",
  "itu",
  "ini",
  "tadi",
  "nanti",
  "kita",
  "kami",
  "kamu",
  "anda",
  "saya",
  "aku",
  "gue",
  "gua",
  "dia",
  "mereka",
  "kak",
  "kakak",
  "bro",
  "sis",
  "gan",
  "min",
  "banget",
  "sangat",
  "sekali",
  "lebih",
  "kurang",
  "paling",
  "cukup",
  "agak",
  "setiap",
  "beberapa",
  "banyak",
  "sedikit",
  "lain",
  "pakai",
  "pake",
  "dapat",
  "dapet",
  "dpt",
  "tahu",
  "tau",
  "lihat",
  "liat",
  "cara",
  "marah",
  "mudah",
  "mati",
  "tahan",
  "terbaik",
  "ketua",
  "kontan",
  "tunai",
  "ayah",
  "audio",
  "open",
  "for",
  "the",
  "and",
  "you",
  "can",
  "how",
  "any",
  "are",
  "who",
  "what",
  "when",
  "where",
  "car",
  "cars",
  "bye",
  "hai",
  "ok",
  "oke",
  "ya",
  "iya",
  "yes",
  "no",
  "sip",
  "siap",
  "baik",
  "bagus",
  "kalian",
  "satu",
  "dua",
  "tiga",
  "empat",
  "lima",
  "enam",
  "tujuh",
  "delapan",
  "sembilan",
  "sepuluh",
  "ratus",
  "kilo",
  "meter",
  "harian",
  "kantor",
  "kerja",
  "jalan",
  "irit",
  "hemat",
  "nyaman",
  "luas",
  "besar",
  "kecil",
  "sport",
  "sporty",
  "tentang",
  "soal",
  "dulu",
  "dong",
  "deh",
  "nih",
  "sih",
  "kok",
  "lah",
  "kah",
  "pun",
  "wah",
  "waduh",
  "sip",
  "mantap",
  "noted",
  "deal",
  "nope",
  "yoi",
  "yap",
  "yup",
  "dah",
  "udh",
  "bgt",
  "klo",
  "krn",
  "utk",
  "sdh",
  "blm",
  "tp",
  "dg",
  "sy",
  "ak",
  "km",
  "rb",
  "jt",
]);

/** Kata perintah/atribut yang dipahami asisten (dipakai untuk koreksi typo). */
const INTENT_WORDS = [
  "mobil",
  "carikan",
  "cariin",
  "mencari",
  "cari",
  "rekomendasi",
  "rekomendasikan",
  "kendaraan",
  "stok",
  "stock",
  "tersedia",
  "harga",
  "jual",
  "menjual",
  "beli",
  "membeli",
  "bekas",
  "baru",
  "second",
  "seken",
  "eksklusif",
  "exclusive",
  "matic",
  "matik",
  "otomatis",
  "automatic",
  "manual",
  "diesel",
  "solar",
  "bensin",
  "petrol",
  "hybrid",
  "hibrida",
  "listrik",
  "electric",
  "termurah",
  "termahal",
  "murah",
  "mahal",
  "terjangkau",
  "terbaru",
  "juta",
  "miliar",
  "milyar",
  "tahun",
  "kilometer",
  "ribu",
  "budget",
  "bajet",
  "anggaran",
  "kontak",
  "nomor",
  "nomer",
  "telepon",
  "telpon",
  "hubungi",
  "whatsapp",
  "alamat",
  "lokasi",
  "peta",
  "operasional",
  "showroom",
  "kredit",
  "cicilan",
  "cicil",
  "angsuran",
  "leasing",
  "simulasi",
  "terima",
  "kasih",
  "makasih",
  "terimakasih",
  "thanks",
  "bantuan",
  "bantu",
  "tanya",
  "bertanya",
  "informasi",
  "pertama",
  "kedua",
  "ketiga",
  "keempat",
  "terakhir",
  "lainnya",
  "berikutnya",
  "selanjutnya",
  "nego",
  "negosiasi",
  "menawar",
  "tawar",
  "diskon",
  "potongan",
  "survey",
  "survei",
  "booking",
  "assalamualaikum",
  "selamat",
  "pagi",
  "siang",
  "sore",
  "malam",
  "permisi",
  "mulai",
  "hapus",
  "bersihkan",
  "percakapan",
  "obrolan",
  "ulang",
  "semua",
  "transmisi",
  "kondisi",
  "warna",
  "pajak",
  "surat",
  "garansi",
  "spesifikasi",
  "fitur",
  "riwayat",
  "servis",
  "service",
  "kecelakaan",
  "banjir",
  "chat",
  "admin",
  "halo",
  "hallo",
  "hello",
  "kilometer",
  "km",
  "rb",
  "jt",
];

type TargetKind = "brand" | "model" | "intent";

interface Target {
  word: string;
  kind: TargetKind;
}

interface Dict {
  /** kunci merek (huruf kecil, tanpa tanda baca) -> nama merek */
  brandKeys: Map<string, string>;
  /** satu kata merek -> nama merek, untuk menampilkan hasil koreksi */
  brandByWord: Map<string, string>;
  modelWords: Set<string>;
  /** kata merek/model/perintah yang valid, dipakai untuk memecah kata yang menempel */
  splitWords: Set<string>;
  /** kata yang tidak pernah dikoreksi */
  known: Set<string>;
  targets: Target[];
}

const ALPHA_ONLY = /^[a-z]+$/;
const dictCache = new WeakMap<ChatVocab, Dict>();

function getDict(vocab: ChatVocab): Dict {
  const cached = dictCache.get(vocab);
  if (cached) return cached;

  const brandKeys = new Map<string, string>();
  for (const brand of STATIC_BRANDS)
    brandKeys.set(flatten(brand).trim(), brand);
  for (const [alias, brand] of Object.entries(BRAND_ALIASES)) {
    brandKeys.set(alias, brand);
  }
  for (const brand of vocab.brands) {
    const key = flatten(brand).trim();
    if (key) brandKeys.set(key, brand);
  }

  const brandByWord = new Map<string, string>();
  for (const [key, brand] of brandKeys) {
    for (const word of key.split(" ")) brandByWord.set(word, brand);
  }

  const modelWords = new Set([...STATIC_MODELS, ...vocab.models]);

  const targets = new Map<string, Target>();
  const addTarget = (word: string, kind: TargetKind) => {
    if (word.length < 3 || !ALPHA_ONLY.test(word)) return;
    if (STOPWORDS.has(word) || targets.has(word)) return;
    targets.set(word, { word, kind });
  };

  for (const word of brandByWord.keys()) addTarget(word, "brand");
  for (const word of modelWords) addTarget(word, "model");
  for (const word of INTENT_WORDS) addTarget(word, "intent");

  const known = new Set<string>([
    ...STOPWORDS,
    ...INTENT_WORDS,
    ...brandByWord.keys(),
    ...modelWords,
  ]);

  const splitWords = new Set<string>();
  for (const target of targets.values()) splitWords.add(target.word);

  const dict: Dict = {
    brandKeys,
    brandByWord,
    modelWords,
    splitWords,
    known,
    targets: [...targets.values()],
  };

  dictCache.set(vocab, dict);
  return dict;
}

/** Jarak edit (Damerau-Levenshtein sederhana: tukar huruf bersebelahan dihitung 1). */
function editDistance(a: string, b: string) {
  if (a === b) return 0;

  const rows = a.length + 1;
  const cols = b.length + 1;
  const d: number[][] = Array.from({ length: rows }, () =>
    new Array<number>(cols).fill(0),
  );

  for (let i = 0; i < rows; i += 1) d[i][0] = i;
  for (let j = 0; j < cols; j += 1) d[0][j] = j;

  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(
        d[i - 1][j] + 1,
        d[i][j - 1] + 1,
        d[i - 1][j - 1] + cost,
      );

      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }

  return d[rows - 1][cols - 1];
}

function commonPrefix(a: string, b: string) {
  let n = 0;
  while (n < a.length && n < b.length && a[n] === b[n]) n += 1;
  return n;
}

/** Cari kata terdekat; kalau ada dua kandidat yang sama dekat, jangan menebak. */
function findCorrection(token: string, dict: Dict): Target | undefined {
  const len = token.length;
  const limit = len >= 8 ? 2 : 1;

  let best: Target | undefined;
  let bestDist = limit + 1;
  let bestPrefix = -1;
  let ambiguous = false;

  for (const target of dict.targets) {
    const word = target.word;

    if (Math.abs(word.length - len) > limit) continue;
    // Kata pendek: huruf pertama harus sama, dan perintah umum tidak ikut dikoreksi.
    if (len <= 4 && word[0] !== token[0]) continue;
    if (len === 3 && target.kind === "intent") continue;

    const dist = editDistance(token, word);
    if (dist > limit) continue;

    const prefix = commonPrefix(token, word);

    if (dist < bestDist || (dist === bestDist && prefix > bestPrefix)) {
      best = target;
      bestDist = dist;
      bestPrefix = prefix;
      ambiguous = false;
    } else if (dist === bestDist && prefix === bestPrefix) {
      ambiguous = true;
    }
  }

  return best && !ambiguous ? best : undefined;
}

/** "toyotaavanza" -> "toyota avanza" */
function splitCompound(token: string, dict: Dict) {
  if (token.length < 7) return undefined;

  for (let i = 3; i <= token.length - 3; i += 1) {
    const left = token.slice(0, i);
    const right = token.slice(i);
    if (dict.splitWords.has(left) && dict.splitWords.has(right)) {
      return `${left} ${right}`;
    }
  }

  return undefined;
}

/** "harganya" -> "harga", "avanzanya" -> "avanza" */
function stripClitic(token: string, dict: Dict) {
  if (token.length < 5) return undefined;

  for (const suffix of ["nya", "lah", "kah"]) {
    if (!token.endsWith(suffix)) continue;
    const base = token.slice(0, -suffix.length);
    if (base.length >= 2 && dict.known.has(base)) return base;
  }

  return undefined;
}

interface Fix {
  from: string;
  to: string;
  kind: TargetKind;
}

function correctText(text: string, dict: Dict) {
  const fixes: Fix[] = [];

  const corrected = text.replace(/[a-z0-9]+/g, (token) => {
    if (token.length < 3 || !ALPHA_ONLY.test(token)) return token;
    if (dict.known.has(token)) return token;

    const base = stripClitic(token, dict);
    if (base) return base;

    const split = splitCompound(token, dict);
    if (split) return split;

    const target = findCorrection(token, dict);
    if (!target) return token;

    fixes.push({ from: token, to: target.word, kind: target.kind });
    return target.word;
  });

  return { text: corrected, fixes };
}

function displayFixes(fixes: Fix[], dict: Dict) {
  const labels: string[] = [];

  for (const fix of fixes) {
    if (fix.kind === "intent") continue;

    const label =
      fix.kind === "brand"
        ? (dict.brandByWord.get(fix.to) ?? capitalize(fix.to))
        : formatModel(fix.to);

    if (!labels.includes(label)) labels.push(label);
  }

  return labels;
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

const NUM = "(\\d+(?:[.,]\\d+)?)";
const UNIT = "(juta|jt|miliar|milyar|m)";

const PRICE_RANGE_RE = new RegExp(
  `${NUM}\\s*${UNIT}?\\s*(?:-|–|sampai|sd|s/d|hingga)\\s*${NUM}\\s*${UNIT}(?:an)?\\b`,
);
const PRICE_UNIT_RE = new RegExp(`${NUM}\\s*${UNIT}(an)?\\b`);
const BIG_NUMBER_RE = /\b(?:\d{1,3}(?:\.\d{3}){2,}|\d{8,12})\b/;
const BARE_PRICE_RE =
  /(budget|bajet|anggaran|harga|di ?bawah|dibawah|kurang dari|maksimal|maks|max|under|sekitar|kisaran|di ?atas|diatas|lebih dari|minimal|min)\s*(?:rp\.?\s*)?(\d{2,3})(?![\d.,]*\d)/;

const MAX_HINT_RE =
  /(?:di ?bawah|dibawah|kurang dari|maksimal|maks|max|under|sampai|hingga|<)\s*(?:rp\.?)?$/;
const MIN_HINT_RE =
  /(?:di ?atas|diatas|lebih dari|minimal|min|mulai dari|mulai|>)\s*(?:rp\.?)?$/;
const APPROX_HINT_RE =
  /(?:sekitar|kisaran|kira ?kira|kurang lebih|around|approx)\s*(?:rp\.?)?$/;

const PRICE_MULTIPLIER: Record<string, number> = {
  juta: 1e6,
  jt: 1e6,
  miliar: 1e9,
  milyar: 1e9,
  m: 1e9,
};

interface PriceResult {
  min?: number;
  max?: number;
  rest: string;
}

/** "sekitar 300 juta" -> rentang 240 - 360 juta. */
const approximate = (value: number) => ({
  min: Math.round(value * 0.8),
  max: Math.round(value * 1.2),
});

function extractPrice(text: string): PriceResult {
  // 1) Rentang: "200 - 300 juta", "200 sampai 1 miliar"
  const range = text.match(PRICE_RANGE_RE);
  if (range) {
    const unit2 = range[4];
    const unit1 = range[2] ?? unit2;
    const a = parseNumber(range[1]) * (PRICE_MULTIPLIER[unit1] ?? 0);
    const b = parseNumber(range[3]) * (PRICE_MULTIPLIER[unit2] ?? 0);

    if (a > 0 && b > 0) {
      return {
        min: Math.round(Math.min(a, b)),
        max: Math.round(Math.max(a, b)),
        rest: text.replace(range[0], " "),
      };
    }
  }

  let value: number | undefined;
  let matched = "";
  let index = 0;
  let approx = false;
  let hint: "min" | "max" | "approx" | undefined;

  // 2) Dengan satuan: "300 juta", "300jt", "1,5 miliar", "300 jutaan"
  const unitMatch = text.match(PRICE_UNIT_RE);

  if (unitMatch && unitMatch.index !== undefined) {
    value = parseNumber(unitMatch[1]) * (PRICE_MULTIPLIER[unitMatch[2]] ?? 0);
    matched = unitMatch[0];
    index = unitMatch.index;
    approx = Boolean(unitMatch[3]);
  } else {
    // 3) Angka panjang: "300.000.000"
    const bigMatch = text.match(BIG_NUMBER_RE);

    if (bigMatch && bigMatch.index !== undefined) {
      const parsed = Number(bigMatch[0].replace(/\./g, ""));
      if (parsed >= 10_000_000) {
        value = parsed;
        matched = bigMatch[0];
        index = bigMatch.index;
      }
    }

    // 4) Angka pendek setelah kata budget: "budget 300", "di bawah 250"
    if (!value) {
      const bare = text.match(BARE_PRICE_RE);

      if (bare && bare.index !== undefined && Number(bare[2]) >= 20) {
        value = Number(bare[2]) * 1e6;
        matched = bare[0];
        index = bare.index;

        const word = bare[1];
        if (/sekitar|kisaran/.test(word)) hint = "approx";
        else if (/atas|lebih dari|min/.test(word)) hint = "min";
        else hint = "max";
      }
    }
  }

  if (!value || !Number.isFinite(value) || value <= 0) return { rest: text };

  const rest = text.replace(matched, " ");

  if (!hint) {
    const before = text.slice(Math.max(0, index - 20), index).trimEnd();

    if (approx || APPROX_HINT_RE.test(before)) hint = "approx";
    else if (MAX_HINT_RE.test(before)) hint = "max";
    else if (MIN_HINT_RE.test(before)) hint = "min";
    else hint = "max";
  }

  if (hint === "approx") return { ...approximate(value), rest };
  if (hint === "min") return { min: Math.round(value), rest };
  return { max: Math.round(value), rest };
}

const YEAR_PATTERN = "(19[89]\\d|20[0-4]\\d)";
const YEAR_RE = new RegExp(`\\b${YEAR_PATTERN}\\b`);
const YEAR_RANGE_RE = new RegExp(
  `\\b${YEAR_PATTERN}\\s*(?:-|–|sampai|sd|s/d|hingga|ke|dan)\\s*${YEAR_PATTERN}\\b`,
);

function extractYear(text: string): {
  year?: number;
  yearMax?: number;
  mode?: YearMode;
  rest: string;
} {
  const range = text.match(YEAR_RANGE_RE);

  if (range) {
    const a = Number(range[1]);
    const b = Number(range[2]);
    const rest = text.replace(range[0], " ");

    return a === b
      ? { year: a, mode: "exact", rest }
      : { year: Math.min(a, b), yearMax: Math.max(a, b), mode: "range", rest };
  }

  const match = text.match(YEAR_RE);
  if (!match || match.index === undefined) return { rest: text };

  const year = Number(match[1]);
  const before = text
    .slice(Math.max(0, match.index - 18), match.index)
    .replace(/\s+$/, "")
    .replace(/\b(tahun|thn)$/, "")
    .trimEnd();
  const after = text.slice(match.index + 4, match.index + 18);

  let mode: YearMode = "exact";

  if (
    /(kurang dari|maksimal|maks|max|sebelum|paling lama|di ?bawah|dibawah|sampai|hingga|s\/d|sd)$/.test(
      before,
    ) ||
    /^\s*(ke ?bawah|kebawah|ke belakang|atau lebih lama)/.test(after)
  ) {
    mode = "max";
  } else if (
    /(minimal|min|lebih dari|dari|di ?atas|diatas|mulai)$/.test(before) ||
    /^\s*(ke ?atas|keatas|\+|up|lebih|atau lebih baru)/.test(after)
  ) {
    mode = "min";
  }

  return {
    year,
    mode,
    rest: `${text.slice(0, match.index)} ${text.slice(match.index + 4)}`,
  };
}

/** Teks pendek untuk filter tahun, mis. "2020 ke atas". */
export function describeYear(c: SearchCriteria) {
  if (!c.year) return "";
  if (c.yearMode === "min") return `${c.year} ke atas`;
  if (c.yearMode === "max") return `${c.year} ke bawah`;
  if (c.yearMode === "range" && c.yearMax) return `${c.year} - ${c.yearMax}`;
  return String(c.year);
}

/* ------------------------------ Merek, model, kategori ------------------------------ */

function detectBrand(flat: string, dict: Dict) {
  let best: { key: string; brand: string } | undefined;

  for (const [key, brand] of dict.brandKeys) {
    if (!key || !flat.includes(` ${key} `)) continue;
    if (!best || key.length > best.key.length) best = { key, brand };
  }

  return best;
}

const MODEL_PHRASES = Object.entries(MODEL_ALIASES).sort(
  (a, b) => b[0].length - a[0].length,
);

/** "cr v" -> "crv", "santa fe" -> "santafe" */
function joinModelPhrases(flat: string) {
  let out = flat;

  for (const [phrase, token] of MODEL_PHRASES) {
    const needle = ` ${phrase} `;
    if (out.includes(needle)) out = out.split(needle).join(` ${token} `);
  }

  return out;
}

const CATEGORY_ALIASES = CAR_CATEGORIES.map((category) => ({
  key: category.key,
  aliases: [...category.aliases].sort((a, b) => b.length - a.length),
}));

function detectCategory(flat: string) {
  for (const { key, aliases } of CATEGORY_ALIASES) {
    for (const alias of aliases) {
      const needle = ` ${alias} `;
      if (flat.includes(needle)) {
        return { key, rest: flat.split(needle).join(" ") };
      }
    }
  }

  return { key: undefined as string | undefined, rest: flat };
}

/* ------------------------------ Parser utama ------------------------------ */

const NEWEST_RE =
  /\b(terbaru|paling baru|tahun terbaru|lebih baru|keluaran baru|produksi terbaru)\b/;
const LOW_KM_RE =
  /\b(km|kilometer|jarak tempuh|odometer|odo)\s*(rendah|sedikit|kecil|minim|terendah|paling rendah|paling sedikit)\b|\blow km\b/;
const CHEAP_RE =
  /\b(termurah|paling murah|murah|lebih murah|terjangkau|lebih terjangkau|paling terjangkau)\b/;
const PRICEY_RE = /\b(termahal|paling mahal|lebih mahal)\b/;

export function analyzeMessage(
  content: string,
  vocab: ChatVocab = EMPTY_VOCAB,
): MessageAnalysis {
  const dict = getDict(vocab);
  const raw = clean(content);
  const { text, fixes } = correctText(raw, dict);

  const km = extractKm(text);
  const price = extractPrice(km.rest);
  const year = extractYear(price.rest);

  const joined = joinModelPhrases(flatten(year.rest));
  const category = detectCategory(joined);
  const flat = category.rest;

  const brandMatch = detectBrand(flat, dict);
  const brandTokens = new Set(brandMatch ? brandMatch.key.split(" ") : []);

  const keywords: string[] = [];
  for (const token of flat.trim().split(" ")) {
    if (!token || /^\d+$/.test(token)) continue;
    if (token.length < 3 && !/\d/.test(token)) continue;
    if (brandTokens.has(token) || RESERVED_WORDS.has(token)) continue;
    if (!dict.modelWords.has(token)) continue;
    if (!keywords.includes(token)) keywords.push(token);
  }

  const conditionText = text.replace(NEWEST_RE, " ");

  let condition: ConditionType | undefined;
  if (/\b(eksklusif|exclusive)\b/.test(conditionText)) condition = "Exclusive";
  else if (
    /\b(bekas|second|seken|used|preloved|secondhand)\b/.test(conditionText)
  ) {
    condition = "Used";
  } else if (/\b(baru|new|anyar)\b/.test(conditionText)) condition = "New";

  let transmission: SearchCriteria["transmission"];
  if (/\b(matic|matik|otomatis|automatic|cvt|at)\b/.test(text)) {
    transmission = "automatic";
  } else if (/\b(manual|mt|stir)\b/.test(text)) transmission = "manual";

  let fuel: FuelType | undefined;
  if (/\b(diesel|solar)\b/.test(text)) fuel = "Diesel";
  else if (/\b(bensin|petrol|gasoline)\b/.test(text)) fuel = "Petrol";
  else if (/\b(hybrid|hibrida)\b/.test(text)) fuel = "Hybrid";
  else if (/\b(listrik|electric|ev)\b/.test(text)) fuel = "Electric";

  let sort: SortMode | undefined;
  if (CHEAP_RE.test(text)) sort = "price_asc";
  else if (PRICEY_RE.test(text)) sort = "price_desc";
  else if (NEWEST_RE.test(text)) sort = "year_desc";
  else if (LOW_KM_RE.test(text)) sort = "km_asc";

  const criteria: SearchCriteria = {
    brand: brandMatch?.brand,
    keywords: keywords.slice(0, 3),
    category: category.key,
    year: year.year,
    yearMax: year.yearMax,
    yearMode: year.mode,
    condition,
    transmission,
    fuel,
    minPrice: price.min,
    maxPrice: price.max,
    maxKm: km.value,
    sort,
  };

  return { raw, text, criteria, fixes: displayFixes(fixes, dict) };
}

export function parseCriteria(
  content: string,
  vocab: ChatVocab,
): SearchCriteria {
  return analyzeMessage(content, vocab).criteria;
}

const extrasCount = (c: SearchCriteria) =>
  [c.year, c.condition, c.transmission, c.fuel].filter(Boolean).length;

/** Kriteria yang cukup kuat untuk dianggap sebagai pencarian mobil. */
export function hasSearchSignal(c: SearchCriteria) {
  return (
    Boolean(
      c.brand ||
      c.keywords.length ||
      c.category ||
      c.minPrice ||
      c.maxPrice ||
      c.maxKm,
    ) || extrasCount(c) >= 2
  );
}

export function hasAnyCriteria(c: SearchCriteria) {
  return hasSearchSignal(c) || extrasCount(c) > 0 || Boolean(c.sort);
}

/* ------------------------------ Unit yang sedang dibahas ------------------------------ */

const ORDINALS: Record<string, number> = {
  pertama: 0,
  kesatu: 0,
  satu: 0,
  "1": 0,
  kedua: 1,
  dua: 1,
  "2": 1,
  ketiga: 2,
  tiga: 2,
  "3": 2,
  keempat: 3,
  empat: 3,
  "4": 3,
};

/**
 * Pesan seperti "yang kedua", "nomor 3", "yang itu" yang merujuk ke unit
 * yang baru ditampilkan. Mengembalikan indeks, "ambiguous" kalau belum jelas
 * yang mana, atau null kalau pesan bukan rujukan.
 */
function matchPick(text: string, shown: number): number | "ambiguous" | null {
  if (shown <= 0) return null;
  if (text.split(" ").length > 7) return null;

  const ordinal = text.match(/\b(pertama|kesatu|kedua|ketiga|keempat)\b/);
  if (ordinal) {
    const index = ORDINALS[ordinal[1]];
    return index < shown ? index : "ambiguous";
  }

  const numbered = text.match(
    /\b(?:nomor|nomer|no|urutan|pilihan|opsi|yang|ke)\s*\.?\s*(satu|dua|tiga|empat|[1-4])\b/,
  );
  if (numbered) {
    const index = ORDINALS[numbered[1]];
    return index < shown ? index : "ambiguous";
  }

  if (/\bterakhir\b/.test(text)) return shown - 1;

  if (/\b(yang|unit|mobil)\s+(itu|ini|tadi)\b/.test(text)) {
    return shown === 1 ? 0 : "ambiguous";
  }

  return null;
}

export function pickIndex(
  content: string,
  vocab: ChatVocab,
  shownCount: number,
) {
  return matchPick(analyzeMessage(content, vocab).text, shownCount);
}

export type DetailTopic =
  | "price"
  | "mileage"
  | "transmission"
  | "year"
  | "condition"
  | "other";

const TOPIC_PATTERNS: [DetailTopic, RegExp][] = [
  ["price", /\b(harga|price|nett|net|otr|dp)\b/],
  ["mileage", /\b(km|kilometer|jarak tempuh|odometer|odo)\b/],
  ["transmission", /\b(transmisi|matic|matik|manual|otomatis|persneling)\b/],
  ["year", /\b(tahun|keluaran|produksi)\b/],
  ["condition", /\b(kondisi|bekas|baru|mulus|lecet)\b/],
  [
    "other",
    /\b(warna|pajak|surat|plat|stnk|bpkb|garansi|interior|fitur|spesifikasi|spek|riwayat|servis|service|kecelakaan|banjir|tangan|cc|kapasitas|konsumsi|bahan bakar|velg|sunroof|kursi)\b/,
  ],
];

/** Topik yang ditanyakan tentang satu unit, mis. "kilometernya berapa?" -> ["mileage"]. */
export function detectDetailTopics(text: string): DetailTopic[] {
  const topics = TOPIC_PATTERNS.filter(([, pattern]) => pattern.test(text)).map(
    ([topic]) => topic,
  );

  if (topics.length === 0 && /\bberapa(an)?\b/.test(text)) topics.push("price");
  return topics;
}

/* ------------------------------ Intent ------------------------------ */

export function detectIntent(
  content: string,
  vocab: ChatVocab,
  context: ChatContext | boolean = DEFAULT_CONTEXT,
): ChatIntent {
  const ctx: ChatContext =
    typeof context === "boolean"
      ? { ...DEFAULT_CONTEXT, hasCriteria: context }
      : context;

  const { raw, text, criteria } = analyzeMessage(content, vocab);
  if (!text) return "offtopic";

  const words = text.split(" ").length;
  const signal = hasSearchSignal(criteria);
  const anyCriteria = hasAnyCriteria(criteria);
  const strong = STRONG_SEARCH_RE.test(text);
  const topics = detectDetailTopics(text);
  const asksAboutCar =
    topics.length > 0 &&
    words <= 10 &&
    (!anyCriteria || REFERS_RE.test(raw)) &&
    !strong;

  if (CLEAR_RE.test(text)) return "clear";
  if (SELL_RE.test(text)) return "sell";

  if (!signal && matchPick(text, ctx.shownCount) !== null) return "pick";

  if (CONTACT_RE.test(text)) return "contact";
  if (HOURS_RE.test(text)) return "hours";
  if (LOCATION_RE.test(text)) return "location";
  if (FINANCING_RE.test(text)) return "financing";
  if (NEGOTIATE_RE.test(text)) return "negotiate";

  // Pertanyaan tentang unit yang sedang dibahas ("harganya berapa?").
  if (asksAboutCar) {
    if (ctx.hasFocus) return "detail";
    if (ctx.shownCount > 0) return "pick"; // tanyakan unit yang mana
  }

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

  if (
    ctx.hasCriteria &&
    words <= 6 &&
    !anyCriteria &&
    MORE_RE.test(text) &&
    !GREETING_RE.test(text)
  ) {
    return "more";
  }

  if (!signal && !strong && ACK_RE.test(text)) return "ack";

  if (signal || strong) return "search";
  if (WEAK_SEARCH_RE.test(text) && anyCriteria) return "search";
  if (ctx.hasCriteria && words <= 8 && anyCriteria) return "search";
  if (words <= 4 && anyCriteria) return "search";

  return "offtopic";
}

/* ------------------------------ Konteks pencarian ------------------------------ */

/**
 * Pesan lanjutan seperti "yang matic" atau "kalau Honda?" digabung dengan
 * pencarian sebelumnya. Pesan yang berdiri sendiri ("cari Toyota Avanza")
 * dianggap pencarian baru.
 */
export function mergeCriteria(
  next: SearchCriteria,
  prev: SearchCriteria | null,
  content: string,
  vocab: ChatVocab = EMPTY_VOCAB,
): SearchCriteria {
  if (!prev) return next;

  const { text } = analyzeMessage(content, vocab);

  if (RESET_SEARCH_RE.test(text)) return next;

  const hasNewSubject =
    Boolean(next.brand) || next.keywords.length > 0 || Boolean(next.category);
  const mentionsSearch =
    STRONG_SEARCH_RE.test(text) || SEARCH_VERB_RE.test(text);
  const followUp = FOLLOW_UP_START_RE.test(text) || FOLLOW_UP_ANY_RE.test(text);

  if (!followUp && (hasNewSubject || mentionsSearch)) return next;

  const merged: SearchCriteria = { ...prev };

  // Subjek baru menggantikan subjek lama, syarat lain (budget, matic, ...) tetap.
  if (hasNewSubject) {
    merged.brand = next.brand;
    merged.keywords = next.keywords;
    merged.category = next.category;
  }

  if (next.year !== undefined) {
    merged.year = next.year;
    merged.yearMax = next.yearMax;
    merged.yearMode = next.yearMode;
  }

  if (next.minPrice !== undefined || next.maxPrice !== undefined) {
    merged.minPrice = next.minPrice;
    merged.maxPrice = next.maxPrice;

    // Hanya satu sisi yang disebut: pertahankan sisi lain bila masih masuk akal.
    if (next.minPrice === undefined && prev.minPrice !== undefined) {
      if (next.maxPrice === undefined || prev.minPrice < next.maxPrice) {
        merged.minPrice = prev.minPrice;
      }
    }
    if (next.maxPrice === undefined && prev.maxPrice !== undefined) {
      if (next.minPrice === undefined || prev.maxPrice > next.minPrice) {
        merged.maxPrice = prev.maxPrice;
      }
    }
  }

  if (next.condition) merged.condition = next.condition;
  if (next.transmission) merged.transmission = next.transmission;
  if (next.fuel) merged.fuel = next.fuel;
  if (next.maxKm !== undefined) merged.maxKm = next.maxKm;
  if (next.sort) merged.sort = next.sort;

  return merged;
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
    ...c.keywords.map(formatModel),
    findCategory(c.category)?.label,
    describeYear(c),
  ]
    .filter(Boolean)
    .join(" ");

  const extras: string[] = [];
  if (c.condition) extras.push(CONDITION_LABELS[c.condition]);
  if (c.transmission) {
    extras.push(c.transmission === "automatic" ? "Matic" : "Manual");
  }
  if (c.fuel) extras.push(FUEL_LABELS[c.fuel]);

  if (c.minPrice && c.maxPrice) {
    extras.push(
      `${formatRupiahShort(c.minPrice)} - ${formatRupiahShort(c.maxPrice)}`,
    );
  } else if (c.minPrice) {
    extras.push(`di atas ${formatRupiahShort(c.minPrice)}`);
  } else if (c.maxPrice) {
    extras.push(`di bawah ${formatRupiahShort(c.maxPrice)}`);
  }

  if (c.maxKm) extras.push(`maks. ${c.maxKm.toLocaleString("id-ID")} km`);
  if (c.sort) extras.push(SORT_LABELS[c.sort]);

  return [title, ...extras].filter(Boolean).join(" · ");
}
