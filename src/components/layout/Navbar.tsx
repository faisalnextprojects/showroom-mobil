"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faChevronDown,
  faMagnifyingGlass,
} from "@fortawesome/free-solid-svg-icons";

import MobileHeader from "./mobile-header/MobileHeader";
import DesktopSearch from "@/components/layout/DesktopSearch";
import { createClient } from "@/lib/supabase/client";
import {
  INVENTORY_PATH,
  findConditionFilter,
  getConditionHref,
  type ConditionFilterValue,
} from "@/lib/inventory";

type Language = "EN" | "ID";

interface NavItem {
  href: string;
  label: string;
  condition?: ConditionFilterValue;
}

const WHATSAPP_URL = "https://wa.me/6283120996468";
const SEARCH_PLACEHOLDER_TEXT = "Klik disini untuk mencari mobil";

const NAV_ITEMS: NavItem[] = [
  { href: INVENTORY_PATH, label: "Inventaris", condition: "" },
  { href: getConditionHref("Used"), label: "Mobil Bekas", condition: "Used" },
  { href: getConditionHref("New"), label: "Mobil Baru", condition: "New" },
  { href: "/contactus", label: "Kontak Kami" },
];

const LANGUAGES: { code: Language; label: string }[] = [
  { code: "EN", label: "English" },
  { code: "ID", label: "Indonesia" },
];

function TypewriterPlaceholder({ text }: { text: string }) {
  const [displayedText, setDisplayedText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;

    if (!isDeleting && displayedText.length < text.length) {
      timeout = setTimeout(() => {
        setDisplayedText(text.slice(0, displayedText.length + 1));
      }, 65);
    } else if (!isDeleting && displayedText.length === text.length) {
      timeout = setTimeout(() => {
        setIsDeleting(true);
      }, 1500);
    } else if (isDeleting && displayedText.length > 0) {
      timeout = setTimeout(() => {
        setDisplayedText(text.slice(0, displayedText.length - 1));
      }, 35);
    } else if (isDeleting && displayedText.length === 0) {
      timeout = setTimeout(() => {
        setIsDeleting(false);
      }, 450);
    }

    return () => clearTimeout(timeout);
  }, [displayedText, isDeleting, text]);

  return (
    <span className="inline-flex min-w-0 items-center truncate text-xs font-medium uppercase italic tracking-wide">
      <span className="truncate">{displayedText}</span>
      <motion.span
        aria-hidden="true"
        animate={{ opacity: [1, 0, 1] }}
        transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
        className="ml-0.5 inline-block h-3.5 w-[1.5px] shrink-0 bg-current not-italic"
      />
    </span>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentSearchInUrl = searchParams.get("search") || "";
  const activeCondition =
    findConditionFilter(searchParams.get("condition") ?? "")?.value ?? "";
  const isOnInventory = pathname.startsWith(INVENTORY_PATH);

  const [isDesktopSearchOpen, setIsDesktopSearchOpen] = useState(false);
  const [language, setLanguage] = useState<Language>("EN");
  const [isLangDropdownOpen, setIsLangDropdownOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const [searchQuery, setSearchQuery] = useState(currentSearchInUrl);
  const [prevSearchInUrl, setPrevSearchInUrl] = useState(currentSearchInUrl);

  if (prevSearchInUrl !== currentSearchInUrl) {
    setPrevSearchInUrl(currentSearchInUrl);
    setSearchQuery(currentSearchInUrl);
  }

  const authHref = isLoggedIn ? "/admin/dashboard" : "/admin/login";
  const authLabel = isLoggedIn ? "Dashboard" : "Masuk";

  const isNavItemActive = (item: NavItem) =>
    item.condition === undefined
      ? pathname.startsWith(item.href)
      : isOnInventory && item.condition === activeCondition;

  const mobileLinks = NAV_ITEMS.map((item) => ({
    label: item.label,
    href: item.href,
    isActive: isNavItemActive(item),
  }));

  const handleClearSearch = useCallback(() => {
    setSearchQuery("");
    const params = new URLSearchParams(searchParams.toString());
    params.delete("search");
    params.delete("page");

    const query = params.toString();
    const basePath = pathname === INVENTORY_PATH ? INVENTORY_PATH : "/cars";

    router.push(query ? `${basePath}?${query}` : basePath);
  }, [pathname, router, searchParams]);

  useEffect(() => {
    const supabase = createClient();

    supabase.auth.getSession().then(({ data: { session } }) => {
      setIsLoggedIn(!!session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsLoggedIn(!!session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const selectLanguage = (code: Language) => {
    setLanguage(code);
    setIsLangDropdownOpen(false);
  };

  const currentLanguageLabel =
    LANGUAGES.find((lang) => lang.code === language)?.label ?? "English";

  return (
    <>
      <MobileHeader
        links={mobileLinks}
        sellVehicleHref={WHATSAPP_URL}
        authHref={authHref}
        authLabel={authLabel}
      />

      <header className="fixed left-0 top-0 z-50 hidden w-full bg-primary text-secondary-dark shadow-[0_2px_10px_rgba(0,0,0,0.12)] lg:block">
        <div className="mx-auto flex h-20 w-full max-w-[1400px] items-center justify-between px-12">
          <Link
            href="/cars"
            aria-label="Homepage"
            className="flex shrink-0 items-center focus:outline-none focus:ring-2 focus:ring-secondary-dark focus:ring-offset-2 focus:ring-offset-primary"
          >
            <figure className="relative m-0 h-12 w-52">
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
            onClick={() => setIsDesktopSearchOpen(true)}
            aria-label="Open Search"
            className="ml-8 flex h-12 w-72 shrink-0 cursor-pointer items-center gap-3 border-x border-line px-5 text-left transition-colors hover:text-secondary-dark"
          >
            <FontAwesomeIcon
              icon={faMagnifyingGlass}
              className="h-4 w-4 shrink-0"
              style={{ width: "1rem", height: "1rem" }}
            />
            <TypewriterPlaceholder text={SEARCH_PLACEHOLDER_TEXT} />
          </button>

          <nav
            aria-label="Main Navigation"
            className="ml-auto flex items-center gap-7 text-[13px] font-bold uppercase tracking-wide"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = isNavItemActive(item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`border-b-2 py-1 transition-colors ${
                    isActive
                      ? "border-accent text-secondary-dark"
                      : "border-transparent hover:text-secondary-dark"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            <div className="relative">
              <button
                type="button"
                onClick={() => setIsLangDropdownOpen((prev) => !prev)}
                className="flex cursor-pointer items-center gap-1.5 uppercase transition-colors hover:text-secondary-dark"
                aria-haspopup="true"
                aria-expanded={isLangDropdownOpen}
              >
                <span>{currentLanguageLabel}</span>
                <FontAwesomeIcon
                  icon={faChevronDown}
                  className={`h-2.5 w-2.5 transition-transform duration-300 ${
                    isLangDropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <AnimatePresence>
                {isLangDropdownOpen && (
                  <motion.ul
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    transition={{ duration: 0.2 }}
                    className="absolute right-0 top-full z-50 mt-3 w-36 border border-line bg-primary py-2 text-left shadow-xl"
                  >
                    {LANGUAGES.map((lang) => (
                      <li key={lang.code}>
                        <button
                          type="button"
                          onClick={() => selectLanguage(lang.code)}
                          className={`w-full cursor-pointer px-4 py-2 text-left text-xs uppercase tracking-widest transition-colors hover:bg-surface ${
                            language === lang.code
                              ? "font-bold text-secondary-dark"
                              : "text-muted"
                          }`}
                        >
                          {lang.label}
                        </button>
                      </li>
                    ))}
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>
          </nav>

          <div className="ml-6 flex w-36 shrink-0 flex-col gap-1">
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-8 items-center justify-center bg-accent text-[11px] font-extrabold uppercase italic tracking-wider text-secondary-dark transition-all duration-200 hover:bg-accent-dark focus:outline-none focus:ring-2 focus:ring-accent-dark focus:ring-offset-2 focus:ring-offset-primary active:scale-[0.98]"
            >
              Jual Mobil Anda
            </a>
            <Link
              href={authHref}
              className="flex h-8 items-center justify-center bg-secondary text-[11px] font-extrabold uppercase italic tracking-wider text-primary transition-all duration-200 hover:bg-secondary-dark focus:outline-none focus:ring-2 focus:ring-secondary-dark focus:ring-offset-2 focus:ring-offset-primary active:scale-[0.98]"
            >
              {authLabel}
            </Link>
          </div>
        </div>
      </header>

      <DesktopSearch
        isOpen={isDesktopSearchOpen}
        onClose={() => setIsDesktopSearchOpen(false)}
        initialQuery={searchQuery}
        onClear={handleClearSearch}
      />
    </>
  );
}
