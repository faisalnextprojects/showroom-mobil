import Link from "next/link";
import FontAwesomeIcon from "@/components/common/FontAwesomeIcon";
import { faChevronRight } from "@fortawesome/free-solid-svg-icons";

export interface BreadcrumbItem {
  label: string;
  /**
   * Ada href  : tampil tebal, biru, bergaris bawah (meski item terakhir).
   * Tanpa href: tampil abu-abu biasa (mis. judul mobil).
   */
  href?: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  /** Kelas untuk elemen <nav> (mis. jarak atas/bawah). */
  className?: string;
  /** Kelas pembungkus lebar; sesuaikan dengan lebar konten halaman. */
  containerClassName?: string;
  /**
   * true: breadcrumb menempel (sticky) di atas layar, hanya di mobile
   * (di bawah breakpoint md). Di md ke atas kembali normal.
   */
  stickyOnMobile?: boolean;
  /**
   * Offset sticky dari atas layar. Isi dengan tinggi header jika header
   * juga sticky/fixed di mobile (mis. "top-16"). Default: "top-0".
   */
  stickyTopClassName?: string;
}

// Hanya aktif di mobile. `md:static` mengembalikan ke alur normal di md ke atas.
// Background dan padding vertikal diatur dari halaman lewat `className`
// (mis. "bg-primary py-3 md:py-4"), karena sticky butuh background solid.
const STICKY_NAV_CLASS =
  "sticky z-30 border-b border-black/5 md:static md:z-auto md:border-b-0";

/**
 * Contoh:
 * <Breadcrumb
 *   stickyOnMobile
 *   items={[
 *     { label: "Beranda", href: "/cars" },
 *     { label: "Inventaris", href: "/cars/inventor" },
 *     { label: "2005 Nissan 350Z" },
 *   ]}
 * />
 */
export default function Breadcrumb({
  items,
  className = "",
  containerClassName = "mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8",
  stickyOnMobile = false,
  stickyTopClassName = "top-0",
}: BreadcrumbProps) {
  const navClassName = stickyOnMobile
    ? `${STICKY_NAV_CLASS} ${stickyTopClassName} ${className}`
    : className;

  // Saat sticky, satu baris saja di mobile agar tinggi bar tidak berubah-ubah.
  const listWrapClass = stickyOnMobile
    ? "flex-nowrap md:flex-wrap"
    : "flex-wrap";

  return (
    <nav aria-label="Breadcrumb" className={navClassName}>
      <div className={containerClassName}>
        <ol
          className={`flex ${listWrapClass} items-center gap-x-2.5 gap-y-1 text-[13px] sm:text-sm`}
        >
          {items.map((item, index) => {
            const isLast = index === items.length - 1;

            return (
              <li
                key={`${item.label}-${index}`}
                className={`flex items-center gap-2.5 ${
                  item.href ? "shrink-0" : "min-w-0"
                }`}
              >
                {index > 0 && (
                  <FontAwesomeIcon
                    icon={faChevronRight}
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 text-muted"
                  />
                )}

                {item.href ? (
                  <Link
                    href={item.href}
                    aria-current={isLast ? "page" : undefined}
                    className="whitespace-nowrap font-bold uppercase tracking-wide text-secondary underline underline-offset-[5px] transition-colors hover:text-secondary-dark"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <span
                    aria-current={isLast ? "page" : undefined}
                    title={item.label}
                    className="max-w-[12rem] truncate text-muted sm:max-w-md"
                  >
                    {item.label}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
