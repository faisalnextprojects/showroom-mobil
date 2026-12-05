import type { ReactNode } from "react";
import { CloseIcon } from "./HeaderIcons";

interface HeaderToggleProps {
  label: string;
  icon: ReactNode;
  isActive: boolean;
  onClick: () => void;
}

export default function HeaderToggle({
  label,
  icon,
  isActive,
  onClick,
}: HeaderToggleProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-expanded={isActive}
      className={`flex w-[90px] shrink-0 cursor-pointer flex-col items-center justify-center gap-1.5 transition-colors duration-200 ${
        isActive ? "bg-[#004a87] text-accent" : "bg-white text-[#004a87]"
      }`}
    >
      {isActive ? <CloseIcon /> : icon}
      <span className="text-xs font-bold uppercase tracking-wide">{label}</span>
    </button>
  );
}
