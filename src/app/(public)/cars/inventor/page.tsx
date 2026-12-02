import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { createPublicClient } from "@/lib/supabase/public";
import Breadcrumb from "@/components/common/Breadcrumb";
import CarCard from "@/components/sections/CarCard";
import InventoryFilter from "@/components/sections/InventoryFilter";
import type { Car } from "@/types/cars";

export const metadata: Metadata = {
  title: "Inventaris Mobil",
  description:
    "Jelajahi seluruh inventaris mobil kami. Filter berdasarkan merek, kondisi, transmisi, harga, dan jarak tempuh.",
};

/* -------------------------------------------------------------------------- */
/*  Constants                                                                  */
/* -------------------------------------------------------------------------- */

const INVENTORY_PATH = "/cars/inventor";
const PAGE_SIZE = 12;

/** Harus sama dengan grid skeleton di InventoryFilter (layout="sidebar"). */
const GRID_CLASS =
  "grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 min-[1400px]:grid-cols-4";

const SORT_ORDERS = {
  newest: { column: "created_at", ascending: false },
  price_asc: { column: "price", ascending: true },
  price_desc: { column: "price", ascending: false },
  year_desc: { column: "year", ascending: false },
  year_asc: { column: "year", ascending: true },
} as const;

type SortKey = keyof typeof SORT_ORDERS;

/** Nilai filter transmisi -> kata kunci yang dicocokkan di kolom transmission. */
const TRANSMISSION_KEYWORDS: Record<string, string[]> = {
  "Automatic Transmission": ["automatic", "otomatis"],
  "Manual Transmission": ["manual"],
  Hybrid: ["hybrid", "hibrida"],
};

/* -------------------------------------------------------------------------- */
/*  Types & helpers                                                            */
/* -------------------------------------------------------------------------- */

type RawSearchParams = Record<string, string | string[] | undefined>;

interface InventoryPageProps {
  searchParams: Promise<RawSearchParams>;
}

interface InventoryFilters {
  search: string;
  brand: string;
  condition: string;
  transmission: string;
  max_price: string;
  max_km: string;
  sort: string;
  page: number;
}

const first = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value)?.trim() ?? "";

const toPositiveNumber = (value: string) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
};

function parseFilters(raw: RawSearchParams): InventoryFilters {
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

function buildHref(filters: InventoryFilters, page: number) {
  const params = new URLSearchParams();

  (
    [
      "search",
      "brand",
      "condition",
      "transmission",
      "max_price",
      "max_km",
      "sort",
    ] as const
  ).forEach((key) => {
    if (filters[key]) params.set(key, filters[key]);
  });

  if (page > 1) params.set("page", String(page));

  const query = params.toString();
  return query ? `${INVENTORY_PATH}?${query}` : INVENTORY_PATH;
}

function getPageItems(current: number, total: number) {
  const pages = [1, total, current - 1, current, current + 1]
    .filter((page) => page >= 1 && page <= total)
    .filter((page, index, all) => all.indexOf(page) === index)
    .sort((a, b) => a - b);

  const items: (number | "ellipsis")[] = [];
  pages.forEach((page, index) => {
    if (index > 0 && page - pages[index - 1] > 1) items.push("ellipsis");
    items.push(page);
  });

  return items;
}

/* -------------------------------------------------------------------------- */
/*  Data                                                                       */
/* -------------------------------------------------------------------------- */

async function getInventory(filters: InventoryFilters) {
  const supabase = createPublicClient();

  const from = (filters.page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let query = supabase
    .from("cars")
    .select("*", { count: "exact" })
    .in("status", ["available", "booked"]);

  if (filters.brand) query = query.ilike("brand", filters.brand);
  if (filters.condition) query = query.ilike("condition", filters.condition);

  const keywords = TRANSMISSION_KEYWORDS[filters.transmission];
  if (keywords) {
    query = query.or(
      keywords.map((keyword) => `transmission.ilike.%${keyword}%`).join(","),
    );
  }

  const maxPrice = toPositiveNumber(filters.max_price);
  if (maxPrice) query = query.lte("price", maxPrice);

  const maxKm = toPositiveNumber(filters.max_km);
  if (maxKm) query = query.lte("mileage", maxKm);

  // Karakter , ( ) % merusak sintaks filter .or() milik PostgREST.
  const search = filters.search.replace(/[,()%*]/g, " ").trim();
  if (search) {
    query = query.or(
      `title.ilike.%${search}%,brand.ilike.%${search}%,model.ilike.%${search}%`,
    );
  }

  const sort = SORT_ORDERS[filters.sort as SortKey] ?? SORT_ORDERS.newest;

  const { data, count, error } = await query
    .order(sort.column, { ascending: sort.ascending })
    .order("id", { ascending: true })
    .range(from, to);

  if (error) {
    console.error("Failed to fetch inventory:", error.message);
    return { cars: [] as Car[], total: 0 };
  }

  return { cars: (data ?? []) as unknown as Car[], total: count ?? 0 };
}

/* -------------------------------------------------------------------------- */
/*  Parts                                                                      */
/* -------------------------------------------------------------------------- */

const PAGE_BUTTON =
  "inline-flex h-10 min-w-10 items-center justify-center border px-3 text-xs font-bold uppercase tracking-wider transition-colors";

function Pagination({
  filters,
  totalPages,
}: {
  filters: InventoryFilters;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;

  const { page } = filters;

  return (
    <nav
      aria-label="Halaman inventaris"
      className="mt-10 flex flex-wrap items-center justify-center gap-2"
    >
      {page > 1 && (
        <Link
          href={buildHref(filters, page - 1)}
          className={`${PAGE_BUTTON} border-line bg-primary text-secondary hover:border-secondary`}
        >
          Sebelumnya
        </Link>
      )}

      {getPageItems(page, totalPages).map((item, index) =>
        item === "ellipsis" ? (
          <span
            key={`ellipsis-${index}`}
            aria-hidden="true"
            className="px-1 text-muted"
          >
            …
          </span>
        ) : (
          <Link
            key={item}
            href={buildHref(filters, item)}
            aria-current={item === page ? "page" : undefined}
            className={`${PAGE_BUTTON} ${
              item === page
                ? "border-secondary bg-secondary text-primary"
                : "border-line bg-primary text-secondary hover:border-secondary"
            }`}
          >
            {item}
          </Link>
        ),
      )}

      {page < totalPages && (
        <Link
          href={buildHref(filters, page + 1)}
          className={`${PAGE_BUTTON} border-line bg-primary text-secondary hover:border-secondary`}
        >
          Berikutnya
        </Link>
      )}
    </nav>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center bg-primary px-6 py-16 text-center shadow-sm">
      <h2 className="text-lg font-extrabold uppercase tracking-tight text-secondary">
        Tidak ada mobil yang cocok
      </h2>
      <p className="mt-2 max-w-md text-sm text-muted">
        Ubah atau atur ulang filter untuk melihat unit lainnya.
      </p>
      <Link
        href={INVENTORY_PATH}
        className="mt-6 inline-flex h-12 items-center justify-center bg-accent px-8 text-sm font-extrabold uppercase italic tracking-wider text-secondary transition-colors hover:bg-accent-dark"
      >
        Atur ulang filter
      </Link>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                       */
/* -------------------------------------------------------------------------- */

export default async function InventoryPage({
  searchParams,
}: InventoryPageProps) {
  const filters = parseFilters(await searchParams);
  const { cars, total } = await getInventory(filters);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <main className="min-h-screen bg-surface pb-20 pt-28 text-secondary sm:pt-32">
      <Breadcrumb
        items={[
          { label: "Beranda", href: "/cars" },
          { label: "Inventaris", href: INVENTORY_PATH },
        ]}
        className="mb-6"
        containerClassName="mx-auto w-full max-w-[1800px] px-4 sm:px-8 xl:px-12"
      />

      <Suspense fallback={null}>
        <InventoryFilter
          layout="sidebar"
          heading={
            <>
            </>
          }
        >
          {cars.length > 0 ? (
            <>
              <ul className={GRID_CLASS}>
                {cars.map((car) => (
                  <li key={car.id} className="flex">
                    <CarCard car={car} />
                  </li>
                ))}
              </ul>

              <Pagination filters={filters} totalPages={totalPages} />
            </>
          ) : (
            <EmptyState />
          )}
        </InventoryFilter>
      </Suspense>
    </main>
  );
}
