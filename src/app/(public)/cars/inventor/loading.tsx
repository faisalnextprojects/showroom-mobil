import Image from "next/image";
import { CarCardSkeleton } from "@/components/sections/CarCard";
import { INVENTORY_GRID_CLASS } from "@/lib/inventory";

/**
 * Skeleton halaman inventaris.
 * Struktur, spacing, dan breakpoint disamakan dengan:
 *   - InventoryHero   (bar breadcrumb mobile, hero, bar tab kondisi)
 *   - InventoryFilter (layout="sidebar")
 *   - CarCard         (variant="dense", lewat CarCardSkeleton)
 *   - Pagination di page.tsx
 */

const PAGE_SIZE = 12; // sama dengan PAGE_SIZE di page.tsx

const SHIMMER_BASE =
  "relative overflow-hidden before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer_2s_infinite] before:bg-gradient-to-r before:from-transparent before:to-transparent";

const TONES = {
  light: "bg-line before:via-primary/70",
  dark: "bg-primary/15 before:via-primary/25",
} as const;

type Tone = keyof typeof TONES;

function Skeleton({
  className = "",
  tone = "light",
}: {
  className?: string;
  tone?: Tone;
}) {
  return (
    <div
      aria-hidden="true"
      className={`${SHIMMER_BASE} ${TONES[tone]} ${className}`}
    />
  );
}

const TABS = [
  { id: "all", width: "w-24 sm:w-28", active: true },
  { id: "new", width: "w-16 sm:w-20", active: false },
  { id: "used", width: "w-[4.5rem] sm:w-24", active: false },
];

const FILTER_FIELDS = [0, 1, 2, 3, 4];
const CARDS = Array.from({ length: PAGE_SIZE }, (_, index) => index);
const PAGINATION = [
  { id: "p1", width: "w-10" },
  { id: "p2", width: "w-10" },
  { id: "p3", width: "w-10" },
  { id: "p4", width: "w-10" },
  { id: "next", width: "w-28" },
];

function BreadcrumbSkeleton() {
  return (
    <div className="flex h-5 items-center gap-2">
      <Skeleton tone="dark" className="h-3.5 w-14" />
      <span aria-hidden="true" className="text-xs text-primary/40">
        ›
      </span>
      <Skeleton tone="dark" className="h-3.5 w-20" />
    </div>
  );
}

function HeroSkeleton() {
  return (
    <>
      {/* Breadcrumb mobile (di atas gambar) */}
      <div className="bg-secondary text-primary lg:hidden">
        <div className="mx-auto w-full max-w-[1800px] px-4 py-2.5 sm:px-8">
          <BreadcrumbSkeleton />
        </div>
      </div>

      {/* Hero: gambar & overlay sama persis dengan aslinya */}
      <header className="relative overflow-hidden">
        <Image
          src="/images/inventor/inventor_bg.webp"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-secondary/70" />

        <div className="relative mx-auto flex w-full max-w-[1800px] flex-col items-center px-4 py-4 text-center sm:px-8 sm:py-5 xl:px-12">
          {/* tinggi = line-height text-2xl / sm:text-3xl */}
          <Skeleton tone="dark" className="h-8 w-56 sm:h-9 sm:w-72" />
          {/* tinggi = line-height text-sm / sm:text-base */}
          <Skeleton tone="dark" className="mt-1 h-5 w-40 sm:h-6 sm:w-48" />
        </div>
      </header>

      {/* Bar biru: breadcrumb desktop + tab kondisi */}
      <div className="bg-secondary text-primary">
        <div className="mx-auto grid w-full max-w-[1800px] px-4 sm:px-8 lg:grid-cols-[1fr_auto_1fr] lg:items-center xl:px-12">
          <div className="hidden lg:block">
            <BreadcrumbSkeleton />
          </div>

          <nav className="overflow-x-auto">
            <ul className="flex items-center lg:justify-center">
              {TABS.map((tab) => (
                <li key={tab.id} className="shrink-0">
                  <div
                    className={`flex h-12 items-center border-b-4 px-4 sm:px-6 ${
                      tab.active ? "border-accent" : "border-transparent"
                    }`}
                  >
                    <Skeleton tone="dark" className={`h-3.5 ${tab.width}`} />
                  </div>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </>
  );
}

function SidebarSkeleton() {
  return (
    <aside
      aria-hidden="true"
      className="hidden lg:col-start-1 lg:row-start-2 lg:block lg:self-start"
    >
      {/* Judul "Filter" + Reset */}
      <div className="mb-3 flex items-end justify-between border-b-[3px] border-accent pb-1">
        <div className="flex h-9 items-center">
          <Skeleton className="h-6 w-24" />
        </div>
        <div className="flex h-5 items-center pb-1.5">
          <Skeleton className="h-4 w-10" />
        </div>
      </div>

      {/* 5 select (tinggi h-12, jarak gap-2) */}
      <div className="flex flex-col gap-2">
        {FILTER_FIELDS.map((item) => (
          <Skeleton key={item} className="h-12 w-full" />
        ))}
      </div>

      {/* Tombol "Terapkan Filter" */}
      <Skeleton className="mt-3 h-12 w-full" />

      <div className="mt-4 border-b-[3px] border-accent" />
    </aside>
  );
}

export default function Loading() {
  return (
    <main
      aria-busy="true"
      aria-label="Memuat inventaris mobil"
      className="min-h-screen bg-surface pb-20 pt-20 text-secondary"
    >
      <HeroSkeleton />

      <div className="mx-auto w-full max-w-[1800px] px-4 pt-4 sm:px-8 xl:px-12">
        <div className="grid gap-y-4 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-x-6 xl:grid-cols-[18rem_minmax(0,1fr)]">
          {/* Bar Filter + Urutkan */}
          <div
            aria-hidden="true"
            className="-mx-4 flex items-center gap-3 bg-surface px-4 py-2 sm:-mx-8 sm:justify-end sm:px-8 lg:col-span-2 lg:row-start-1 lg:mx-0 lg:bg-transparent lg:p-0"
          >
            <Skeleton className="h-12 w-24 shrink-0 lg:hidden" />
            <Skeleton className="h-12 min-w-0 flex-1 sm:w-60 sm:flex-none" />
          </div>

          <SidebarSkeleton />

          {/* Grid kartu + pagination */}
          <div className="min-w-0 lg:col-start-2 lg:row-start-2">
            <ul className={INVENTORY_GRID_CLASS}>
              {CARDS.map((item) => (
                <li key={item} className="flex">
                  <CarCardSkeleton variant="dense" />
                </li>
              ))}
            </ul>

            <div
              aria-hidden="true"
              className="mt-10 flex flex-wrap items-center justify-center gap-2"
            >
              {PAGINATION.map((item) => (
                <Skeleton key={item.id} className={`h-10 ${item.width}`} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
