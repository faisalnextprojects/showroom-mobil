import Link from "next/link";
import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import FeaturedCarsSlider from "@/components/sections/FeaturedCarsSlide";
import type { Car } from "@/types/cars";

const FEATURED_LIMIT = 12;
const INVENTORY_PATH = "/cars/inventor";

const getFeaturedCars = unstable_cache(
  async (): Promise<Car[]> => {
    const supabase = createPublicClient();

    const { data, error } = await supabase
      .from("cars")
      .select("*")
      .in("status", ["available", "booked"])
      .order("created_at", { ascending: false })
      .limit(FEATURED_LIMIT);

    if (error) {
      console.error("Failed to fetch featured vehicles:", error.message);
      return [];
    }

    return (data ?? []) as unknown as Car[];
  },
  ["featured-cars"],
  { revalidate: 3600, tags: ["cars"] },
);

export default async function FeaturedCars() {
  const cars = await getFeaturedCars();

  if (cars.length === 0) return null;

  return (
    <section
      aria-labelledby="featured-cars-heading"
      className="overflow-x-clip bg-surface py-16 sm:py-20"
    >
      <header className="mb-10 px-4 text-center">
        <h2
          id="featured-cars-heading"
          className="text-2xl font-extrabold uppercase tracking-tight text-secondary sm:text-3xl"
        >
          Mobil Pilihan Untuk Dijual
        </h2>
      </header>

      <FeaturedCarsSlider cars={cars} label="Mobil pilihan" />

      <footer className="mt-10 flex justify-center px-4">
        <Link
          href={INVENTORY_PATH}
          className="inline-flex h-14 items-center justify-center bg-secondary px-8 text-sm font-extrabold uppercase italic tracking-wider text-primary transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-surface sm:text-base"
        >
          Lihat Semua Inventaris
        </Link>
      </footer>
    </section>
  );
}
