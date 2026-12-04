"use client";

import { type ConditionType, CONDITION_LABELS } from "@/types/cars";

type BadgeSize = "default" | "compact";

interface CarBadgeProps {
  condition: ConditionType;
  size?: BadgeSize;
  /**
   * false (default): badge menempel di dalam gambar (dipakai di card).
   * true: badge naik sedikit dan lipatannya keluar dari tepi kiri gambar.
   * Parent harus `relative` dan TIDAK boleh `overflow-hidden`.
   */
  overhang?: boolean;
  className?: string;
}

const CONDITION_STYLES: Record<ConditionType, string> = {
  New: "bg-secondary text-primary",
  Used: "bg-second text-primary", // cek: kemungkinan maksudnya bg-secondary / warna lain
  Exclusive: "bg-accent text-secondary",
};

interface SizeStyle {
  /** Posisi saat badge berada di dalam gambar */
  inset: string;
  /** Posisi saat badge keluar dari tepi kiri (lebar offset = lebar lipatan) */
  overhang: string;
  /** Padding & font label, tanpa padding kiri */
  label: string;
  /** Padding kiri di dalam gambar */
  padInset: string;
  /** Padding kiri saat overhang (ditambah lebar lipatan agar teks tidak bergeser) */
  padOverhang: string;
  fold: string;
}

const SIZE_STYLES: Record<BadgeSize, SizeStyle> = {
  default: {
    inset: "left-0 top-1.5 sm:top-2.5",
    overhang: "-left-1.5 top-1 sm:-left-2.5 sm:top-1.5",
    label: "py-1 pr-6 text-xs font-bold sm:py-2 sm:pr-10 sm:text-base",
    padInset: "pl-3.5 sm:pl-6",
    padOverhang: "pl-5 sm:pl-[34px]",
    fold: "h-1.5 w-1.5 sm:h-2.5 sm:w-2.5",
  },
  compact: {
    inset: "left-0 top-1.5 sm:top-2",
    overhang: "-left-1.5 top-1 sm:-left-2 sm:top-1.5",
    label: "py-1 pr-6 text-[11px] font-bold sm:text-xs",
    padInset: "pl-4",
    padOverhang: "pl-[22px] sm:pl-6",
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
      {/* Lipatan ribbon (versi lebih gelap dari warna badge) */}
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
