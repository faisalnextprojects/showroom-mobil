import { redirect } from "next/navigation";
import InventoryFilter from "@/components/sections/InventoryFilter";
import FeaturedCars from "@/components/sections/FeaturedCars";
import ShowcaseCars from "@/components/sections/ShowcaseCars";
import HeroVideo from "@/components/sections/HeroVideo";
import AboutUs from "@/components/sections/AboutUs";
import Faq from "@/components/sections/Faq";

const INVENTORY_PATH = "/cars/inventor";

/** Parameter yang dikirim ke halaman inventaris (yang didukung di sana). */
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

  // Pencarian dari navbar (/cars?search=...) atau filter apa pun
  // diteruskan ke halaman inventaris, tempat hasilnya ditampilkan.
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
      <section className="relative h-[90vh] max-h-[950px] min-h-[650px] w-full overflow-hidden bg-neutral-950">
        <HeroVideo
          poster="/images/hero-video-poster.jpg"
          videoUrl="https://maosiwlabnfutfurbiqk.supabase.co/storage/v1/object/public/car-videos/video.mp4"
        />
      </section>

      <div className="relative z-30 mx-auto -mt-28 max-w-screen-2xl px-4 sm:-mt-32 sm:px-6 lg:px-8">
        <InventoryFilter />
      </div>

      <FeaturedCars />

      {/* Pilihan unit acak dari seluruh mobil yang ada */}
      <ShowcaseCars />

      {/* Tentang dealer: foto showroom, mobil unit, dan lantai (images/bg) */}
      <AboutUs />

      <Faq />
    </main>
  );
}

//halaman utama
