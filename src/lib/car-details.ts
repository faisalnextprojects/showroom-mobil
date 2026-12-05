export interface PlateRegion {
  code: string;
  region: string;
}

export interface SelectOption<T extends string | number = string> {
  value: T;
  label: string;
}

export const DEALER_OWNER_COUNT = 0;

export const OWNER_OPTIONS: SelectOption<number>[] = [
  { value: DEALER_OWNER_COUNT, label: "Dealer" },
  { value: 1, label: "Tangan Pertama" },
  { value: 2, label: "Tangan Kedua" },
  { value: 3, label: "Tangan Ketiga" },
  { value: 4, label: "Tangan Keempat atau Lebih" },
];

export const SEAT_OPTIONS: SelectOption<number>[] = [
  2, 4, 5, 6, 7, 8, 9, 12, 15,
].map((value) => ({ value, label: `${value} Kursi` }));

export const PLATE_GROUPS: { island: string; plates: PlateRegion[] }[] = [
  {
    island: "Sumatera",
    plates: [
      { code: "BL", region: "Aceh" },
      { code: "BB", region: "Sumatera Utara bagian barat" },
      { code: "BK", region: "Sumatera Utara bagian timur (Medan)" },
      { code: "BA", region: "Sumatera Barat" },
      { code: "BM", region: "Riau" },
      { code: "BP", region: "Kepulauan Riau" },
      { code: "BH", region: "Jambi" },
      { code: "BG", region: "Sumatera Selatan" },
      { code: "BN", region: "Kepulauan Bangka Belitung" },
      { code: "BD", region: "Bengkulu" },
      { code: "BE", region: "Lampung" },
    ],
  },
  {
    island: "Jawa",
    plates: [
      {
        code: "A",
        region: "Banten (Serang, Cilegon, Pandeglang, Lebak, Tangerang)",
      },
      { code: "B", region: "DKI Jakarta, Depok, Bekasi, Tangerang" },
      { code: "D", region: "Bandung, Cimahi, Bandung Barat" },
      { code: "E", region: "Cirebon, Indramayu, Majalengka, Kuningan" },
      { code: "F", region: "Bogor, Sukabumi, Cianjur" },
      { code: "T", region: "Karawang, Purwakarta, Subang" },
      {
        code: "Z",
        region: "Garut, Tasikmalaya, Sumedang, Ciamis, Banjar, Pangandaran",
      },
      { code: "G", region: "Pekalongan, Tegal, Brebes, Batang, Pemalang" },
      { code: "H", region: "Semarang, Salatiga, Kendal, Demak" },
      { code: "K", region: "Pati, Kudus, Jepara, Rembang, Blora, Grobogan" },
      { code: "R", region: "Banyumas, Cilacap, Purbalingga, Banjarnegara" },
      {
        code: "AA",
        region: "Magelang, Purworejo, Kebumen, Temanggung, Wonosobo",
      },
      {
        code: "AD",
        region:
          "Surakarta, Sukoharjo, Boyolali, Klaten, Wonogiri, Karanganyar, Sragen",
      },
      { code: "AB", region: "Daerah Istimewa Yogyakarta" },
      { code: "L", region: "Surabaya" },
      { code: "W", region: "Gresik, Sidoarjo" },
      { code: "N", region: "Malang, Batu, Pasuruan, Probolinggo, Lumajang" },
      { code: "S", region: "Bojonegoro, Tuban, Lamongan, Mojokerto, Jombang" },
      { code: "P", region: "Jember, Banyuwangi, Situbondo, Bondowoso" },
      { code: "AE", region: "Madiun, Ngawi, Magetan, Ponorogo, Pacitan" },
      {
        code: "AG",
        region: "Kediri, Blitar, Tulungagung, Nganjuk, Trenggalek",
      },
      { code: "M", region: "Madura (Bangkalan, Sampang, Pamekasan, Sumenep)" },
    ],
  },
  {
    island: "Bali & Nusa Tenggara",
    plates: [
      { code: "DK", region: "Bali" },
      { code: "DR", region: "Lombok (NTB)" },
      { code: "EA", region: "Sumbawa (NTB)" },
      { code: "DH", region: "Timor, Kupang, Rote Ndao (NTT)" },
      { code: "EB", region: "Flores, Alor, Lembata (NTT)" },
      { code: "ED", region: "Sumba (NTT)" },
    ],
  },
  {
    island: "Kalimantan",
    plates: [
      { code: "KB", region: "Kalimantan Barat" },
      { code: "KH", region: "Kalimantan Tengah" },
      { code: "DA", region: "Kalimantan Selatan" },
      { code: "KT", region: "Kalimantan Timur" },
      { code: "KU", region: "Kalimantan Utara" },
    ],
  },
  {
    island: "Sulawesi",
    plates: [
      {
        code: "DB",
        region: "Manado, Minahasa, Bitung, Tomohon, Bolaang Mongondow",
      },
      { code: "DL", region: "Sangihe, Talaud, Sitaro" },
      { code: "DM", region: "Gorontalo" },
      { code: "DN", region: "Sulawesi Tengah" },
      { code: "DT", region: "Sulawesi Tenggara" },
      { code: "DD", region: "Sulawesi Selatan (Makassar dan sekitarnya)" },
      {
        code: "DW",
        region: "Sulawesi Selatan bagian tengah (Bone, Wajo, dan sekitarnya)",
      },
      { code: "DC", region: "Sulawesi Barat" },
    ],
  },
  {
    island: "Maluku & Papua",
    plates: [
      { code: "DE", region: "Maluku" },
      { code: "DG", region: "Maluku Utara" },
      { code: "PA", region: "Papua" },
      { code: "PB", region: "Papua Barat" },
      { code: "PY", region: "Papua Barat Daya" },
      { code: "PS", region: "Papua Selatan" },
      { code: "PT", region: "Papua Tengah" },
      { code: "PG", region: "Papua Pegunungan" },
    ],
  },
];

export const PLATE_REGIONS: PlateRegion[] = PLATE_GROUPS.flatMap(
  (group) => group.plates,
);

export const CITY_SUGGESTIONS = [
  "Jakarta Pusat",
  "Jakarta Selatan",
  "Jakarta Barat",
  "Jakarta Timur",
  "Jakarta Utara",
  "Tangerang",
  "Tangerang Selatan",
  "Bekasi",
  "Depok",
  "Bogor",
  "Bandung",
  "Semarang",
  "Yogyakarta",
  "Surakarta",
  "Surabaya",
  "Malang",
  "Denpasar",
  "Medan",
  "Pekanbaru",
  "Batam",
  "Palembang",
  "Bandar Lampung",
  "Padang",
  "Balikpapan",
  "Samarinda",
  "Banjarmasin",
  "Pontianak",
  "Makassar",
  "Manado",
  "Jayapura",
];

export const FEATURE_SUGGESTIONS = [
  "AC",
  "AC Double Blower",
  "Climate Control",
  "Airbag",
  "ABS",
  "EBD",
  "Vehicle Stability Control",
  "Hill Start Assist",
  "Kamera Mundur",
  "Kamera 360",
  "Sensor Parkir",
  "Keyless Entry",
  "Push Start Button",
  "Cruise Control",
  "Adaptive Cruise Control",
  "Lane Keeping Assist",
  "Blind Spot Monitor",
  "Sunroof",
  "Panoramic Roof",
  "Jok Kulit",
  "Jok Elektrik",
  "Head Unit Layar Sentuh",
  "Apple CarPlay",
  "Android Auto",
  "Wireless Charger",
  "Electric Tailgate",
  "LED Headlamp",
  "Velg Alloy",
];

export const DOCUMENT_SUGGESTIONS = [
  "STNK",
  "BPKB",
  "Faktur Pembelian",
  "Kwitansi Jual Beli",
  "Form A",
  "Surat Cek Fisik",
  "KIR",
  "Pajak Hidup",
  "KTP Asli Pemilik",
  "Buku Servis",
  "Buku Manual",
  "Kunci Cadangan",
  "Kartu Garansi",
];

export const MAX_FEATURES = 40;
export const MAX_FEATURE_LENGTH = 40;
export const MAX_DOCUMENTS = 20;
export const MAX_DOCUMENT_LENGTH = 40;

export function findPlate(code?: string | null) {
  if (!code) return undefined;
  return PLATE_REGIONS.find((plate) => plate.code === code.toUpperCase());
}

export function formatPlate(code?: string | null) {
  if (!code) return null;
  const plate = findPlate(code);
  return plate ? `${plate.code} (${plate.region})` : code;
}

export function formatOwner(count?: number | null) {
  if (count === null || count === undefined) return null;
  return OWNER_OPTIONS.find((option) => option.value === count)?.label ?? null;
}

export function formatSeats(seats?: number | null) {
  return seats ? `${seats} Kursi` : null;
}

export function formatEngine(cc?: number | null) {
  return cc ? `${cc.toLocaleString("id-ID")} cc` : null;
}

export function normalizeTag(value: string, maxLength: number) {
  return value.replace(/\s+/g, " ").trim().slice(0, maxLength);
}

export function hasTag(tags: string[], value: string) {
  const key = value.toLowerCase();
  return tags.some((tag) => tag.toLowerCase() === key);
}

export const normalizeFeature = (value: string) =>
  normalizeTag(value, MAX_FEATURE_LENGTH);

export const hasFeature = hasTag;

export function toOptionalInt(value: FormDataEntryValue | null, min = 1) {
  if (value === null || value === "") return null;
  const parsed = Math.round(Number(value));
  return Number.isFinite(parsed) && parsed >= min ? parsed : null;
}

export function toOptionalText(value: FormDataEntryValue | null) {
  const text = typeof value === "string" ? value.trim() : "";
  return text || null;
}
