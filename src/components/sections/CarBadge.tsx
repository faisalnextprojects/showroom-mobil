"use client";

import { ConditionType } from "@/types/cars";

type BadgeSize = "default" | "compact";

interface CarBadgeProps {
  condition: ConditionType;
  size?: BadgeSize;
  className?: string;
}

const CONDITION_STYLES: Record<ConditionType, string> = {
  New: "bg-secondary text-primary",
  Used: "bg-muted text-primary",
  Exclusive: "bg-accent text-secondary",
};

const SIZE_STYLES: Record<BadgeSize, string> = {
  default: "py-1.5 pl-3 pr-6 text-xs sm:text-sm",
  compact: "py-1 pl-2 pr-4 text-[9px] sm:text-[10px]",
};

const SLANTED_EDGE =
  "[clip-path:polygon(0_0,100%_0,calc(100%_-_0.5rem)_100%,0_100%)]";

export default function CarBadge({
  condition,
  size = "default",
  className = "",
}: CarBadgeProps) {
  return (
    <span
      className={`pointer-events-none absolute left-0 top-0 z-10 inline-flex items-center font-semibold uppercase leading-none tracking-wide ${SLANTED_EDGE} ${CONDITION_STYLES[condition]} ${SIZE_STYLES[size]} ${className}`}
    >
      {condition}
    </span>
  );
}
