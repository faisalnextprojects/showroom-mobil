export const INVENTORY_PATH = "/cars/inventor";

export const INVENTORY_GRID_CLASS =
  "grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4 xl:gap-2";

export const CONDITION_FILTERS = [
  { label: "Semua Kondisi", value: "" },
  { label: "Mobil Baru", value: "New" },
  { label: "Mobil Bekas", value: "Used" },
] as const;

export type ConditionFilterValue = (typeof CONDITION_FILTERS)[number]["value"];

export type RawSearchParams = Record<string, string | string[] | undefined>;

export interface InventoryFilters {
  search: string;
  brand: string;
  condition: string;
  transmission: string;
  max_price: string;
  max_km: string;
  sort: string;
  page: number;
}

const FILTER_PARAM_KEYS = [
  "search",
  "brand",
  "condition",
  "transmission",
  "max_price",
  "max_km",
  "sort",
] as const;

const first = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value)?.trim() ?? "";

export const toPositiveNumber = (value: string) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
};

export function parseFilters(raw: RawSearchParams): InventoryFilters {
  return {
    search: first(raw.search),
    brand: first(raw.brand),
    condition: first(raw.condition),
    transmission: first(raw.transmission),
    max_price: first(raw.max_price),
    max_km: first(raw.max_km),
    sort: first(raw.sort),
    page: Math.max(1, Math.floor(toPositiveNumber(first(raw.page)) ?? 1)),
  };
}

export function buildInventoryHref(filters: InventoryFilters, page = 1) {
  const params = new URLSearchParams();

  FILTER_PARAM_KEYS.forEach((key) => {
    if (filters[key]) params.set(key, filters[key]);
  });

  if (page > 1) params.set("page", String(page));

  const query = params.toString();
  return query ? `${INVENTORY_PATH}?${query}` : INVENTORY_PATH;
}

export function getConditionHref(condition: ConditionFilterValue) {
  return condition
    ? `${INVENTORY_PATH}?condition=${condition}`
    : INVENTORY_PATH;
}

export function findConditionFilter(value: string) {
  const normalized = value.trim().toLowerCase();
  return CONDITION_FILTERS.find(
    (filter) => filter.value.toLowerCase() === normalized,
  );
}
