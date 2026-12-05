"use client";

import Link from "next/link";
import { motion } from "framer-motion";

export interface MobileNavLink {
  label: string;
  href: string;
  isActive: boolean;
}

interface MobileMenuPanelProps {
  links: MobileNavLink[];
  /** null = sembunyikan tombol "Jual Mobil Anda" (mis. seller sudah login). */
  sellVehicleHref: string | null;
  authHref: string;
  authLabel: string;
  onClose: () => void;
}

export default function MobileMenuPanel({
  links,
  sellVehicleHref,
  authHref,
  authLabel,
  onClose,
}: MobileMenuPanelProps) {
  return (
    <motion.section
      aria-label="Menu utama"
      initial={{ opacity: 1, clipPath: "inset(0% 0% 100% 0%)" }}
      animate={{ opacity: 1, clipPath: "inset(0% 0% 0% 0%)" }}
      exit={{ opacity: 1, clipPath: "inset(0% 0% 100% 0%)" }}
      transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
      style={{ willChange: "clip-path" }}
      className="absolute inset-x-0 top-full h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain bg-[#f3f3f3] px-2 pb-8 pt-[22px]"
    >
      <nav>
        <ul className="flex flex-col gap-[15px]">
          {links.map(({ label, href, isActive }) => (
            <li key={href}>
              <Link
                href={href}
                onClick={onClose}
                aria-current={isActive ? "page" : undefined}
                className="relative flex h-[60px] items-center justify-center border border-[#d9d9d9] bg-white text-[17px] font-bold uppercase tracking-wide text-[#004a87] transition-colors active:bg-neutral-50"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-[26px] flex flex-col gap-[15px]">
        {sellVehicleHref && (
          <Link
            href={sellVehicleHref}
            onClick={onClose}
            className="flex h-[60px] items-center justify-center bg-accent text-[17px] font-bold uppercase italic tracking-wide text-[#004a87] transition-[filter] active:brightness-95"
          >
            Jual Mobil Anda
          </Link>
        )}

        <Link
          href={authHref}
          onClick={onClose}
          className="flex h-[60px] items-center justify-center bg-[#004a87] text-[17px] font-bold uppercase italic tracking-wide text-white transition-[filter] active:brightness-110"
        >
          {authLabel}
        </Link>
      </div>
    </motion.section>
  );
}
