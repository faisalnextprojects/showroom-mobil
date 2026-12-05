"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
  faCarSide,
  faCirclePlus,
  faCalendarCheck,
  faCommentDots,
  faHandHoldingDollar,
  faArrowRightFromBracket,
  faHouse,
} from "@fortawesome/free-solid-svg-icons";
import { createClient } from "@/lib/supabase/client";
import FontAwesomeIcon from "@/components/common/FontAwesomeIcon";
import {
  ADMIN_SUBMISSIONS_PATH,
  LOGIN_PATH,
  SELL_CAR_PATH,
} from "@/lib/routes";
import { SUBMISSIONS_CHANGED_EVENT } from "@/lib/submissions";

interface AdminNavItem {
  href: string;
  label: string;
  icon: IconDefinition;
}

const ADMIN_NAV_ITEMS: readonly AdminNavItem[] = [
  { href: "/admin/cars", label: "Katalog Mobil", icon: faCarSide },
  { href: "/admin/cars/new", label: "Tambah Mobil", icon: faCirclePlus },
  {
    href: ADMIN_SUBMISSIONS_PATH,
    label: "Pengajuan Jual Mobil",
    icon: faHandHoldingDollar,
  },
  {
    href: "/admin/settings",
    label: "Booking & Test Drive",
    icon: faCalendarCheck,
  },
  { href: "/admin/dashboard", label: "No Sales", icon: faCommentDots },
];

const FOOTER_BUTTON_CLASS =
  "flex w-full items-center justify-center gap-3 rounded-md px-3 py-3 text-[15px] font-semibold transition-all duration-150 active:scale-[0.98] md:justify-start";

/**
 * Memastikan yang membuka panel adalah admin (non-admin dialihkan ke area
 * penjual) dan mengambil jumlah pengajuan yang menunggu untuk badge sidebar.
 */
function useAdminGuard(pathname: string) {
  const router = useRouter();
  const [pendingCount, setPendingCount] = useState(0);

  const loadPendingCount = useCallback(async () => {
    const supabase = createClient();

    const { count } = await supabase
      .from("car_submissions")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending");

    setPendingCount(count ?? 0);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const verify = async () => {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (cancelled) return;

      // Belum login: arahkan ke halaman masuk, lalu kembali ke halaman ini.
      if (!user) {
        router.replace(`${LOGIN_PATH}?next=${encodeURIComponent(pathname)}`);
        return;
      }

      const { data: profile, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      // Gagal membaca profil bukan berarti "bukan admin"; jangan mengalihkan.
      if (cancelled || error) return;

      if (profile?.role !== "admin") {
        router.replace(SELL_CAR_PATH);
        return;
      }

      await loadPendingCount();
    };

    void verify();

    return () => {
      cancelled = true;
    };
  }, [pathname, router, loadPendingCount]);

  // Diperbarui setelah admin menyetujui / menolak pengajuan.
  useEffect(() => {
    const handleChange = () => void loadPendingCount();

    window.addEventListener(SUBMISSIONS_CHANGED_EVENT, handleChange);
    return () =>
      window.removeEventListener(SUBMISSIONS_CHANGED_EVENT, handleChange);
  }, [loadPendingCount]);

  return pendingCount;
}

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const router = useRouter();
  const pendingCount = useAdminGuard(pathname);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push(LOGIN_PATH);
    router.refresh();
  };

  return (
    <div className="flex min-h-screen bg-surface font-sans text-secondary antialiased">
      <aside className="sticky top-0 flex h-screen w-16 shrink-0 flex-col justify-between border-r border-line bg-primary p-2 md:w-64 md:p-4">
        <div className="space-y-6">
          <header className="border-b border-line px-1 py-2 md:px-3">
            <span className="hidden truncate text-[30px] font-bold tracking-tight text-black md:block">
              Panel Admin
            </span>
          </header>

          <nav className="space-y-1" aria-label="Admin Navigation">
            {ADMIN_NAV_ITEMS.map((item) => {
              const isActive = pathname === item.href;
              const showBadge =
                item.href === ADMIN_SUBMISSIONS_PATH && pendingCount > 0;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={item.label}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative flex items-center justify-center gap-3 rounded-md px-3 py-4 text-[13px] font-semibold transition-colors active:scale-[0.98] md:justify-start ${
                    isActive
                      ? "bg-blue-600 text-primary"
                      : "text-muted hover:bg-surface"
                  }`}
                >
                  <FontAwesomeIcon
                    icon={item.icon}
                    aria-hidden="true"
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? "text-white" : "text-muted"
                    }`}
                  />
                  <span className="hidden md:inline">{item.label}</span>
                  {showBadge && (
                    <>
                      <span
                        aria-label={`${pendingCount} pengajuan menunggu`}
                        className="ml-auto hidden min-w-5 items-center justify-center rounded-full bg-second px-1.5 text-[11px] font-bold leading-5 text-primary md:inline-flex"
                      >
                        {pendingCount}
                      </span>
                      <span
                        aria-hidden="true"
                        className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-second md:hidden"
                      />
                    </>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <footer className="space-y-1 border-t border-line pt-3">
          <Link
            href="/cars"
            className={`${FOOTER_BUTTON_CLASS} bg-blue-600 text-white hover:bg-blue-700`}
          >
            <FontAwesomeIcon
              icon={faHouse}
              aria-hidden="true"
              className="h-4 w-4 shrink-0"
            />
            <span className="hidden md:inline">Beranda</span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className={`${FOOTER_BUTTON_CLASS} cursor-pointer bg-second text-primary hover:brightness-90`}
          >
            <FontAwesomeIcon
              icon={faArrowRightFromBracket}
              aria-hidden="true"
              className="h-4 w-4 shrink-0"
            />
            <span className="hidden md:inline">Logout</span>
          </button>
        </footer>
      </aside>

      <main className="mx-auto min-w-0 max-w-6xl flex-1 p-4 md:p-8">
        {children}
      </main>
    </div>
  );
}
