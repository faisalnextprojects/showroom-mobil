"use client";

import Image from "next/image";
import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";
import { Car } from "@/types/cars";
import { incrementCarViews } from "@/lib/actions/car";
import CarBadge from "@/components/sections/CarBadge";

/* -------------------------------------------------------------------------- */
/*  Types & constants                                                          */
/* -------------------------------------------------------------------------- */

type CardVariant = "default" | "compact";

interface CarCardProps {
  car: Car;
  variant?: CardVariant;
}

const PLACEHOLDER_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 100 100'%3E%3Crect width='100%25' height='100%25' fill='%23f4f4f4'/%3E%3C/svg%3E";

const SHIMMER =
  "relative overflow-hidden before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer_2s_infinite] before:bg-gradient-to-r before:from-transparent before:via-primary/70 before:to-transparent";

/**
 * Tinggi setiap baris dibuat TETAP (fixed) supaya semua card punya struktur
 * yang sama persis. Garis border kuning di bawah judul dan seluruh elemen
 * lain akan selalu sejajar antar card, berapa pun panjang deskripsinya.
 * Dipakai bersama oleh card asli dan skeleton agar ukurannya selalu sinkron.
 */
const ROW = {
  header: "h-10 sm:h-11", // ruang untuk harga + harga coret di bawahnya
  title: "h-9 sm:h-11",
  description: "h-8 sm:h-9",
} as const;

const CARD_BASE =
  "overflow-hidden bg-primary shadow-sm transition-all duration-200";

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const formatIdr = (value: number) => `IDR ${value.toLocaleString("id-ID")}`;

function formatTransmission(transmission?: string | null) {
  if (!transmission) return null;

  const normalized = transmission.toLowerCase();

  if (normalized.includes("manual")) return "MT";
  if (normalized.includes("automatic") || normalized.includes("otomatis")) {
    return "AT";
  }

  return transmission;
}

function formatMileage(mileage: Car["mileage"]) {
  if (typeof mileage === "number") {
    return `${mileage.toLocaleString("id-ID")} km`;
  }

  return mileage || null;
}

function calculatePricing(price: number, discount: number) {
  let discountAmount = 0;
  let discountPercentage = 0;

  if (discount > 0 && price > 0) {
    if (discount <= 100) {
      discountPercentage = discount;
      discountAmount = Math.round((price * discount) / 100);
    } else {
      discountAmount = discount;
      discountPercentage = Math.min(
        100,
        Math.max(0, Math.round((discount / price) * 100)),
      );
    }
  }

  return {
    hasDiscount: discountAmount > 0,
    discountPercentage,
    finalPrice: Math.max(0, price - discountAmount),
  };
}

/** Menyiapkan semua data tampilan agar komponen utama tetap bersih. */
function getCarCardData(car: Car) {
  const isBooked = car.status === "booked";

  const title = car.title || `${car.brand} ${car.model}`.trim();
  const brandName = car.brand || car.model || "Vehicle";
  // Contoh: "1970 Chevrolet" (sama seperti referensi)
  const brandLabel = [car.year, brandName].filter(Boolean).join(" ");

  const imageSrc = car.images?.[0] || car.image_url || PLACEHOLDER_IMAGE;

  const metadata = [
    formatMileage(car.mileage),
    formatTransmission(car.transmission),
  ].filter(Boolean) as string[];

  return {
    isBooked,
    showPromotions: !isBooked,
    title,
    brandLabel,
    description: car.description?.trim() || "",
    targetUrl: `/cars/${car.slug || car.id}`,
    imageSrc,
    isDataImage: imageSrc.startsWith("data:"),
    metadata,
    pricing: calculatePricing(car.price || 0, car.discount_price || 0),
  };
}

/* -------------------------------------------------------------------------- */
/*  Skeleton                                                                   */
/* -------------------------------------------------------------------------- */

export function CarCardSkeleton({
  variant = "default",
}: {
  variant?: CardVariant;
}) {
  if (variant === "compact") {
    return (
      <div className="flex w-full flex-col bg-primary shadow-sm">
        <div className={`m-1.5 h-28 bg-surface sm:m-2 sm:h-40 ${SHIMMER}`} />
        <div className="flex h-9 items-center justify-center border-t-2 border-accent px-2">
          <div className={`h-3 w-20 bg-line sm:w-28 ${SHIMMER}`} />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col bg-primary shadow-sm">
      <div className={`m-2 aspect-[16/10] bg-surface sm:m-2.5 ${SHIMMER}`} />

      <div className="flex flex-1 flex-col px-2 pb-2.5 sm:px-2.5 sm:pb-3">
        <div className={`flex items-start justify-between gap-2 ${ROW.header}`}>
          <div className={`mt-1 h-4 w-24 bg-line sm:w-32 ${SHIMMER}`} />
          <div className="flex flex-col items-end gap-1">
            <div className={`h-6 w-24 bg-line sm:w-28 ${SHIMMER}`} />
            <div className={`h-2.5 w-16 bg-line ${SHIMMER}`} />
          </div>
        </div>

        <div
          className={`flex items-center justify-between gap-2 border-b-2 border-accent pb-1 ${ROW.title}`}
        >
          <div className={`h-5 w-3/5 bg-line sm:h-6 ${SHIMMER}`} />
          <div className={`h-3 w-16 bg-line sm:w-20 ${SHIMMER}`} />
        </div>

        <div className={`box-content space-y-1.5 pt-2 ${ROW.description}`}>
          <div className={`h-2.5 w-full bg-line ${SHIMMER}`} />
          <div className={`h-2.5 w-2/3 bg-line ${SHIMMER}`} />
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Small presentational parts                                                 */
/* -------------------------------------------------------------------------- */

function BookedOverlay({ compact = false }: { compact?: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-primary/70">
      <span
        className={`font-black uppercase tracking-[0.2em] text-secondary ${
          compact ? "text-[10px]" : "text-lg sm:text-xl"
        }`}
      >
        Booked
      </span>
    </div>
  );
}

function BadgeAnchor({ children }: { children: ReactNode }) {
  return (
    <div className="pointer-events-none absolute left-0 top-0 z-10">
      {children}
    </div>
  );
}

function DiscountBadge({
  percentage,
  compact = false,
}: {
  percentage: number;
  compact?: boolean;
}) {
  return (
    <span
      className={`shrink-0 bg-red-600 font-extrabold uppercase tracking-wider text-primary ${
        compact
          ? "px-1.5 py-0.5 text-[9px]"
          : "px-2 py-0.5 text-[11px] sm:text-xs"
      }`}
    >
      -{percentage}%
    </span>
  );
}

function MetadataList({ items }: { items: string[] }) {
  if (items.length === 0) return null;

  return (
    <ul className="flex shrink-0 items-center text-[10px] font-medium uppercase italic tracking-wide text-muted sm:text-[11px]">
      {items.map((item, index) => (
        <li
          key={item}
          className={`flex items-center whitespace-nowrap ${
            index > 0
              ? "before:mx-1 before:h-2.5 before:w-px before:bg-line sm:before:mx-1.5"
              : ""
          }`}
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

/* -------------------------------------------------------------------------- */
/*  Main component                                                             */
/* -------------------------------------------------------------------------- */

export default function CarCard({ car, variant = "default" }: CarCardProps) {
  const isCompact = variant === "compact";

  const {
    isBooked,
    showPromotions,
    title,
    brandLabel,
    description,
    targetUrl,
    imageSrc,
    isDataImage,
    metadata,
    pricing: { hasDiscount, discountPercentage, finalPrice },
  } = getCarCardData(car);

  const showDiscount = hasDiscount && showPromotions;

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (isBooked) {
      event.preventDefault();
      return;
    }

    if (car.id) {
      incrementCarViews(car.id).catch(() => {});
    }
  };

  const linkProps = {
    href: isBooked ? "#" : targetUrl,
    prefetch: !isBooked,
    onClick: handleClick,
    "aria-disabled": isBooked,
    tabIndex: isBooked ? -1 : undefined,
  };

  const imageClassName = `object-cover ${isBooked ? "grayscale opacity-50" : ""}`;
  const interactionClassName = isBooked
    ? "cursor-not-allowed opacity-75"
    : "hover:translate-y-0.5 hover:shadow-md";
  const linkStateClassName = isBooked ? "pointer-events-none select-none" : "";

  /* ------------------------------ Compact card ----------------------------- */
  if (isCompact) {
    return (
      <article className={`${CARD_BASE} ${interactionClassName}`}>
        <Link {...linkProps} className={`flex flex-col ${linkStateClassName}`}>
          <figure className="relative m-1.5 h-28 overflow-hidden bg-surface sm:m-2 sm:h-40">
            {car.condition && showPromotions && (
              <BadgeAnchor>
                <CarBadge condition={car.condition} size="compact" />
              </BadgeAnchor>
            )}

            {isBooked && <BookedOverlay compact />}

            <Image
              src={imageSrc}
              alt={title}
              fill
              loading="lazy"
              decoding="async"
              quality={60}
              sizes="(max-width: 640px) 144px, 240px"
              className={imageClassName}
              unoptimized={isDataImage}
            />
          </figure>

          <footer className="flex h-9 items-center justify-center gap-1.5 border-t-2 border-accent px-2">
            {showDiscount && (
              <DiscountBadge percentage={discountPercentage} compact />
            )}
            <h3 className="truncate text-center text-[11px] font-bold uppercase tracking-tight text-secondary sm:text-sm">
              {title}
            </h3>
          </footer>
        </Link>
      </article>
    );
  }

  /* ------------------------------ Default card ----------------------------- */
  return (
    <article
      className={`relative flex h-full w-full flex-col ${CARD_BASE} ${interactionClassName}`}
    >
      <Link
        {...linkProps}
        className={`flex h-full flex-col ${linkStateClassName}`}
      >
        <figure className="relative m-2 aspect-[16/10] overflow-hidden bg-surface sm:m-2.5">
          {car.condition && showPromotions && (
            <BadgeAnchor>
              <CarBadge condition={car.condition} />
            </BadgeAnchor>
          )}

          {isBooked && <BookedOverlay />}

          <Image
            src={imageSrc}
            alt={title}
            fill
            loading="lazy"
            decoding="async"
            quality={80}
            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
            className={imageClassName}
            unoptimized={isDataImage}
          />
        </figure>

        <div className="flex flex-1 flex-col px-2 pb-2.5 sm:px-2.5 sm:pb-3">
          {/* Baris 1 — Tahun + brand (italic) & harga (harga coret di bawahnya) */}
          <header
            className={`flex items-start justify-between gap-2 ${ROW.header}`}
          >
            <p className="min-w-0 truncate pt-0.5 text-sm font-normal uppercase italic text-secondary sm:text-base">
              {brandLabel}
            </p>

            <div className="flex shrink-0 flex-col items-end gap-0.5">
              <div className="flex items-center gap-1.5">
                {showDiscount && (
                  <DiscountBadge percentage={discountPercentage} />
                )}
                <data
                  value={finalPrice}
                  className={`whitespace-nowrap px-2 py-0.5 text-sm font-semibold leading-tight sm:text-base ${
                    isBooked
                      ? "bg-line text-muted"
                      : "bg-secondary text-primary"
                  }`}
                >
                  {formatIdr(finalPrice)}
                </data>
              </div>

              {showDiscount && (
                <del className="whitespace-nowrap text-[11px] font-medium leading-none text-muted">
                  {formatIdr(car.price || 0)}
                </del>
              )}
            </div>
          </header>

          {/* Baris 2 — Judul (bold) + km/transmisi sejajar, garis kuning di bawah */}
          <div
            className={`flex items-center justify-between gap-2 border-b-2 border-accent pb-1 ${ROW.title}`}
          >
            <h3
              title={title}
              className={`min-w-0 flex-1 truncate text-base font-bold uppercase leading-tight tracking-tight sm:text-xl ${
                isBooked ? "text-muted" : "text-secondary"
              }`}
            >
              {title}
            </h3>

            <MetadataList items={metadata} />
          </div>

          {/* Baris 3 — Deskripsi (maks. 2 baris, tinggi tetap) */}
          <p
            className={`box-content line-clamp-2 overflow-hidden pt-2 text-[10px] uppercase leading-4 text-secondary/80 sm:text-[11px] sm:leading-[1.125rem] ${ROW.description}`}
          >
            {description}
          </p>
        </div>
      </Link>
    </article>
  );
}
