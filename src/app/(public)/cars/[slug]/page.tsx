import { notFound } from "next/navigation";
import { unstable_cache } from "next/cache";
import Image from "next/image";
import { createPublicClient } from "@/lib/supabase/public";
import Breadcrumb from "@/components/common/Breadcrumb";
import CarDetailContent from "@/components/sections/CarDetailContent";
import DetailSectionNav, {
  type DetailSectionLink,
} from "@/components/sections/DetailSectionNav";
import MobileStickyBar from "@/components/common/MobileStickyBar";
import DesktopCarActions from "@/components/sections/DesktopCarActions";
import { CONDITION_LABELS, FUEL_LABELS, type Car } from "@/types/cars";
import { formatEngine, formatOwner, formatSeats } from "@/lib/car-details";

interface CarDetailPageProps {
  params: Promise<{ slug: string }>;
}

interface SpecItem {
  label: string;
  value: string | number | null | undefined;
}

interface SpecListProps {
  items: SpecItem[];
  variant: "inline" | "stacked";
}

interface PhotoSectionProps {
  id: string;
  title: string;
  images: string[];
  altText: string;
}

interface ChecklistSectionProps {
  id: string;
  title: string;
  items: string[];
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const SECTION_HEADING_CLASS =
  "border-b border-line pb-3 text-2xl font-bold uppercase text-secondary";

function isUUID(value: string) {
  return UUID_REGEX.test(value);
}

function formatRupiah(value: number) {
  return `IDR ${value.toLocaleString("id-ID")}`;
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

function SpecList({ items, variant }: SpecListProps) {
  const isStacked = variant === "stacked";

  return (
    <dl className={isStacked ? "px-5 pb-4" : undefined}>
      {items.map(({ label, value }) => (
        <div
          key={label}
          className={
            isStacked
              ? "border-b border-line py-3 last:border-b-0"
              : "flex items-center justify-between gap-4 border-b border-line py-2.5 last:border-b-0"
          }
        >
          <dt className="text-xs font-bold uppercase tracking-wide text-muted">
            {label}
          </dt>
          <dd
            className={
              isStacked
                ? "mt-1 text-base text-secondary"
                : "text-right text-sm text-secondary"
            }
          >
            {value || "-"}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function PhotoSection({ id, title, images, altText }: PhotoSectionProps) {
  if (images.length === 0) return null;

  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className="scroll-mt-32 space-y-4"
    >
      <h2 id={`${id}-heading`} className={SECTION_HEADING_CLASS}>
        {title}
      </h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {images.map((src, index) => (
          <li
            key={src}
            className="relative aspect-[4/3] overflow-hidden bg-primary"
          >
            <Image
              src={src}
              alt={`${altText} - foto ${title.toLowerCase()} ke-${index + 1}`}
              fill
              sizes="(max-width: 640px) 50vw, 25vw"
              className="object-cover"
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

function ChecklistSection({ id, title, items }: ChecklistSectionProps) {
  if (items.length === 0) return null;

  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className="scroll-mt-32 space-y-4"
    >
      <h2 id={`${id}-heading`} className={SECTION_HEADING_CLASS}>
        {title}
      </h2>
      <ul className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
        {items.map((item) => (
          <li
            key={item}
            className="flex items-center gap-3 border-b border-line py-2 text-base text-ink"
          >
            <span
              aria-hidden="true"
              className="flex h-5 w-5 shrink-0 items-center justify-center bg-accent text-xs font-bold text-secondary"
            >
              ✓
            </span>
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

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

  const conditionLabel = CONDITION_LABELS[car.condition] ?? car.condition;
  const fuelLabel = FUEL_LABELS[car.fuel_type] ?? car.fuel_type;

  const mileageLabel = car.mileage
    ? `${Number(car.mileage).toLocaleString("id-ID")} km`
    : "-";

  const ownerLabel = formatOwner(car.owner_count);
  const plateLabel = car.plate_code?.toUpperCase() || null;
  const seatsLabel = formatSeats(car.seats);
  const engineLabel = formatEngine(car.engine_cc);

  const whatsappInquireMsg = encodeURIComponent(
    `Halo, saya tertarik dengan ${carTitle} (${car.year}). Mohon informasi detailnya.`,
  );

  const quickSpecs: SpecItem[] = [
    { label: "Kondisi", value: conditionLabel },
    { label: "Tahun", value: car.year },
    { label: "Jarak Tempuh", value: mileageLabel },
    { label: "Transmisi", value: car.transmission },
    { label: "Bahan Bakar", value: fuelLabel },
    { label: "Mesin", value: engineLabel },
    { label: "Pemilik", value: ownerLabel },
  ];

  const fullSpecs: SpecItem[] = [
    { label: "Merek", value: car.brand },
    { label: "Model", value: car.model },
    { label: "Tipe", value: car.variant },
    { label: "Kondisi", value: conditionLabel },
    { label: "Tahun", value: car.year },
    { label: "Jarak Tempuh", value: mileageLabel },
    { label: "Transmisi", value: car.transmission },
    { label: "Bahan Bakar", value: fuelLabel },
    { label: "Kapasitas Mesin", value: engineLabel },
    { label: "Jumlah Kursi", value: seatsLabel },
    { label: "Pemilik", value: ownerLabel },
    { label: "Plat Nomor", value: plateLabel },
    { label: "Kota", value: car.city },
  ];

  const exteriorImages = car.exterior_images ?? [];
  const interiorImages = car.interior_images ?? [];
  const features = car.features ?? [];
  const documents = car.documents ?? [];

  const sectionLinks: DetailSectionLink[] = [
    ...(documents.length > 0 ? [{ id: "dokumen", label: "Dokumen" }] : []),
    { id: "deskripsi", label: "Deskripsi" },
    ...(features.length > 0 ? [{ id: "fitur", label: "Fitur" }] : []),
    ...(exteriorImages.length > 0
      ? [{ id: "eksterior", label: "Eksterior" }]
      : []),
    ...(interiorImages.length > 0
      ? [{ id: "interior", label: "Interior" }]
      : []),
  ];

  return (
    <main className="min-h-screen bg-surface text-ink">
      <div aria-hidden="true" className="h-20 bg-primary sm:h-24 lg:h-28" />

      <Breadcrumb
        stickyOnMobile
        stickyTopClassName="top-20"
        className="bg-primary py-3 md:py-4"
        items={[
          { label: "Beranda", href: "/cars" },
          { label: "Inventaris", href: "/cars/inventor" },
          { label: carTitle },
        ]}
      />

      <div className="bg-primary pb-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <CarDetailContent car={car}>
            <article className="space-y-5">
              <header className="space-y-1">
                <p className="text-xl font-light uppercase tracking-wide text-secondary sm:text-2xl">
                  {car.year} {car.brand}
                </p>
                <h1 className="text-2xl font-bold uppercase leading-tight text-secondary sm:text-3xl">
                  {carTitle}
                </h1>
                {car.city && (
                  <p className="text-sm text-muted">
                    Lokasi unit:{" "}
                    <span className="text-secondary">{car.city}</span>
                  </p>
                )}
              </header>

              <section
                aria-label="Harga"
                className="flex items-stretch border-2 border-line"
              >
                <div className="flex flex-1 flex-wrap items-baseline gap-x-3 px-4 py-3">
                  <p className="text-2xl font-bold text-secondary">
                    {formatRupiah(finalPrice)}
                  </p>
                  {hasDiscount && (
                    <del className="text-sm text-muted">
                      {formatRupiah(rawPrice)}
                    </del>
                  )}
                </div>

                {hasDiscount && (
                  <p className="flex shrink-0 flex-col items-center justify-center bg-secondary px-4 text-center text-xs font-bold uppercase italic leading-tight text-white">
                    <span>Hemat</span>
                    <span className="text-base">{discountPercentage}%</span>
                  </p>
                )}
              </section>

              <section aria-label="Spesifikasi Utama">
                <SpecList items={quickSpecs} variant="inline" />
              </section>

              <section
                aria-labelledby="heading-tertarik"
                className="hidden space-y-3 lg:block"
              >
                <h2
                  id="heading-tertarik"
                  className="text-center text-lg text-secondary"
                >
                  Tertarik dengan kendaraan ini?
                </h2>
                <DesktopCarActions
                  car={car}
                  whatsappInquireMsg={whatsappInquireMsg}
                />
              </section>
            </article>
          </CarDetailContent>
        </div>
      </div>

      <section
        aria-label="Detail Kendaraan"
        className="pb-28 pt-10 lg:pb-20 lg:pt-12"
      >
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="hidden lg:col-span-2 lg:block">
            <DetailSectionNav links={sectionLinks} />
          </div>

          <div className="space-y-12 lg:col-span-6">
            <ChecklistSection id="dokumen" title="Dokumen" items={documents} />

            <section
              id="deskripsi"
              aria-labelledby="deskripsi-heading"
              className="scroll-mt-32 space-y-4"
            >
              <h2 id="deskripsi-heading" className={SECTION_HEADING_CLASS}>
                Deskripsi
              </h2>
              <p className="whitespace-pre-line text-base leading-relaxed text-ink">
                {car.description ||
                  "Belum ada deskripsi tambahan untuk unit ini. Hubungi kami untuk informasi lebih lanjut."}
              </p>
            </section>

            <ChecklistSection id="fitur" title="Fitur" items={features} />

            <PhotoSection
              id="eksterior"
              title="Eksterior"
              images={exteriorImages}
              altText={carTitle}
            />
            <PhotoSection
              id="interior"
              title="Interior"
              images={interiorImages}
              altText={carTitle}
            />
          </div>

          <aside
            aria-labelledby="spesifikasi-heading"
            className="lg:col-span-4"
          >
            <div className="bg-primary">
              <h2
                id="spesifikasi-heading"
                className="border-b border-line px-5 py-5 text-center text-3xl font-bold uppercase text-secondary"
              >
                Spesifikasi
              </h2>
              <SpecList items={fullSpecs} variant="stacked" />
            </div>
          </aside>
        </div>
      </section>

      <MobileStickyBar carTitle={carTitle} year={car.year} car={car} />
    </main>
  );
}
