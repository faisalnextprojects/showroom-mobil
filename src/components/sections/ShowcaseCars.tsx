import Link from "next/link";
import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { INVENTORY_PATH } from "@/lib/inventory";
import BrandLogo from "./BrandLogo";

const SHOWCASE_LIMIT = 4;
const POPULAR_BRANDS_LIMIT = 8;
const SHOWROOM_NAME = "ZN AutoCar";

const BRAND_LOGO_DIR = "/assets/images/brands";
const BRAND_LOGO_EXT = "png";

type ShowcaseBrand = {
  brand: string;
  count: number;
};

const getAllBrands = unstable_cache(
  async (): Promise<ShowcaseBrand[]> => {
    const supabase = createPublicClient();

    const { data, error } = await supabase
      .from("cars")
      .select("brand")
      .in("status", ["available", "booked"]);

    if (error) {
      console.error("Failed to fetch showcase brands:", error.message);
      return [];
    }

    const grouped = new Map<string, ShowcaseBrand>();

    for (const row of (data ?? []) as { brand: string | null }[]) {
      const name = row.brand?.trim();
      if (!name) continue;

      const key = name.toLowerCase();
      const existing = grouped.get(key);

      if (existing) {
        existing.count += 1;
      } else {
        grouped.set(key, { brand: name, count: 1 });
      }
    }

    return Array.from(grouped.values());
  },
  ["showcase-brands"],
  { revalidate: 3600, tags: ["cars"] },
);

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function formatList(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  if (items.length === 2) return `${items[0]} dan ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, dan ${items[items.length - 1]}`;
}

function getBrandSlug(brand: string): string {
  return brand
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function getBrandLogo(brand: string): string {
  return `${BRAND_LOGO_DIR}/${getBrandSlug(brand)}.${BRAND_LOGO_EXT}`;
}

function ShowcaseBrandTile({ item }: { item: ShowcaseBrand }) {
  return (
    <li>
      <Link
        href={`${INVENTORY_PATH}?brand=${encodeURIComponent(item.brand)}`}
        aria-label={`Lihat semua mobil ${item.brand}`}
        className="group flex w-full overflow-hidden border-2 border-secondary bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <span className="flex w-10 shrink-0 items-center justify-center overflow-hidden bg-secondary py-3 text-primary sm:w-14">
          <span className="max-h-full rotate-180 truncate whitespace-nowrap text-sm font-black uppercase tracking-wider [writing-mode:vertical-rl] sm:text-lg">
            {item.brand}
          </span>
        </span>

        <span className="relative aspect-square min-w-0 flex-1 overflow-hidden bg-linear-to-b from-neutral-50 to-neutral-200">
          <BrandLogo
            src={getBrandLogo(item.brand)}
            brand={item.brand}
            sizes="(max-width: 640px) 45vw, (max-width: 1024px) 40vw, 20vw"
          />
        </span>
      </Link>
    </li>
  );
}

export default async function ShowcaseCars() {
  const allBrands = await getAllBrands();

  if (allBrands.length === 0) return null;

  const showcaseBrands = shuffle(allBrands).slice(0, SHOWCASE_LIMIT);

  const popularBrandNames = [...allBrands]
    .sort((a, b) => b.count - a.count)
    .slice(0, POPULAR_BRANDS_LIMIT)
    .map((item) => item.brand);

  return (
    <section
      aria-labelledby="showcase-cars-heading"
      className="bg-surface py-2 sm:py-10"
    >
      <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-8 lg:px-12">
        <div className="grid bg-primary shadow-sm lg:grid-cols-2">
          <ul className="grid list-none grid-cols-2 gap-3 p-4 sm:gap-4 sm:p-8 lg:p-12">
            {showcaseBrands.map((item) => (
              <ShowcaseBrandTile key={item.brand} item={item} />
            ))}
          </ul>

          <div className="relative flex flex-col justify-center bg-secondary p-8 text-primary sm:p-10 lg:p-16">
            <span
              aria-hidden="true"
              className="absolute left-0 top-1/2 hidden size-0 -translate-x-full -translate-y-1/2 border-y-14 border-r-16 border-y-transparent border-r-secondary lg:block"
            />

            <h2
              id="showcase-cars-heading"
              className="text-2xl font-extrabold uppercase leading-tight tracking-tight sm:text-3xl"
            >
              Apa saja merk dan model mobil yang paling dicari?
            </h2>
            <div aria-hidden="true" className="mb-6 mt-4 h-1 w-40 bg-accent" />

            <div className="space-y-4 text-base leading-relaxed text-justify">
              <p>
                Kendaraan yang paling banyak dicari, berdasarkan jumlah mobil
                yang tersedia, berasal dari merk {formatList(popularBrandNames)}
                , dan masih banyak lagi.
              </p>
              <p>
                Jika Anda belum pernah membeli mobil, memulai dari merk dan
                model yang populer bisa menjadi langkah yang aman untuk
                pembelian pertama. Setidaknya, Anda bisa mempercayakan{" "}
                {SHOWROOM_NAME} untuk membantu menemukan mobil pertama Anda, dan
                jika anda sedang ingin menjual mobil silahkan daftarkan
                penayangan iklan mobil Anda dikanal website kami atau datang
                langsung ke Showroom.
              </p>
            </div>

            <Link
              href="http://localhost:3000/masuk?next=%2Fjual-mobil"
              className="mt-8 inline-block self-start bg-accent px-6 py-4 text-sm font-extrabold uppercase italic tracking-wider text-secondary transition-colors hover:bg-accent-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Iklankan Mobil Anda
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
