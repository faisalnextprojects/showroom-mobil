"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
  faClipboardList,
  faCirclePlus,
  faUserShield,
  faArrowRightFromBracket,
  faHouse,
} from "@fortawesome/free-solid-svg-icons";
import { createClient } from "@/lib/supabase/client";
import FontAwesomeIcon from "@/components/common/FontAwesomeIcon";
import {
  ADMIN_SUBMISSIONS_PATH,
  SELL_CAR_NEW_PATH,
  SELL_CAR_PATH,
} from "@/lib/routes";

interface SellerHeaderProps {
  name: string;
  isAdmin: boolean;
}

interface SellerNavItem {
  href: string;
  label: string;
  icon: IconDefinition;
}

const NAV_ITEMS: readonly SellerNavItem[] = [
  { href: SELL_CAR_PATH, label: "Pengajuan Saya", icon: faClipboardList },
  { href: SELL_CAR_NEW_PATH, label: "Jual Mobil Baru", icon: faCirclePlus },
];

const FOOTER_BUTTON_CLASS =
  "flex w-full items-center justify-center gap-3 rounded-md px-3 py-3 text-[15px] font-semibold transition-all duration-150 active:scale-[0.98] md:justify-start";

/** Mengambil maksimal dua huruf awal dari nama untuk avatar placeholder. */
function getInitials(name: string): string {
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("");

  return initials.toUpperCase() || "?";
}

export default function SellerHeader({ name, isAdmin }: SellerHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await createClient().auth.signOut();
    router.push("/cars");
    router.refresh();
  };

  return (
    <aside className="sticky top-0 flex h-screen w-16 shrink-0 flex-col justify-between border-r border-line bg-primary p-2 md:w-64 md:p-4">
      <div className="space-y-6">
        <header className="border-b border-line px-1 py-2 md:px-3">
          <div
            title={name}
            className="flex items-center justify-center gap-3 md:justify-start"
          >
            <span
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neutral-200 text-sm font-bold text-neutral-600"
            >
              {getInitials(name)}
            </span>

            <div className="hidden min-w-0 md:block">
              <p className="truncate text-sm font-bold text-neutral-900">
                {name}
              </p>
              <p className="text-xs text-muted">
                {isAdmin ? "Admin" : "Penjual"}
              </p>
            </div>
          </div>
        </header>

        <nav className="space-y-1" aria-label="Menu penjual">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;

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
              </Link>
            );
          })}
        </nav>
      </div>

      <footer className="space-y-1 border-t border-line pt-3">
        {isAdmin && (
          <Link
            href={ADMIN_SUBMISSIONS_PATH}
            title="Panel Admin"
            className={`${FOOTER_BUTTON_CLASS} border border-line text-neutral-900 hover:bg-surface`}
          >
            <FontAwesomeIcon
              icon={faUserShield}
              aria-hidden="true"
              className="h-4 w-4 shrink-0"
            />
            <span className="hidden md:inline">Panel Admin</span>
          </Link>
        )}

        <Link
          href="/cars"
          title="Beranda"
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
          title="Keluar"
          onClick={handleLogout}
          className={`${FOOTER_BUTTON_CLASS} cursor-pointer bg-second text-primary hover:brightness-90`}
        >
          <FontAwesomeIcon
            icon={faArrowRightFromBracket}
            aria-hidden="true"
            className="h-4 w-4 shrink-0"
          />
          <span className="hidden md:inline">Keluar</span>
        </button>
      </footer>
    </aside>
  );
}
