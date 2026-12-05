"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  ADMIN_SUBMISSIONS_PATH,
  SELL_CAR_NEW_PATH,
  SELL_CAR_PATH,
} from "@/lib/routes";

interface SellerHeaderProps {
  name: string;
  isAdmin: boolean;
}

const NAV_ITEMS = [
  { href: SELL_CAR_PATH, label: "Pengajuan Saya" },
  { href: SELL_CAR_NEW_PATH, label: "Jual Mobil Baru" },
] as const;

export default function SellerHeader({ name, isAdmin }: SellerHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await createClient().auth.signOut();
    router.push("/cars");
    router.refresh();
  };

  return (
    <header className="border-b border-line bg-primary">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
        <Link href="/cars" aria-label="Kembali ke beranda" className="shrink-0">
          <figure className="relative m-0 h-10 w-36">
            <Image
              src="/images/logo.png"
              alt="Showroom Logo"
              fill
              priority
              className="object-contain object-left"
            />
          </figure>
        </Link>

        <nav
          aria-label="Menu penjual"
          className="order-3 flex w-full gap-1 sm:order-none sm:w-auto sm:flex-1"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`rounded-md px-3 py-2 text-[13px] font-semibold transition-colors ${
                  isActive
                    ? "bg-accent text-neutral-900"
                    : "text-muted hover:bg-surface"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <span className="hidden max-w-40 truncate text-xs font-semibold text-neutral-900 sm:block">
            {name}
          </span>

          {isAdmin && (
            <Link
              href={ADMIN_SUBMISSIONS_PATH}
              className="rounded-md border border-line px-3 py-2 text-xs font-semibold text-neutral-900 transition-colors hover:border-secondary"
            >
              Panel Admin
            </Link>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="cursor-pointer rounded-md bg-second px-3 py-2 text-xs font-semibold text-primary transition-all hover:brightness-90"
          >
            Keluar
          </button>
        </div>
      </div>
    </header>
  );
}
