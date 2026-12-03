"use client";

import Image from "next/image";
import Link from "next/link";
import type { MouseEvent } from "react";
import { Car } from "@/types/cars";
import { incrementCarViews } from "@/lib/actions/car";
import CarBadge from "@/components/sections/CarBadge";

type CardVariant = "default" | "dense" | "compact";

interface CarCardProps {
  car: Car;
  variant?: CardVariant;
}

const PLACEHOLDER_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 100 100'%3E%3Crect width='100%25' height='100%25' fill='%23f4f4f4'/%3E%3C/svg%3E";

const SHIMMER =
  "relative overflow-hidden before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer_2s_infinite] before:bg-gradient-to-r before:from-transparent before:via-primary/70 before:to-transparent";

const CARD_BASE =
  "overflow-hidden bg-primary shadow-sm transition-all duration-200";

const DESCRIPTION_ROW = "h-8 sm:h-9";

/**
 * Clip-path lingkaran bergerigi (seal/starburst).
 * TEETH   : jumlah gerigi
 * OUTER   : radius ujung gerigi (%)
 * INNER   : radius lekukan gerigi (%)
 */
const SCALLOP_CLIP = (() => {
  const TEETH = 18;
  const OUTER = 50;
  const INNER = 43;
  const points: string[] = [];

  for (let i = 0; i < TEETH * 2; i++) {
    const angle = (i * Math.PI) / TEETH - Math.PI / 2;
    const radius = i % 2 === 0 ? OUTER : INNER;
    const x = 50 + radius * Math.cos(angle);
    const y = 50 + radius * Math.sin(angle);
    points.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`);
  }

  return `polygon(${points.join(",")})`;
})();

const CARD_STYLES = {
  default: {
    header: "flex h-12 items-start justify-between gap-2 sm:h-[3.25rem]",
    brand:
      "min-w-0 truncate py-0.5 text-sm font-normal uppercase italic leading-tight text-secondary sm:text-base",
    priceBlock: "flex shrink-0 flex-col items-end gap-0.5",
    priceRow: "flex flex-row-reverse items-center gap-1.5 sm:flex-row",
    // padding sama di semua sisi (simetris)
    price: "p-1.5 text-sm sm:p-2 sm:text-base",
    strike: "text-[11px]",
    badge: "h-8 w-8 text-[10px] sm:h-9 sm:w-9 sm:text-xs",
    title:
      "flex items-end justify-between gap-2 border-b-2 border-accent pb-0.5",
    titleText: "flex-1 truncate text-base sm:text-xl",
    booked: "text-lg sm:text-xl",
    imageSizes: "(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw",
    skeleton: {
      brand: "mt-1 h-4 w-24 sm:w-32",
      priceBlock: "items-end",
      price: "h-8 w-24 sm:h-9 sm:w-28",
      strike: "w-16",
      titleBar: "mb-0.5 h-5 w-3/5 sm:h-6",
      metaBar: "mb-1 w-16 sm:w-20",
    },
  },
  dense: {
    header:
      "flex min-h-[4rem] flex-col gap-1 min-[1800px]:min-h-[3.25rem] min-[1800px]:flex-row min-[1800px]:items-start min-[1800px]:justify-between min-[1800px]:gap-2",
    brand:
      "min-w-0 break-words py-0.5 text-xs font-normal uppercase italic leading-tight text-secondary sm:text-sm min-[1800px]:text-base",
    priceBlock:
      "flex flex-col items-start gap-0.5 min-[1800px]:shrink-0 min-[1800px]:items-end",
    priceRow:
      "flex flex-row-reverse flex-wrap items-center gap-1 sm:flex-row min-[1800px]:gap-1.5",
    // padding sama di semua sisi (simetris)
    price: "p-1.5 text-xs sm:text-sm min-[1800px]:p-2 min-[1800px]:text-base",
    strike: "text-[10px] sm:text-[11px]",
    badge:
      "h-8 w-8 text-[10px] min-[1800px]:h-9 min-[1800px]:w-9 min-[1800px]:text-xs",
    title:
      "flex flex-col gap-0.5 border-b-2 border-accent pb-0.5 min-[1800px]:flex-row min-[1800px]:items-end min-[1800px]:justify-between min-[1800px]:gap-2",
    titleText:
      "break-words text-[13px] sm:text-base xl:text-[15px] min-[1800px]:flex-1 min-[1800px]:text-xl",
    booked: "text-base sm:text-xl",
    imageSizes: "(max-width: 1024px) 50vw, (max-width: 1280px) 30vw, 25vw",
    skeleton: {
      brand: "mt-0.5 h-3.5 w-20 sm:h-4 sm:w-24",
      priceBlock: "items-start min-[1800px]:items-end",
      price: "h-8 w-24 sm:w-28",
      strike: "w-14",
      titleBar: "mb-0.5 h-4 w-4/5 sm:h-5",
      metaBar: "mb-1 w-16 sm:w-20",
    },
  },
} as const;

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

function getCarCardData(car: Car) {
  const isBooked = car.status === "booked";

  const title = car.title || `${car.brand} ${car.model}`.trim();
  const brandName = car.brand || car.model || "Vehicle";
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

  const styles = CARD_STYLES[variant];

  return (
    <div className="flex h-full w-full flex-col bg-primary shadow-sm">
      <div className={`m-2 aspect-[16/10] bg-surface sm:m-2.5 ${SHIMMER}`} />

      <div className="flex flex-1 flex-col px-2 pb-2.5 sm:px-2.5 sm:pb-3">
        <div className={styles.header}>
          <div className={`bg-line ${styles.skeleton.brand} ${SHIMMER}`} />
          <div className={`flex flex-col gap-1 ${styles.skeleton.priceBlock}`}>
            <div className={`bg-line ${styles.skeleton.price} ${SHIMMER}`} />
            <div
              className={`h-2.5 bg-line ${styles.skeleton.strike} ${SHIMMER}`}
            />
          </div>
        </div>

        <div className={styles.title}>
          <div className={`bg-line ${styles.skeleton.titleBar} ${SHIMMER}`} />
          <div
            className={`h-3 bg-line ${styles.skeleton.metaBar} ${SHIMMER}`}
          />
        </div>

        <div className={`box-content space-y-1.5 pt-1.5 ${DESCRIPTION_ROW}`}>
          <div className={`h-2.5 w-full bg-line ${SHIMMER}`} />
          <div className={`h-2.5 w-2/3 bg-line ${SHIMMER}`} />
        </div>
      </div>
    </div>
  );
}

function BookedOverlay({ textClassName }: { textClassName: string }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-primary/70">
      <span
        className={`font-black uppercase tracking-[0.2em] text-secondary ${textClassName}`}
      >
        Booked
      </span>
    </div>
  );
}

/**
 * Badge diskon: lingkaran bergerigi, teks tepat di tengah.
 * Ukuran diatur lewat className (h-* w-* text-*).
 */
function DiscountBadge({
  percentage,
  className,
}: {
  percentage: number;
  className: string;
}) {
  return (
    <span
      style={{ clipPath: SCALLOP_CLIP }}
      className={`inline-flex shrink-0 items-center justify-center bg-red-600 font-extrabold uppercase leading-none tracking-tight text-primary ${className}`}
    >
      {percentage}%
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

export default function CarCard({ car, variant = "default" }: CarCardProps) {
  const isCompact = variant === "compact";
  const styles = variant === "dense" ? CARD_STYLES.dense : CARD_STYLES.default;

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

  if (isCompact) {
    return (
      <article className={`relative ${CARD_BASE} ${interactionClassName}`}>
        <Link {...linkProps} className={`flex flex-col ${linkStateClassName}`}>
          <figure className="relative m-1.5 h-28 overflow-hidden bg-surface sm:m-2 sm:h-40">
            {isBooked && <BookedOverlay textClassName="text-[10px]" />}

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

          {/* Di luar figure agar bisa keluar dari tepi gambar (efek ribbon) */}
          {car.condition && showPromotions && (
            <CarBadge condition={car.condition} size="compact" />
          )}

          <footer className="flex h-9 items-center justify-center gap-1.5 border-t-2 border-accent px-2">
            {showDiscount && (
              <DiscountBadge
                percentage={discountPercentage}
                className="h-7 w-7 text-[9px]"
              />
            )}
            <h3 className="truncate text-center text-[11px] font-bold uppercase tracking-tight text-secondary sm:text-sm">
              {title}
            </h3>
          </footer>
        </Link>
      </article>
    );
  }

  return (
    <article
      className={`relative flex h-full w-full flex-col ${CARD_BASE} ${interactionClassName}`}
    >
      <Link
        {...linkProps}
        className={`flex h-full flex-col ${linkStateClassName}`}
      >
        <figure className="relative m-2 aspect-[16/10] overflow-hidden bg-surface sm:m-2.5">
          {isBooked && <BookedOverlay textClassName={styles.booked} />}

          <Image
            src={imageSrc}
            alt={title}
            fill
            loading="lazy"
            decoding="async"
            quality={80}
            sizes={styles.imageSizes}
            className={imageClassName}
            unoptimized={isDataImage}
          />
        </figure>

        {/* Di luar figure agar bisa keluar dari tepi gambar (efek ribbon) */}
        {car.condition && showPromotions && (
          <CarBadge condition={car.condition} />
        )}

        <div className="flex flex-1 flex-col px-2 pb-2.5 sm:px-2.5 sm:pb-3">
          <header className={styles.header}>
            <p className={styles.brand}>{brandLabel}</p>

            <div className={styles.priceBlock}>
              <div className={styles.priceRow}>
                {showDiscount && (
                  <DiscountBadge
                    percentage={discountPercentage}
                    className={styles.badge}
                  />
                )}
                <data
                  value={finalPrice}
                  className={`whitespace-nowrap font-semibold leading-none ${styles.price} ${
                    isBooked
                      ? "bg-line text-muted"
                      : "bg-secondary text-primary"
                  }`}
                >
                  {formatIdr(finalPrice)}
                </data>
              </div>

              {showDiscount && (
                <del
                  className={`whitespace-nowrap font-medium leading-none text-muted ${styles.strike}`}
                >
                  {formatIdr(car.price || 0)}
                </del>
              )}
            </div>
          </header>

          <div className={styles.title}>
            <h3
              title={title}
              className={`min-w-0 font-bold uppercase leading-tight tracking-tight ${styles.titleText} ${
                isBooked ? "text-muted" : "text-secondary"
              }`}
            >
              {title}
            </h3>

            <MetadataList items={metadata} />
          </div>

          <p
            className={`box-content line-clamp-2 overflow-hidden pt-1.5 text-[10px] uppercase leading-4 text-secondary/80 sm:text-[11px] sm:leading-[1.125rem] ${DESCRIPTION_ROW}`}
          >
            {description}
          </p>
        </div>
      </Link>
    </article>
  );
}
