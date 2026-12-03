import Image from "next/image";
import Link from "next/link";
import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { INVENTORY_PATH } from "@/lib/inventory";
import type { Car } from "@/types/cars";

const SHOWCASE_LIMIT = 4;
const SHOWROOM_NAME = "AutoHigh";

type ShowcaseCar = Pick<
  Car,
  "id" | "slug" | "title" | "brand" | "image_url" | "images"
>;

// Daftar mobil di-cache 1 jam, pengacakan dilakukan di luar cache
// supaya urutannya berganti setiap halaman dimuat.
const getAllCars = unstable_cache(
  async (): Promise<ShowcaseCar[]> => {
    const supabase = createPublicClient();

    const { data, error } = await supabase
      .from("cars")
      .select("id, slug, title, brand, image_url, images")
      .in("status", ["available", "booked"])
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Failed to fetch showcase cars:", error.message);
      return [];
    }

    return (data ?? []) as unknown as ShowcaseCar[];
  },
  ["showcase-cars"],
  { revalidate: 3600, tags: ["cars"] },
);

// Fisher-Yates, tidak mengubah array asli
function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function getCoverImage(car: ShowcaseCar): string | null {
  return car.image_url || car.images?.[0] || null;
}

function ShowcaseCarTile({ car }: { car: ShowcaseCar }) {
  const coverImage = getCoverImage(car);

  return (
    <li>
      <Link
        href={`/cars/${car.slug}`}
        className="group flex h-full overflow-hidden border border-secondary bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <span className="flex w-10 shrink-0 rotate-180 items-center justify-center bg-secondary px-1 text-xs font-black uppercase tracking-wider text-primary [writing-mode:vertical-rl] sm:w-16 sm:text-sm">
          {car.brand}
        </span>

        <figure className="relative m-0 aspect-4/3 flex-1 overflow-hidden bg-neutral-100">
          {coverImage ? (
            <Image
              src={coverImage}
              alt={car.title}
              fill
              sizes="(max-width: 640px) 40vw, (max-width: 1024px) 30vw, 20vw"
              className="origin-center translate-x-[10%] scale-125 object-cover transition-transform duration-500 ease-out group-hover:translate-x-0"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs font-medium text-neutral-400">
              Foto belum tersedia
            </div>
          )}

          <figcaption className="absolute inset-x-0 bottom-0 truncate bg-linear-to-t from-neutral-950/80 to-transparent px-3 pb-2 pt-6 text-xs font-bold text-white">
            {car.title}
          </figcaption>
        </figure>
      </Link>
    </li>
  );
}

export default async function ShowcaseCars() {
  const allCars = await getAllCars();

  if (allCars.length === 0) return null;

  const showcaseCars = shuffle(allCars).slice(0, SHOWCASE_LIMIT);

  return (
    <section
      aria-labelledby="showcase-cars-heading"
      className="bg-surface py-16 sm:py-10"
    >
      {/* Lebar container sama dengan Navbar */}
      <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-8 lg:px-12">
        <div className="grid bg-primary shadow-sm lg:grid-cols-2">
          <ul className="grid list-none grid-cols-2 gap-3 p-4 sm:gap-4 sm:p-8 lg:p-12">
            {showcaseCars.map((car) => (
              <ShowcaseCarTile key={car.id} car={car} />
            ))}
          </ul>

          <div className="relative flex flex-col justify-center bg-secondary p-8 text-primary sm:p-10 lg:p-16">
            {/* Panah penunjuk ke grid mobil (hanya desktop) */}
            <span
              aria-hidden="true"
              className="absolute left-0 top-1/2 hidden size-0 -translate-x-full -translate-y-1/2 border-y-14 border-r-16 border-y-transparent border-r-secondary lg:block"
            />

            <h2
              id="showcase-cars-heading"
              className="text-2xl font-extrabold uppercase leading-tight tracking-tight sm:text-3xl"
            >
              What are the most popular classic car makes and models?
            </h2>
            <div aria-hidden="true" className="mb-6 mt-4 h-1 w-40 bg-accent" />

            <div className="space-y-4 text-base leading-relaxed">
              <p>
                Our most commonly sold vehicles in order of popularity based on
                sales volume are the Ford Mustang, Chevrolet Camaro, Corvette,
                Chevelle, Chevy C10 Truck, Bel Air, F-100, Firebird, Impala,
                Chevy 3100 Truck, Nova, Thunderbird, Cutlass, El Camino, GTO and
                the list goes on.
              </p>
              <p>
                If you&rsquo;ve never purchased a classic car, starting with a
                popular make and model can be a safe route for your first
                purchase. At the very least, you can trust {SHOWROOM_NAME} to
                consign your first classic car and ideally sell it for you
                quickly if you decide you want to buy a different classic car
                the second time.
              </p>
            </div>

            <Link
              href={INVENTORY_PATH}
              className="mt-8 inline-block self-start bg-accent px-6 py-4 text-sm font-extrabold uppercase italic tracking-wider text-secondary transition-colors hover:bg-accent-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              View all popular vehicles
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
