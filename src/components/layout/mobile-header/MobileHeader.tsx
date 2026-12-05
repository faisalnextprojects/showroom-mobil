"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence } from "framer-motion";
import { MenuIcon, SearchIcon } from "./HeaderIcons";
import HeaderToggle from "./HeaderToggle";
import MobileMenuPanel, { type MobileNavLink } from "./MobileMenuPanel";
import MobileSearchPanel from "./MobileSearchPanel";

type ActivePanel = "idle" | "search" | "menu";
type TogglePanel = Exclude<ActivePanel, "idle">;

interface MobileHeaderProps {
  links: MobileNavLink[];
  /** null = sembunyikan tombol "Jual Mobil Anda" (mis. seller sudah login). */
  sellVehicleHref: string | null;
  authHref: string;
  authLabel: string;
}

const HOME_HREF = "/cars";

export default function MobileHeader({
  links,
  sellVehicleHref,
  authHref,
  authLabel,
}: MobileHeaderProps) {
  const pathname = usePathname();

  const [activePanel, setActivePanel] = useState<ActivePanel>("idle");
  const [prevPathname, setPrevPathname] = useState(pathname);

  // Tutup panel otomatis setiap kali pindah halaman.
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setActivePanel("idle");
  }

  const closePanel = () => setActivePanel("idle");

  const togglePanel = (panel: TogglePanel) =>
    setActivePanel((current) => (current === panel ? "idle" : panel));

  const isMenuOpen = activePanel === "menu";

  // Saat menu terbuka: kunci scroll halaman, lalu kembalikan nilai semula.
  useEffect(() => {
    if (!isMenuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isMenuOpen]);

  // Escape menutup panel Cari maupun Menu.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActivePanel("idle");
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <header className="fixed left-0 top-0 z-50 w-full lg:hidden">
      <div className="relative z-20 flex h-20 items-stretch border-b-4 border-[#004a87] bg-white">
        <HeaderToggle
          label="Cari"
          icon={<SearchIcon />}
          isActive={activePanel === "search"}
          onClick={() => togglePanel("search")}
        />

        <Link
          href={HOME_HREF}
          onClick={closePanel}
          aria-label="Homepage"
          className="flex flex-1 items-center justify-center"
        >
          <Image
            src="/images/logo.png"
            alt="Showroom Logo"
            width={180}
            height={56}
            priority
            className="h-auto max-h-12 w-auto object-contain"
          />
        </Link>

        <HeaderToggle
          label="Menu"
          icon={<MenuIcon />}
          isActive={isMenuOpen}
          onClick={() => togglePanel("menu")}
        />
      </div>

      <AnimatePresence mode="wait">
        {activePanel === "search" && (
          <MobileSearchPanel key="search" onClose={closePanel} />
        )}
        {isMenuOpen && (
          <MobileMenuPanel
            key="menu"
            links={links}
            sellVehicleHref={sellVehicleHref}
            authHref={authHref}
            authLabel={authLabel}
            onClose={closePanel}
          />
        )}
      </AnimatePresence>
    </header>
  );
}
