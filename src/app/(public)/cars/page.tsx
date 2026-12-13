import Image from "next/image";
import { redirect } from "next/navigation";
import InventoryFilter from "@/components/sections/InventoryFilter";
import FeaturedCars from "@/components/sections/FeaturedCars";
import ShowcaseCars from "@/components/sections/ShowcaseCars";
import AboutUs from "@/components/sections/AboutUs";
import Faq from "@/components/sections/Faq";

const INVENTORY_PATH = "/cars/inventor";

const HERO_IMAGE_URL =
  "https://maosiwlabnfutfurbiqk.supabase.co/storage/v1/object/public/Hero-Images/hero%20(1).jpeg";

const INVENTORY_PARAMS = [
  "search",
  "brand",
  "condition",
  "transmission",
  "max_price",
  "max_km",
] as const;

type SearchParamsType = Record<string, string | string[] | undefined>;

interface CarsHomePageProps {
  searchParams: Promise<SearchParamsType>;
}

export default async function CarsHomePage({
  searchParams,
}: CarsHomePageProps) {
  const filters = await searchParams;
  const params = new URLSearchParams();

  for (const key of INVENTORY_PARAMS) {
    const raw = filters[key];
    const value = (Array.isArray(raw) ? raw[0] : raw)?.trim();

    if (value && value !== "All") params.set(key, value);
  }

  const query = params.toString();
  if (query) redirect(`${INVENTORY_PATH}?${query}`);

  return (
    <main className="min-h-screen bg-surface">
      <section className="relative h-[80vh] max-h-[950px] min-h-[650px] w-full overflow-hidden bg-neutral-950">
        <Image
          src={HERO_IMAGE_URL}
          alt="Showroom mobil"
          fill
          preload
          sizes="100vw"
          className="object-cover"
        />
      </section>

      <div className="relative z-30 mx-auto -mt-28 max-w-screen-2xl px-4 sm:-mt-32 sm:px-6 lg:px-8">
        <InventoryFilter />
      </div>

      <FeaturedCars />
      <ShowcaseCars />
      <AboutUs />
      <Faq />
    </main>
  );
}
