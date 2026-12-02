import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { createPublicClient } from "@/lib/supabase/public";
import CarCard from "@/components/sections/CarCard";
import InventoryFilter from "@/components/sections/InventoryFilter";
import InventoryHero from "@/components/sections/InventoryHero";
import {
  CONDITION_FILTERS,
  INVENTORY_GRID_CLASS,
  INVENTORY_PATH,
  buildInventoryHref,
  findConditionFilter,
  parseFilters,
  toPositiveNumber,
  type InventoryFilters,
  type RawSearchParams,
} from "@/lib/inventory";
import type { Car } from "@/types/cars";

export const metadata: Metadata = {
  title: "Inventaris Mobil",
  description:
    "Jelajahi seluruh inventaris mobil kami. Filter berdasarkan merek, kondisi, transmisi, harga, dan jarak tempuh.",
};

const PAGE_SIZE = 12;

const BREADCRUMBS = [
  { label: "Beranda", href: "/cars" },
  { label: "Inventaris", href: INVENTORY_PATH },
];

const SORT_ORDERS = {
  newest: { column: "created_at", ascending: false },
  price_asc: { column: "price", ascending: true },
  price_desc: { column: "price", ascending: false },
  year_desc: { column: "year", ascending: false },
  year_asc: { column: "year", ascending: true },
} as const;

type SortKey = keyof typeof SORT_ORDERS;

const TRANSMISSION_KEYWORDS: Record<string, string[]> = {
  "Automatic Transmission": ["automatic", "otomatis"],
  "Manual Transmission": ["manual"],
  Hybrid: ["hybrid", "hibrida"],
};

interface InventoryPageProps {
  searchParams: Promise<RawSearchParams>;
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

const PAGE_BUTTON =
  "inline-flex h-10 min-w-10 items-center justify-center border px-3 text-xs font-bold uppercase tracking-wider transition-colors";

const PAGE_BUTTON_IDLE =
  "border-line bg-primary text-secondary hover:border-secondary";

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
          href={buildInventoryHref(filters, page - 1)}
          className={`${PAGE_BUTTON} ${PAGE_BUTTON_IDLE}`}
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
            href={buildInventoryHref(filters, item)}
            aria-current={item === page ? "page" : undefined}
            className={`${PAGE_BUTTON} ${
              item === page
                ? "border-secondary bg-secondary text-primary"
                : PAGE_BUTTON_IDLE
            }`}
          >
            {item}
          </Link>
        ),
      )}

      {page < totalPages && (
        <Link
          href={buildInventoryHref(filters, page + 1)}
          className={`${PAGE_BUTTON} ${PAGE_BUTTON_IDLE}`}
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

export default async function InventoryPage({
  searchParams,
}: InventoryPageProps) {
  const filters = parseFilters(await searchParams);
  const { cars, total } = await getInventory(filters);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const activeCondition = findConditionFilter(filters.condition);
  const title = activeCondition?.value
    ? activeCondition.label
    : "Inventaris Mobil";

  const tabs = CONDITION_FILTERS.map((tab) => ({
    label: tab.label,
    href: buildInventoryHref({ ...filters, condition: tab.value }),
    isActive: tab.value === activeCondition?.value,
  }));

  return (
    <main className="min-h-screen bg-surface pb-20 pt-20 text-secondary">
      <InventoryHero
        title={title}
        total={total}
        breadcrumbs={BREADCRUMBS}
        tabs={tabs}
      />

      <Suspense fallback={null}>
        <InventoryFilter layout="sidebar">
          {cars.length > 0 ? (
            <>
              <ul className={INVENTORY_GRID_CLASS}>
                {cars.map((car) => (
                  <li key={car.id} className="flex">
                    <CarCard car={car} variant="dense" />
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
