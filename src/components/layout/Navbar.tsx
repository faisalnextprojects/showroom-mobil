"use client";

import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";

import MobileHeader from "./mobile-header/MobileHeader";
import DesktopSearch from "@/components/layout/DesktopSearch";
import { createClient } from "@/lib/supabase/client";
import {
  INVENTORY_PATH,
  findConditionFilter,
  getConditionHref,
  type ConditionFilterValue,
} from "@/lib/inventory";
import { LOGIN_PATH, SELL_CAR_PATH, getHomePath } from "@/lib/routes";
import type { CarStatus } from "@/types/cars";
import type { UserRole } from "@/types/profiles";

interface NavItem {
  href: string;
  label: string;
  condition?: ConditionFilterValue;
}

interface CachedRole {
  userId: string;
  role: UserRole;
}

const SEARCH_PLACEHOLDER_TEXT = "Klik disini untuk mencari mobil";

/** Status yang dihitung sebagai "tersedia" (sama dengan halaman inventaris). */
const COUNTED_STATUSES: CarStatus[] = ["available", "booked"];

/** Jumlah merek terbanyak yang ditampilkan di placeholder. */
const MAX_BRAND_HINTS = 5;

const ROLE_CACHE_KEY = "navbar:role";

const NAV_ITEMS: NavItem[] = [
  { href: INVENTORY_PATH, label: "Inventaris", condition: "" },
  { href: getConditionHref("Used"), label: "Mobil Bekas", condition: "Used" },
  { href: getConditionHref("New"), label: "Mobil Baru", condition: "New" },
  { href: "/contactus", label: "Kontak Kami" },
];

/* -------------------------------------------------------------------------- */
/*  Cache role (memori + localStorage)                                        */
/*  Supaya tombol Dashboard langsung tampil tanpa menunggu query ke Supabase. */
/*  Cache hanya memengaruhi tampilan tombol; akses halaman tetap dijaga       */
/*  oleh server/middleware.                                                   */
/* -------------------------------------------------------------------------- */

let roleCache: CachedRole | null | undefined; // undefined = belum dibaca
let latestUserId: string | null = null;
const roleListeners = new Set<() => void>();

function readRoleCache(): CachedRole | null {
  if (roleCache !== undefined) return roleCache;

  try {
    const raw = window.localStorage.getItem(ROLE_CACHE_KEY);
    roleCache = raw ? (JSON.parse(raw) as CachedRole) : null;
  } catch {
    roleCache = null;
  }

  return roleCache;
}

function writeRoleCache(value: CachedRole | null) {
  const current = readRoleCache();
  if (current?.userId === value?.userId && current?.role === value?.role) {
    return;
  }

  roleCache = value;

  try {
    if (value) {
      window.localStorage.setItem(ROLE_CACHE_KEY, JSON.stringify(value));
    } else {
      window.localStorage.removeItem(ROLE_CACHE_KEY);
    }
  } catch {
    // localStorage tidak tersedia (mode privat, dll). Cache memori tetap jalan.
  }

  roleListeners.forEach((listener) => listener());
}

function subscribeRole(listener: () => void) {
  roleListeners.add(listener);

  // Sinkron antar tab: login/logout di tab lain langsung terbaca.
  const handleStorage = (event: StorageEvent) => {
    if (event.key !== ROLE_CACHE_KEY) return;
    roleCache = undefined;
    listener();
  };

  window.addEventListener("storage", handleStorage);

  return () => {
    roleListeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

const getRoleSnapshot = (): UserRole | null => readRoleCache()?.role ?? null;
const getServerRoleSnapshot = (): UserRole | null => null;

/* -------------------------------------------------------------------------- */

/** Hitung unit per merek, urut dari terbanyak, jadikan kalimat placeholder. */
function buildBrandHints(rows: { brand: string | null }[]): string[] {
  const counts = new Map<string, { label: string; count: number }>();

  for (const row of rows) {
    const label = row.brand?.trim();
    if (!label) continue;

    const key = label.toLowerCase();
    const entry = counts.get(key);

    if (entry) entry.count += 1;
    else counts.set(key, { label, count: 1 });
  }

  return [...counts.values()]
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, MAX_BRAND_HINTS)
    .map(({ label, count }) => `Mobil ${label} Tersedia ${count} Unit`);
}

/** Tombol akun di navbar: sudah login (admin / seller) = Dashboard. */
function getAuthLink(role: UserRole | null) {
  if (role === "admin" || role === "seller") {
    return { href: getHomePath(role), label: "Dashboard" };
  }
  return { href: LOGIN_PATH, label: "Masuk" };
}

function TypewriterPlaceholder({ texts }: { texts: string[] }) {
  const [displayedText, setDisplayedText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [textIndex, setTextIndex] = useState(0);

  const total = texts.length;
  const text = texts[textIndex % total] ?? "";

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;

    if (!isDeleting && displayedText.length < text.length) {
      timeout = setTimeout(() => {
        setDisplayedText(text.slice(0, displayedText.length + 1));
      }, 65);
    } else if (!isDeleting && displayedText.length >= text.length) {
      timeout = setTimeout(() => {
        setIsDeleting(true);
      }, 1500);
    } else if (isDeleting && displayedText.length > 0) {
      timeout = setTimeout(() => {
        setDisplayedText((prev) => prev.slice(0, -1));
      }, 35);
    } else if (isDeleting && displayedText.length === 0) {
      timeout = setTimeout(() => {
        setIsDeleting(false);
        setTextIndex((prev) => (prev + 1) % total);
      }, 450);
    }

    return () => clearTimeout(timeout);
  }, [displayedText, isDeleting, text, total]);

  return (
    <span className="inline-flex min-w-0 items-center truncate text-[11px] font-normal uppercase italic tracking-normal xl:text-[13px]">
      <span className="truncate">{displayedText}</span>
      <motion.span
        aria-hidden="true"
        animate={{ opacity: [1, 0, 1] }}
        transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
        className="ml-0.5 inline-block h-4 w-[1.5px] shrink-0 bg-current not-italic"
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
  const [brandHints, setBrandHints] = useState<string[]>([]);

  // Role dibaca dari cache, jadi langsung ada saat Navbar dimuat ulang.
  const role = useSyncExternalStore(
    subscribeRole,
    getRoleSnapshot,
    getServerRoleSnapshot,
  );

  const [searchQuery, setSearchQuery] = useState(currentSearchInUrl);
  const [prevSearchInUrl, setPrevSearchInUrl] = useState(currentSearchInUrl);

  if (prevSearchInUrl !== currentSearchInUrl) {
    setPrevSearchInUrl(currentSearchInUrl);
    setSearchQuery(currentSearchInUrl);
  }

  // Selang-seling: teks awal, merek 1, teks awal, merek 2, dst.
  const placeholderTexts = useMemo(
    () =>
      brandHints.length === 0
        ? [SEARCH_PLACEHOLDER_TEXT]
        : brandHints.flatMap((hint) => [SEARCH_PLACEHOLDER_TEXT, hint]),
    [brandHints],
  );

  const { href: authHref, label: authLabel } = getAuthLink(role);

  // Seller yang sudah login: tombol "Jual Mobil Anda" disembunyikan
  // karena Dashboard-nya sudah mengarah ke halaman jual mobil.
  const sellVehicleHref = role === "seller" ? null : SELL_CAR_PATH;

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

  // Verifikasi status login + role di belakang layar. Tampilan sudah
  // memakai cache, jadi proses ini tidak membuat tombol berkedip.
  useEffect(() => {
    const supabase = createClient();

    const syncRole = async (userId: string | undefined) => {
      latestUserId = userId ?? null;

      if (!userId) {
        writeRoleCache(null);
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .maybeSingle();

      // Gagal (mis. jaringan putus): pertahankan cache, jangan menebak role.
      if (error) return;

      // Abaikan hasil lama jika user sudah berganti / logout saat menunggu.
      if (latestUserId !== userId) return;

      writeRoleCache({ userId, role: data?.role ?? "seller" });
    };

    // getSession membaca sesi lokal, jadi cepat dan tanpa jaringan.
    supabase.auth.getSession().then(({ data: { session } }) => {
      void syncRole(session?.user.id);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      // INITIAL_SESSION sudah ditangani getSession, TOKEN_REFRESHED tidak
      // mengubah role. Keduanya dilewati supaya tidak ada query ganda.
      if (event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED") return;

      // Jangan memanggil Supabase langsung di dalam callback ini (bisa deadlock).
      setTimeout(() => void syncRole(session?.user.id), 0);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Ambil jumlah unit per merek untuk teks placeholder pencarian.
  useEffect(() => {
    let cancelled = false;

    const loadBrandHints = async () => {
      const supabase = createClient();

      const { data, error } = await supabase
        .from("cars")
        .select("brand")
        .in("status", COUNTED_STATUSES);

      if (cancelled || error || !data) return;

      setBrandHints(buildBrandHints(data));
    };

    loadBrandHints();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <MobileHeader
        links={mobileLinks}
        sellVehicleHref={sellVehicleHref}
        authHref={authHref}
        authLabel={authLabel}
      />

      <header className="fixed left-0 top-0 z-50 hidden w-full bg-primary text-secondary-dark shadow-[0_2px_10px_rgba(0,0,0,0.25)] lg:block">
        <div className="mx-auto flex h-20 w-full max-w-[1400px] items-center px-6 xl:px-12">
          <Link
            href="/cars"
            aria-label="Homepage"
            className="flex shrink-0 items-center focus:outline-none focus:ring-2 focus:ring-secondary-dark focus:ring-offset-2 focus:ring-offset-primary"
          >
            <figure className="relative m-0 h-12 w-44 xl:w-52">
              <Image
                src="/images/logo.png"
                alt="Showroom Logo"
                fill
                priority
                className="object-contain object-left"
              />
            </figure>
          </Link>

          {/* Kolom pencarian */}
          <button
            type="button"
            onClick={() => setIsDesktopSearchOpen(true)}
            aria-label="Open Search"
            className="ml-4 flex h-12 w-72 shrink-0 cursor-pointer items-center gap-2.5 border-x border-line px-4 text-left transition-colors hover:text-secondary-dark xl:ml-8 xl:w-[18rem] xl:gap-3 xl:px-5"
          >
            <FontAwesomeIcon
              icon={faMagnifyingGlass}
              className="h-4 w-4 shrink-0"
              style={{ width: "1rem", height: "1rem" }}
            />
            <TypewriterPlaceholder texts={placeholderTexts} />
          </button>

          {/* Menu: flex-1 + justify-center + padding kiri = kanan, jadi simetris
              antara garis border kolom pencarian dan tombol di kanan */}
          <nav
            aria-label="Main Navigation"
            className="flex min-w-0 flex-1 items-center justify-center gap-3 px-3 text-[12px] font-bold uppercase tracking-wide xl:gap-5 xl:px-6 xl:text-[13px] 2xl:gap-8"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = isNavItemActive(item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`whitespace-nowrap border-b-2 py-1 transition-colors duration-500 ease-in-out hover:text-accent-dark ${
                    isActive
                      ? "border-accent text-secondary-dark"
                      : "border-transparent"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex w-36 shrink-0 flex-col gap-1">
            {sellVehicleHref && (
              <Link
                href={sellVehicleHref}
                className="flex h-8 items-center justify-center bg-accent text-[11px] font-extrabold uppercase italic tracking-wider text-secondary-dark transition-all duration-200 hover:bg-accent-dark focus:outline-none focus:ring-2 focus:ring-accent-dark focus:ring-offset-2 focus:ring-offset-primary active:scale-[0.98]"
              >
                Jual Mobil Anda
              </Link>
            )}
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
