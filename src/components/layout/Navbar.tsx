"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence, Variants } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faChevronDown,
  faMagnifyingGlass,
} from "@fortawesome/free-solid-svg-icons";
import {
  faWhatsapp,
  faInstagram,
  faFacebookF,
  faYoutube,
  faXTwitter,
  faLinkedinIn,
  IconDefinition,
} from "@fortawesome/free-brands-svg-icons";

import MobileSearch from "./MobileSearch";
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

interface SocialLink {
  href: string;
  label: string;
  icon: IconDefinition;
}

const WHATSAPP_URL = "https://wa.me/6283120996468";
const SEARCH_PLACEHOLDER_TEXT = "Cari Mobil impianmu disini!";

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

const SOCIAL_LINKS: readonly SocialLink[] = [
  { href: WHATSAPP_URL, label: "WhatsApp", icon: faWhatsapp },
  { href: "https://instagram.com", label: "Instagram", icon: faInstagram },
  { href: "https://facebook.com", label: "Facebook", icon: faFacebookF },
  { href: "https://youtube.com", label: "YouTube", icon: faYoutube },
  { href: "https://twitter.com", label: "X / Twitter", icon: faXTwitter },
  { href: "https://linkedin.com", label: "LinkedIn", icon: faLinkedinIn },
] as const;

const SMOOTH_EASE = [0.16, 1, 0.3, 1] as const;

const drawerVariants: Variants = {
  closed: { x: "-100%", transition: { duration: 0.45, ease: SMOOTH_EASE } },
  open: { x: "0%", transition: { duration: 0.5, ease: SMOOTH_EASE } },
};

const menuListVariants: Variants = {
  closed: { transition: { staggerChildren: 0.03, staggerDirection: -1 } },
  open: { transition: { staggerChildren: 0.05, delayChildren: 0.1 } },
};

const menuItemVariants: Variants = {
  closed: {
    opacity: 0,
    x: -40,
    transition: { duration: 0.3, ease: SMOOTH_EASE },
  },
  open: { opacity: 1, x: 0, transition: { duration: 0.4, ease: SMOOTH_EASE } },
};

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

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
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

  useEffect(() => {
    document.body.style.overflow = isMenuOpen ? "hidden" : "unset";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isMenuOpen]);

  const closeMenu = useCallback(() => setIsMenuOpen(false), []);
  const toggleMenu = useCallback(() => setIsMenuOpen((prev) => !prev), []);

  const selectLanguage = (code: Language) => {
    setLanguage(code);
    setIsLangDropdownOpen(false);
  };

  const currentLanguageLabel =
    LANGUAGES.find((lang) => lang.code === language)?.label ?? "English";

  return (
    <>
      <header className="fixed left-0 top-0 z-50 w-full bg-primary text-secondary-dark shadow-[0_2px_10px_rgba(0,0,0,0.12)]">
        <div className="mx-auto flex h-20 w-full max-w-[1400px] items-center justify-between px-4 sm:px-8 lg:px-12">
          <button
            type="button"
            onClick={toggleMenu}
            className="group relative z-50 flex cursor-pointer items-center gap-3 focus:outline-none lg:hidden"
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMenuOpen}
          >
            <div className="relative flex h-8 w-8 items-center justify-center">
              <motion.span
                className="absolute block h-[2px] w-8 origin-center rounded-full bg-secondary transition-colors duration-300 group-hover:bg-secondary-dark"
                animate={{
                  rotate: isMenuOpen ? 45 : 0,
                  y: isMenuOpen ? 0 : -4,
                }}
                transition={{ duration: 0.35, ease: SMOOTH_EASE }}
              />
              <motion.span
                className="absolute block h-[2px] w-8 origin-center rounded-full bg-secondary transition-colors duration-300 group-hover:bg-secondary-dark"
                animate={{
                  rotate: isMenuOpen ? -45 : 0,
                  y: isMenuOpen ? 0 : 4,
                }}
                transition={{ duration: 0.35, ease: SMOOTH_EASE }}
              />
            </div>
            <span className="hidden text-xs font-semibold uppercase tracking-[0.2em] sm:inline-block">
              MENU
            </span>
          </button>

          <Link
            href="/cars"
            aria-label="Homepage"
            className="absolute left-1/2 z-10 flex shrink-0 -translate-x-1/2 items-center lg:static lg:translate-x-0"
          >
            <figure className="relative m-0 h-10 w-36 sm:h-12 sm:w-52">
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
            className="ml-8 hidden h-12 w-72 shrink-0 cursor-pointer items-center gap-3 border-x border-line px-5 text-left transition-colors hover:text-secondary-dark lg:flex"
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
            className="ml-auto hidden items-center gap-7 text-[13px] font-bold uppercase tracking-wide lg:flex"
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

          <div className="ml-6 hidden w-36 shrink-0 flex-col gap-1 lg:flex">
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-8 items-center justify-center bg-accent text-[11px] font-extrabold uppercase italic tracking-wider text-secondary-dark transition-colors hover:bg-accent-dark"
            >
              Jual Mobil Anda
            </a>
            <Link
              href={authHref}
              className="flex h-8 items-center justify-center bg-secondary text-[11px] font-extrabold uppercase italic tracking-wider text-primary transition-colors hover:bg-secondary-dark"
            >
              {authLabel}
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setIsMobileSearchOpen(true)}
            className="flex shrink-0 cursor-pointer items-center justify-center p-2 transition-colors hover:text-secondary-dark lg:hidden"
            aria-label="Open Mobile Search"
          >
            <FontAwesomeIcon
              icon={faMagnifyingGlass}
              className="h-5 w-5 text-current"
              style={{ width: "1.25rem", height: "1.25rem" }}
            />
          </button>
        </div>

        <AnimatePresence>
          {isMenuOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4, ease: SMOOTH_EASE }}
                onClick={closeMenu}
                className="fixed inset-0 z-40 bg-secondary/30 backdrop-blur-sm lg:hidden"
                aria-hidden="true"
              />

              <motion.aside
                initial="closed"
                animate="open"
                exit="closed"
                variants={drawerVariants}
                className="fixed left-0 top-0 z-40 flex h-screen w-full flex-col justify-between bg-primary px-8 py-10 text-secondary shadow-2xl sm:w-[480px] sm:px-12 lg:hidden"
                aria-label="Navigation Drawer"
              >
                <div className="relative z-10 h-10 w-full shrink-0" />

                <nav
                  aria-label="Drawer Navigation Links"
                  className="relative z-10 my-auto py-6"
                >
                  <motion.ul variants={menuListVariants} className="space-y-6">
                    {NAV_ITEMS.map((item) => (
                      <motion.li key={item.href} variants={menuItemVariants}>
                        <Link
                          href={item.href}
                          onClick={closeMenu}
                          aria-current={
                            isNavItemActive(item) ? "page" : undefined
                          }
                          className="block border-b-2 border-transparent text-3xl font-bold uppercase tracking-wide text-secondary transition-colors duration-300 hover:text-secondary-dark sm:text-4xl"
                        >
                          {item.label}
                        </Link>
                      </motion.li>
                    ))}
                  </motion.ul>
                </nav>

                <motion.footer
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={{ duration: 0.4, delay: 0.1, ease: SMOOTH_EASE }}
                  className="relative z-10 shrink-0 space-y-6 border-t border-line pt-6"
                >
                  <div className="flex flex-col gap-2">
                    <a
                      href={WHATSAPP_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={closeMenu}
                      className="flex h-11 items-center justify-center bg-accent text-sm font-extrabold uppercase italic tracking-wider text-secondary transition-colors hover:bg-accent-dark"
                    >
                      Jual Mobil Anda
                    </a>
                    <Link
                      href={authHref}
                      onClick={closeMenu}
                      className="flex h-11 items-center justify-center bg-secondary text-sm font-extrabold uppercase italic tracking-wider text-primary transition-colors hover:bg-secondary-dark"
                    >
                      {authLabel}
                    </Link>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <address className="not-italic">
                      <ul className="flex items-center gap-4">
                        {SOCIAL_LINKS.map((soc) => (
                          <li key={soc.label}>
                            <a
                              href={soc.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={soc.label}
                              className="block p-1 text-muted transition-colors hover:text-secondary"
                            >
                              <FontAwesomeIcon
                                icon={soc.icon}
                                className="h-4 w-4"
                              />
                            </a>
                          </li>
                        ))}
                      </ul>
                    </address>

                    <div className="flex items-center gap-3 text-xs font-semibold tracking-wider">
                      {LANGUAGES.map((lang, index) => (
                        <span
                          key={lang.code}
                          className="flex items-center gap-3"
                        >
                          {index > 0 && <span className="text-line">/</span>}
                          <button
                            type="button"
                            onClick={() => setLanguage(lang.code)}
                            className={`cursor-pointer transition-colors ${
                              language === lang.code
                                ? "font-bold text-secondary"
                                : "text-muted hover:text-secondary"
                            }`}
                          >
                            {lang.code}
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </motion.footer>
              </motion.aside>
            </>
          )}
        </AnimatePresence>
      </header>

      <DesktopSearch
        isOpen={isDesktopSearchOpen}
        onClose={() => setIsDesktopSearchOpen(false)}
        initialQuery={searchQuery}
        onClear={handleClearSearch}
      />

      <MobileSearch
        isOpen={isMobileSearchOpen}
        onClose={() => setIsMobileSearchOpen(false)}
      />
    </>
  );
}
