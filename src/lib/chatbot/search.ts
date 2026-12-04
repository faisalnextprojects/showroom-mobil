import { createClient } from "@/lib/supabase/client";
import { buildInventoryHref, parseFilters } from "@/lib/inventory";
import type { Car, CarStatus } from "@/types/cars";
import { MODEL_ALIASES, findCategory } from "./config";
import { EMPTY_VOCAB, type ChatVocab, type SearchCriteria } from "./parser";

/** Asisten hanya merekomendasikan unit yang benar-benar masih tersedia. */
const RESULT_STATUSES: CarStatus[] = ["available"];

export const MAX_CARDS = 4;

/* ------------------------------ Katalog (kosakata) ------------------------------ */

const words = (value?: string | null) =>
  (value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

async function fetchCatalog(): Promise<ChatVocab> {
  try {
    const supabase = createClient();

    const { data, error } = await supabase
      .from("cars")
      .select("brand, model, variant")
      .in("status", RESULT_STATUSES);

    if (error || !data) return EMPTY_VOCAB;

    const brands = new Set<string>();
    const models = new Set<string>();

    for (const row of data) {
      const brand = row.brand?.trim();
      if (brand) brands.add(brand);

      words(row.model).forEach((word) => models.add(word));
      words(row.variant)
        .filter((word) => /^[a-z]{4,}$/.test(word))
        .forEach((word) => models.add(word));
    }

    return { brands: [...brands], models: [...models] };
  } catch {
    return EMPTY_VOCAB;
  }
}

let catalogPromise: Promise<ChatVocab> | null = null;

/** Daftar merek & model dari stok, dimuat sekali lalu disimpan. */
export function loadCatalog(): Promise<ChatVocab> {
  if (!catalogPromise) {
    catalogPromise = fetchCatalog().then((vocab) => {
      if (vocab === EMPTY_VOCAB) catalogPromise = null; // coba lagi nanti
      return vocab;
    });
  }

  return catalogPromise;
}

/* ------------------------------ Pencarian ------------------------------ */

/**
 * Satu kata kunci bisa tertulis berbeda di judul unit,
 * mis. "crv" juga harus menemukan "CR-V" dan "CR V".
 */
function keywordVariants(keyword: string) {
  const variants = new Set([keyword]);

  for (const [phrase, token] of Object.entries(MODEL_ALIASES)) {
    if (token !== keyword) continue;
    variants.add(phrase);
    variants.add(phrase.replace(/ /g, "-"));
  }

  return [...variants];
}

const ORDERS: Record<
  NonNullable<SearchCriteria["sort"]>,
  { column: string; ascending: boolean }
> = {
  price_asc: { column: "price", ascending: true },
  price_desc: { column: "price", ascending: false },
  year_desc: { column: "year", ascending: false },
  km_asc: { column: "mileage", ascending: true },
};

async function searchCars(
  criteria: SearchCriteria,
  limit = MAX_CARDS,
  offset = 0,
) {
  const supabase = createClient();

  let query = supabase
    .from("cars")
    .select("*", { count: "exact" })
    .in("status", RESULT_STATUSES);

  if (criteria.brand) query = query.ilike("brand", criteria.brand);

  for (const keyword of criteria.keywords) {
    const conditions = keywordVariants(keyword).flatMap((variant) => [
      `title.ilike.%${variant}%`,
      `model.ilike.%${variant}%`,
      `variant.ilike.%${variant}%`,
    ]);
    query = query.or(conditions.join(","));
  }

  const category = findCategory(criteria.category);
  if (category) {
    const conditions = [
      ...category.models.flatMap((model) => [
        `title.ilike.%${model}%`,
        `model.ilike.%${model}%`,
      ]),
      ...(category.brands ?? []).map((brand) => `brand.ilike.${brand}`),
    ];
    if (conditions.length > 0) query = query.or(conditions.join(","));
  }

  if (criteria.year) {
    if (criteria.yearMode === "min") {
      query = query.gte("year", criteria.year);
    } else if (criteria.yearMode === "max") {
      query = query.lte("year", criteria.year);
    } else if (criteria.yearMode === "range" && criteria.yearMax) {
      query = query.gte("year", criteria.year).lte("year", criteria.yearMax);
    } else {
      query = query.eq("year", criteria.year);
    }
  }

  if (criteria.condition) query = query.eq("condition", criteria.condition);
  if (criteria.fuel) query = query.eq("fuel_type", criteria.fuel);

  if (criteria.transmission === "automatic") {
    query = query.or(
      "transmission.ilike.%automatic%,transmission.ilike.%otomatis%,transmission.ilike.%cvt%",
    );
  } else if (criteria.transmission === "manual") {
    query = query.ilike("transmission", "%manual%");
  }

  if (criteria.minPrice) query = query.gte("price", criteria.minPrice);
  if (criteria.maxPrice) query = query.lte("price", criteria.maxPrice);
  if (criteria.maxKm) query = query.lte("mileage", criteria.maxKm);

  const order = (criteria.sort && ORDERS[criteria.sort]) || {
    column: "created_at",
    ascending: false,
  };

  const { data, count, error } = await query
    .order(order.column, { ascending: order.ascending })
    .order("id", { ascending: true })
    .range(offset, offset + limit - 1);

  if (error) {
    console.error("Chat search failed:", error.message);
    return null;
  }

  return {
    cars: (data ?? []) as unknown as Car[],
    total: count ?? 0,
  };
}

export interface FindResult {
  cars: Car[];
  total: number;
  /** Kriteria yang akhirnya dipakai (bisa lebih longgar dari permintaan). */
  used: SearchCriteria;
  relaxed: boolean;
}

/** Urutan kriteria yang dicoba: permintaan asli, lalu dilonggarkan sedikit demi sedikit. */
function buildAttempts(criteria: SearchCriteria): SearchCriteria[] {
  const attempts: SearchCriteria[] = [criteria];

  const hasSubject =
    Boolean(criteria.brand) ||
    criteria.keywords.length > 0 ||
    Boolean(criteria.category);
  const hasRange = Boolean(
    criteria.minPrice || criteria.maxPrice || criteria.maxKm,
  );

  const withoutYear: SearchCriteria = {
    ...criteria,
    year: undefined,
    yearMax: undefined,
    yearMode: undefined,
  };

  // Budget terlalu rendah: tampilkan yang paling murah supaya tetap ada saran.
  const withoutRange: SearchCriteria = {
    ...withoutYear,
    minPrice: undefined,
    maxPrice: undefined,
    maxKm: undefined,
    sort: criteria.sort ?? (criteria.maxPrice ? "price_asc" : undefined),
  };

  const withoutAttributes: SearchCriteria = {
    ...withoutRange,
    condition: undefined,
    transmission: undefined,
    fuel: undefined,
  };

  if (hasSubject && criteria.year) attempts.push(withoutYear);
  if (criteria.year || hasRange) attempts.push(withoutRange);

  if (
    hasSubject &&
    (criteria.condition || criteria.transmission || criteria.fuel)
  ) {
    attempts.push(withoutAttributes);
  }

  return attempts;
}

/**
 * Cari sesuai permintaan. Kalau kosong, longgarkan tahun, lalu
 * tahun + budget + kilometer, lalu kondisi/transmisi, supaya user tetap
 * dapat saran. `offset` dipakai untuk menampilkan halaman berikutnya
 * dari kriteria yang sudah pasti (tanpa pelonggaran lagi).
 */
export async function findCars(
  criteria: SearchCriteria,
  offset = 0,
): Promise<FindResult | null> {
  const attempts = offset > 0 ? [criteria] : buildAttempts(criteria);

  const seen = new Set<string>();
  const unique = attempts.filter((attempt) => {
    const key = JSON.stringify(attempt);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  for (let index = 0; index < unique.length; index += 1) {
    const result = await searchCars(unique[index], MAX_CARDS, offset);
    if (!result) return null;

    if (result.total > 0) {
      return { ...result, used: unique[index], relaxed: index > 0 };
    }
  }

  return { cars: [], total: 0, used: criteria, relaxed: false };
}

/** Link ke halaman inventaris dengan filter yang sesuai. */
export function buildInventoryLink(criteria: SearchCriteria) {
  const sort =
    criteria.sort === "price_asc" || criteria.sort === "price_desc"
      ? criteria.sort
      : undefined;

  const filters = parseFilters({
    brand: criteria.brand,
    search: criteria.keywords[0],
    condition: criteria.condition,
    transmission:
      criteria.transmission === "automatic"
        ? "Automatic Transmission"
        : criteria.transmission === "manual"
          ? "Manual Transmission"
          : undefined,
    max_price: criteria.maxPrice ? String(criteria.maxPrice) : undefined,
    max_km: criteria.maxKm ? String(criteria.maxKm) : undefined,
    sort,
  });

  return buildInventoryHref(filters);
}
