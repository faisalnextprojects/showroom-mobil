"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AnimatePresence } from "framer-motion";
import MobileMenuPanel, { type MobileNavLink } from "./MobileMenuPanel";

interface MobileHeaderProps {
  links: MobileNavLink[];
  sellVehicleHref: string | null;
  authHref: string;
  authLabel: string;
}

export default function MobileHeader({
  links,
  sellVehicleHref,
  authHref,
  authLabel,
}: MobileHeaderProps) {
  const pathname = usePathname();

  const [isOpen, setIsOpen] = useState(false);
  const [prevPathname, setPrevPathname] = useState(pathname);

  // Tutup menu otomatis setiap kali pindah halaman.
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setIsOpen(false);
  }

  const closeMenu = () => setIsOpen(false);

  // Saat menu terbuka: kunci scroll halaman dan tutup dengan Escape.
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen]);

  return (
    <header className="fixed left-0 top-0 z-50 h-20 w-full bg-primary text-secondary-dark shadow-[0_2px_10px_rgba(0,0,0,0.25)] lg:hidden">
      <div className="flex h-full items-center justify-between px-4">
        <Link
          href="/cars"
          aria-label="Homepage"
          onClick={closeMenu}
          className="flex shrink-0 items-center focus:outline-none focus:ring-2 focus:ring-secondary-dark focus:ring-offset-2 focus:ring-offset-primary"
        >
          <figure className="relative m-0 h-10 w-40">
            <Image
              src="/images/logo.png"
              alt="Showroom Logo"
              fill
              priority
              className="object-contain object-left"
            />
          </figure>
        </Link>

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-label={isOpen ? "Tutup menu" : "Buka menu"}
          className="-mr-2 flex h-11 w-11 cursor-pointer items-center justify-center focus:outline-none focus:ring-2 focus:ring-secondary-dark"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            aria-hidden="true"
            className="h-7 w-7"
          >
            {isOpen ? (
              <path d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
      </div>

      <AnimatePresence>
        {isOpen && (
          <MobileMenuPanel
            links={links}
            sellVehicleHref={sellVehicleHref}
            authHref={authHref}
            authLabel={authLabel}
            onClose={closeMenu}
          />
        )}
      </AnimatePresence>
    </header>
  );
}
