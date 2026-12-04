"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
  faCarSide,
  faCirclePlus,
  faCalendarCheck,
  faCommentDots,
  faArrowRightFromBracket,
  faHouse,
} from "@fortawesome/free-solid-svg-icons";
import { createClient } from "@/lib/supabase/client";
import FontAwesomeIcon from "@/components/common/FontAwesomeIcon";

interface AdminNavItem {
  href: string;
  label: string;
  icon: IconDefinition;
}

const LOGIN_PATH = "/admin/login";

const ADMIN_NAV_ITEMS: readonly AdminNavItem[] = [
  { href: "/admin/cars", label: "Katalog Mobil", icon: faCarSide },
  { href: "/admin/cars/new", label: "Tambah Mobil", icon: faCirclePlus },
  {
    href: "/admin/settings",
    label: "Booking & Test Drive",
    icon: faCalendarCheck,
  },
  { href: "/admin/dashboard", label: "No Sales", icon: faCommentDots },
];

const FOOTER_BUTTON_CLASS =
  "flex w-full items-center justify-center gap-3 rounded-md px-3 py-3 text-[15px] font-semibold transition-all duration-150 active:scale-[0.98] md:justify-start";

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push(LOGIN_PATH);
    router.refresh();
  };

  if (pathname === LOGIN_PATH) {
    return (
      <main className="min-h-screen bg-surface text-secondary">{children}</main>
    );
  }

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

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={item.label}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex items-center justify-center gap-3 rounded-md px-3 py-4 text-[13px] font-semibold transition-colors active:scale-[0.98] md:justify-start ${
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
