import { createPublicClient } from "@/lib/supabase/public";
import { notFound } from "next/navigation";
import { unstable_cache } from "next/cache";
import Breadcrumb from "@/components/common/Breadcrumb";
import CarDetailContent from "@/components/sections/CarDetailContent";
import MobileStickyBar from "@/components/common/MobileStickyBar";
import DesktopCarActions from "@/components/sections/DesktopCarActions";
import FontAwesomeIcon from "@/components/common/FontAwesomeIcon";
import {
  faGasPump,
  faGears,
  faCalendar,
  faRoad,
  faCar,
  faTag,
} from "@fortawesome/free-solid-svg-icons";
import type { Car } from "@/types/cars";

interface CarDetailPageProps {
  params: Promise<{ slug: string }>;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUUID(value: string) {
  return UUID_REGEX.test(value);
}

const getCachedCar = unstable_cache(
  async (slugParam: string): Promise<Car | null> => {
    const supabase = createPublicClient();

    const { data: dataBySlug } = await supabase
      .from("cars")
      .select("*")
      .eq("slug", slugParam)
      .maybeSingle();

    if (dataBySlug) {
      return dataBySlug as Car;
    }

    if (isUUID(slugParam) || !Number.isNaN(Number(slugParam))) {
      const { data: dataById } = await supabase
        .from("cars")
        .select("*")
        .eq("id", slugParam)
        .maybeSingle();

      return (dataById as Car | null) ?? null;
    }

    return null;
  },
  ["car-detail-cache-key"],
  { revalidate: 3600, tags: ["cars"] },
);

export default async function CarDetailPage({ params }: CarDetailPageProps) {
  const resolvedParams = await params;
  const rawParam = decodeURIComponent(resolvedParams.slug);

  const car = await getCachedCar(rawParam);

  if (!car) {
    notFound();
  }

  const rawPrice = car.price || 0;
  const rawDiscount = car.discount_price || 0;

  let discountCutAmount = 0;
  let discountPercentage = 0;

  if (rawDiscount > 0 && rawPrice > 0) {
    if (rawDiscount <= 100) {
      discountPercentage = rawDiscount;
      discountCutAmount = Math.round((rawPrice * rawDiscount) / 100);
    } else {
      discountCutAmount = rawDiscount;
      discountPercentage = Math.min(
        100,
        Math.max(0, Math.round((rawDiscount / rawPrice) * 100)),
      );
    }
  }

  const hasDiscount = discountCutAmount > 0;
  const finalPrice = Math.max(0, rawPrice - discountCutAmount);

  const carTitle =
    car.title || `${car.brand} ${car.model} ${car.variant || ""}`.trim();

  const whatsappInquireMsg = encodeURIComponent(
    `Halo, saya tertarik dengan ${carTitle} (${car.year}). Mohon informasi detailnya.`,
  );

  return (
    <main className="relative min-h-screen bg-primary pb-28 pt-20 text-neutral-100 sm:pt-24 lg:pb-20 lg:pt-28">
      <Breadcrumb
        items={[
          { label: "Beranda", href: "/cars" },
          { label: "Inventaris", href: "/cars/inventor" },
          { label: carTitle },
        ]}
        className="py-4"
      />

      <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
        <CarDetailContent car={car}>
          <article className="space-y-6">
            <header className="space-y-2">
              <h1 className="text-2xl font-semibold leading-tight tracking-tight text-white sm:text-3xl lg:text-4xl">
                {carTitle}
              </h1>

              <div className="pt-1">
                <span className="block text-[10px] font-medium uppercase tracking-widest text-neutral-400 sm:text-xs">
                  Harga
                </span>
                <div className="mt-1 flex flex-wrap items-baseline gap-3">
                  <p className="text-2xl font-bold tracking-tight text-[#b89563] sm:text-3xl lg:text-4xl">
                    IDR {finalPrice.toLocaleString("id-ID")}
                  </p>

                  {hasDiscount && (
                    <div className="flex items-center gap-2">
                      <span className="text-base font-medium text-neutral-500 line-through sm:text-lg">
                        IDR {rawPrice.toLocaleString("id-ID")}
                      </span>
                      <span className="rounded-xs bg-red-600/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white sm:text-xs">
                        Hemat {discountPercentage}%
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </header>

            <section aria-label="Spesifikasi Utama">
              <dl className="divide-y divide-neutral-800/80 border-y border-neutral-800">
                <div className="flex items-center justify-between py-3">
                  <dt className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-neutral-400">
                    <FontAwesomeIcon
                      icon={faCar}
                      aria-hidden="true"
                      className="h-4 w-4 text-neutral-500"
                    />
                    Merek
                  </dt>
                  <dd className="text-sm font-bold uppercase text-white">
                    {car.brand}
                  </dd>
                </div>

                <div className="flex items-center justify-between py-3">
                  <dt className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-neutral-400">
                    <FontAwesomeIcon
                      icon={faTag}
                      aria-hidden="true"
                      className="h-4 w-4 text-neutral-500"
                    />
                    Kondisi
                  </dt>
                  <dd className="text-sm font-bold uppercase text-white">
                    {car.condition}
                  </dd>
                </div>

                <div className="flex items-center justify-between py-3">
                  <dt className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-neutral-400">
                    <FontAwesomeIcon
                      icon={faCalendar}
                      aria-hidden="true"
                      className="h-4 w-4 text-neutral-500"
                    />
                    Tahun
                  </dt>
                  <dd className="text-sm font-bold uppercase text-white">
                    {car.year}
                  </dd>
                </div>

                <div className="flex items-center justify-between py-3">
                  <dt className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-neutral-400">
                    <FontAwesomeIcon
                      icon={faRoad}
                      aria-hidden="true"
                      className="h-4 w-4 text-neutral-500"
                    />
                    Jarak Tempuh
                  </dt>
                  <dd className="text-sm font-bold uppercase text-white">
                    {car.mileage
                      ? `${Number(car.mileage).toLocaleString("id-ID")} km`
                      : "-"}
                  </dd>
                </div>

                <div className="flex items-center justify-between py-3">
                  <dt className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-neutral-400">
                    <FontAwesomeIcon
                      icon={faGears}
                      aria-hidden="true"
                      className="h-4 w-4 text-neutral-500"
                    />
                    Transmisi
                  </dt>
                  <dd className="text-sm font-bold uppercase text-white">
                    {car.transmission}
                  </dd>
                </div>

                <div className="flex items-center justify-between py-3">
                  <dt className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-neutral-400">
                    <FontAwesomeIcon
                      icon={faGasPump}
                      aria-hidden="true"
                      className="h-4 w-4 text-neutral-500"
                    />
                    Bahan Bakar
                  </dt>
                  <dd className="text-sm font-bold uppercase text-white">
                    {car.fuel_type}
                  </dd>
                </div>
              </dl>
            </section>

            <DesktopCarActions
              car={car}
              whatsappInquireMsg={whatsappInquireMsg}
            />
          </article>
        </CarDetailContent>
      </div>

      <MobileStickyBar carTitle={carTitle} year={car.year} car={car} />
    </main>
  );
}
