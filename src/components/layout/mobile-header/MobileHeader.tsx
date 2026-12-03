"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence } from "framer-motion";
import { MenuIcon, SearchIcon } from "./HeaderIcons";
import HeaderToggle from "./HeaderToggle";
import MobileMenuPanel, { type MobileNavLink } from "./MobileMenuPanel";
import MobileSearchPanel from "./MobileSearchPanel";

type ActivePanel = "idle" | "search" | "menu";
type TogglePanel = Exclude<ActivePanel, "idle">;

interface MobileHeaderProps {
  links: MobileNavLink[];
  sellVehicleHref: string;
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
  const [activePanel, setActivePanel] = useState<ActivePanel>("idle");

  const closePanel = () => setActivePanel("idle");

  const togglePanel = (panel: TogglePanel) =>
    setActivePanel((current) => (current === panel ? "idle" : panel));

  useEffect(() => {
    document.body.style.overflow = activePanel === "menu" ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [activePanel]);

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
          isActive={activePanel === "menu"}
          onClick={() => togglePanel("menu")}
        />
      </div>

      <AnimatePresence mode="wait">
        {activePanel === "search" && (
          <MobileSearchPanel key="search" onClose={closePanel} />
        )}
        {activePanel === "menu" && (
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
