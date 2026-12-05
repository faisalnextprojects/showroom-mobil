"use client";

import { type ConditionType, CONDITION_LABELS } from "@/types/cars";

type BadgeSize = "default" | "compact";
type BadgePlacement = "overlay" | "static";

interface CarBadgeProps {
  condition: ConditionType;
  size?: BadgeSize;
  /**
   * "overlay": menempel di pojok kiri atas gambar (parent wajib `relative`).
   * "static": ikut alur layout, dipakai untuk menaruh badge tepat di atas foto.
   */
  placement?: BadgePlacement;
  className?: string;
}

const CONDITION_STYLES: Record<ConditionType, string> = {
  New: "bg-secondary-dark text-primary",
  Used: "bg-second text-primary",
  Exclusive: "bg-accent text-secondary",
};

const SIZE_STYLES: Record<BadgeSize, string> = {
  default:
    "py-1.5 pl-4 pr-8 text-sm font-bold sm:py-2 sm:pl-5 sm:pr-10 sm:text-base",
  compact: "py-1.5 pl-3 pr-6 text-xs font-bold sm:py-1 sm:pl-3 sm:pr-6",
};

// Ujung kanan miring: sisi atas lebih panjang dari sisi bawah
const SLANTED_EDGE =
  "[clip-path:polygon(0_0,100%_0,calc(100%_-_0.75rem)_100%,0_100%)]";

export default function CarBadge({
  condition,
  size = "default",
  placement = "overlay",
  className = "",
}: CarBadgeProps) {
  const wrapperClass =
    placement === "overlay"
      ? "pointer-events-none absolute left-0 top-0 z-10 flex"
      : "flex";

  return (
    <div className={`${wrapperClass} ${className}`}>
      <span
        className={`inline-flex items-center uppercase leading-none tracking-wider ${SLANTED_EDGE} ${CONDITION_STYLES[condition]} ${SIZE_STYLES[size]}`}
      >
        {CONDITION_LABELS[condition]}
      </span>
    </div>
  );
}
