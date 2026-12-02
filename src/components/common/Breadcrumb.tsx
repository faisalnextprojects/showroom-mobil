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
}

/**
 * Contoh:
 * <Breadcrumb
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
}: BreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <div className={containerClassName}>
        <ol className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] sm:text-sm">
          {items.map((item, index) => {
            const isLast = index === items.length - 1;

            return (
              <li
                key={`${item.label}-${index}`}
                className="flex min-w-0 items-center gap-2.5"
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
                    className="font-bold uppercase tracking-wide text-secondary underline underline-offset-[5px] transition-colors hover:text-secondary-dark"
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
