"use client";

import { type ConditionType, CONDITION_LABELS } from "@/types/cars";

type BadgeSize = "default" | "compact";

interface CarBadgeProps {
  condition: ConditionType;
  size?: BadgeSize;
  className?: string;
}

const CONDITION_STYLES: Record<ConditionType, string> = {
  New: "bg-secondary text-primary",
  Used: "bg-second text-primary", // cek: kemungkinan maksudnya bg-secondary / warna lain
  Exclusive: "bg-accent text-secondary",
};

const SIZE_STYLES: Record<
  BadgeSize,
  { top: string; label: string; fold: string }
> = {
  default: {
    top: "top-1.5 sm:top-2.5",
    label:
      "py-1 pl-3.5 pr-6 text-xs font-bold sm:py-2 sm:pl-6 sm:pr-10 sm:text-base",
    fold: "h-1.5 w-1.5 sm:h-2.5 sm:w-2.5",
  },
  compact: {
    top: "top-1.5 sm:top-2",
    label: "py-1 pl-4 pr-6 text-[11px] font-bold sm:text-xs",
    fold: "h-1.5 w-1.5 sm:h-2 sm:w-2",
  },
};

const SLANTED_EDGE =
  "[clip-path:polygon(0_0,100%_0,calc(100%_-_0.75rem)_72%,calc(100%_-_0.75rem)_100%,0_100%)]";

// Segitiga lipatan: menempel di bawah badge, rapat ke tepi gambar
const FOLD_SHAPE = "[clip-path:polygon(0_0,100%_0,100%_100%)]";

export default function CarBadge({
  condition,
  size = "default",
  className = "",
}: CarBadgeProps) {
  const sizeStyles = SIZE_STYLES[size];
  const colorStyles = CONDITION_STYLES[condition];

  return (
    <div
      className={`pointer-events-none absolute left-0 z-10 flex ${sizeStyles.top} ${className}`}
    >
      {/* Lipatan ribbon (versi lebih gelap dari warna badge) */}
      <span
        aria-hidden="true"
        className={`absolute left-0 top-full ${sizeStyles.fold} ${FOLD_SHAPE} ${colorStyles} [filter:brightness(0.6)]`}
      />

      {/* Badge utama */}
      <span
        className={`inline-flex items-center uppercase leading-none tracking-wider ${SLANTED_EDGE} ${colorStyles} ${sizeStyles.label}`}
      >
        {CONDITION_LABELS[condition]}
      </span>
    </div>
  );
}
