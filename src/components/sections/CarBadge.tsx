"use client";

import { type ConditionType, CONDITION_LABELS } from "@/types/cars";

type BadgeSize = "default" | "compact";

interface CarBadgeProps {
  condition: ConditionType;
  size?: BadgeSize;
  /** True: badge keluar dari tepi kiri gambar (parent wajib `relative` tanpa `overflow-hidden`) */
  overhang?: boolean;
  className?: string;
}

const CONDITION_STYLES: Record<ConditionType, string> = {
  New: "bg-secondary text-primary",
  Used: "bg-second text-primary",
  Exclusive: "bg-accent text-secondary",
};

interface SizeStyle {
  inset: string;
  overhang: string;
  label: string;
  padInset: string;
  padOverhang: string;
  fold: string;
}

const SIZE_STYLES: Record<BadgeSize, SizeStyle> = {
  default: {
    inset: "left-0 top-2 sm:top-2.5",
    overhang: "-left-2 top-1.5 sm:-left-2.5 sm:top-1.5",
    label: "py-1.5 pr-8 text-sm font-bold sm:py-2 sm:pr-10 sm:text-base",
    padInset: "pl-5 sm:pl-6",
    padOverhang: "pl-7 sm:pl-[34px]",
    fold: "h-2 w-2 sm:h-2.5 sm:w-2.5",
  },
  compact: {
    inset: "left-0 top-2 sm:top-2",
    overhang: "-left-2 top-1.5 sm:-left-2 sm:top-1.5",
    label: "py-1.5 pr-7 text-xs font-bold sm:py-1 sm:pr-6 sm:text-xs",
    padInset: "pl-4 sm:pl-4",
    padOverhang: "pl-6 sm:pl-6",
    fold: "h-2 w-2 sm:h-2 sm:w-2",
  },
};

// Potongan miring ujung kanan badge
const SLANTED_EDGE =
  "[clip-path:polygon(0_0,100%_0,calc(100%_-_0.75rem)_72%,calc(100%_-_0.75rem)_100%,0_100%)]";

// Segitiga lipatan
const FOLD_SHAPE = "[clip-path:polygon(0_0,100%_0,100%_100%)]";

export default function CarBadge({
  condition,
  size = "default",
  overhang = false,
  className = "",
}: CarBadgeProps) {
  const sizeStyles = SIZE_STYLES[size];
  const colorStyles = CONDITION_STYLES[condition];

  const position = overhang ? sizeStyles.overhang : sizeStyles.inset;
  const padLeft = overhang ? sizeStyles.padOverhang : sizeStyles.padInset;

  return (
    <div
      className={`pointer-events-none absolute z-10 flex ${position} ${className}`}
    >
      {/* Segitiga lipatan */}
      <span
        aria-hidden="true"
        className={`absolute left-0 top-full ${sizeStyles.fold} ${FOLD_SHAPE} ${colorStyles} [filter:brightness(0.6)]`}
      />

      {/* Badge utama */}
      <span
        className={`inline-flex items-center uppercase leading-none tracking-wider ${SLANTED_EDGE} ${colorStyles} ${sizeStyles.label} ${padLeft}`}
      >
        {CONDITION_LABELS[condition]}
      </span>
    </div>
  );
}
