import Image from "next/image";
import Link from "next/link";
import Breadcrumb from "@/components/common/Breadcrumb";

export interface InventoryBreadcrumb {
  label: string;
  href: string;
}

export interface InventoryTab {
  label: string;
  href: string;
  isActive: boolean;
}

interface InventoryHeroProps {
  title: string;
  total: number;
  breadcrumbs: InventoryBreadcrumb[];
  tabs: InventoryTab[];
}

const TAB_CLASS =
  "inline-flex h-12 items-center whitespace-nowrap border-b-4 px-4 text-xs font-extrabold uppercase italic tracking-wider transition-colors sm:px-6 sm:text-sm";

export default function InventoryHero({
  title,
  total,
  breadcrumbs,
  tabs,
}: InventoryHeroProps) {
  return (
    <>
      {/* Breadcrumb khusus mobile: paling atas, di atas gambar, bg biru */}
      <div className="bg-secondary text-primary lg:hidden">
        <div className="mx-auto w-full max-w-[1800px] px-4 py-2.5 sm:px-8">
          <div className="brightness-0 invert">
            <Breadcrumb items={breadcrumbs} containerClassName="w-full" />
          </div>
        </div>
      </div>

      <header className="relative overflow-hidden">
        <Image
          src="/images/inventor/inventor_bg.webp"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-secondary/70" />

        <div className="relative mx-auto flex w-full max-w-[1800px] flex-col items-center px-4 py-4 text-center sm:px-8 sm:py-5 xl:px-12">
          <h1 className="text-2xl font-extrabold uppercase italic tracking-[0.2em] text-accent sm:text-3xl">
            {title}
          </h1>
          <p className="mt-1 text-sm font-bold uppercase italic tracking-[0.2em] text-accent sm:text-base">
            {total.toLocaleString("id-ID")} Unit Tersedia
          </p>
        </div>
      </header>

      <div className="bg-secondary text-primary">
        <div className="mx-auto grid w-full max-w-[1800px] px-4 sm:px-8 lg:grid-cols-[1fr_auto_1fr] lg:items-center xl:px-12">
          {/* Breadcrumb desktop: tetap di bar biru bawah hero */}
          <div className="hidden brightness-0 invert lg:block">
            <Breadcrumb items={breadcrumbs} containerClassName="w-full" />
          </div>

          <nav aria-label="Filter kondisi mobil" className="overflow-x-auto">
            <ul className="flex items-center lg:justify-center">
              {tabs.map((tab) => (
                <li key={tab.href}>
                  <Link
                    href={tab.href}
                    aria-current={tab.isActive ? "page" : undefined}
                    className={`${TAB_CLASS} ${
                      tab.isActive
                        ? "border-accent text-accent"
                        : "border-transparent text-primary hover:text-accent"
                    }`}
                  >
                    {tab.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </>
  );
}
