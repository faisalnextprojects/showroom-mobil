import { createClient } from "@/lib/supabase/client";
import { buildInventoryHref, parseFilters } from "@/lib/inventory";
import type { Car, CarStatus } from "@/types/cars";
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

async function searchCars(criteria: SearchCriteria, limit = MAX_CARDS) {
  const supabase = createClient();

  let query = supabase
    .from("cars")
    .select("*", { count: "exact" })
    .in("status", RESULT_STATUSES);

  if (criteria.brand) query = query.ilike("brand", criteria.brand);

  for (const keyword of criteria.keywords) {
    query = query.or(
      `title.ilike.%${keyword}%,model.ilike.%${keyword}%,variant.ilike.%${keyword}%`,
    );
  }

  if (criteria.year) {
    query =
      criteria.yearMode === "min"
        ? query.gte("year", criteria.year)
        : query.eq("year", criteria.year);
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

  const order =
    criteria.sort === "price_asc"
      ? { column: "price", ascending: true }
      : criteria.sort === "price_desc"
        ? { column: "price", ascending: false }
        : { column: "created_at", ascending: false };

  const { data, count, error } = await query
    .order(order.column, { ascending: order.ascending })
    .order("id", { ascending: true })
    .range(0, limit - 1);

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

/**
 * Cari sesuai permintaan. Kalau kosong dan ada merek/model, longgarkan
 * tahun, lalu tahun + budget + kilometer, supaya user tetap dapat saran.
 */
export async function findCars(
  criteria: SearchCriteria,
): Promise<FindResult | null> {
  const attempts: SearchCriteria[] = [criteria];

  const canRelax = Boolean(criteria.brand) || criteria.keywords.length > 0;

  if (canRelax) {
    if (criteria.year) {
      attempts.push({ ...criteria, year: undefined, yearMode: undefined });
    }

    if (
      criteria.year ||
      criteria.minPrice ||
      criteria.maxPrice ||
      criteria.maxKm
    ) {
      attempts.push({
        ...criteria,
        year: undefined,
        yearMode: undefined,
        minPrice: undefined,
        maxPrice: undefined,
        maxKm: undefined,
      });
    }
  }

  const seen = new Set<string>();
  const unique = attempts.filter((attempt) => {
    const key = JSON.stringify(attempt);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  for (let index = 0; index < unique.length; index += 1) {
    const result = await searchCars(unique[index]);
    if (!result) return null;

    if (result.total > 0) {
      return { ...result, used: unique[index], relaxed: index > 0 };
    }
  }

  return { cars: [], total: 0, used: criteria, relaxed: false };
}

/** Link ke halaman inventaris dengan filter yang sesuai. */
export function buildInventoryLink(criteria: SearchCriteria) {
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
    sort: criteria.sort,
  });

  return buildInventoryHref(filters);
}
