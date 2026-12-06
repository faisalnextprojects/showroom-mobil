"use client";

import Image from "next/image";
import Link from "next/link";

const IMG = {
  showroom: "/assets/images/bg/cars.jpg",
  unit: "/assets/images/bg/unit2.webp",
  floor: "/assets/images/bg/floor.jpg",
} as const;

const blockContextMenu = (e: React.SyntheticEvent) => e.preventDefault();

type ProtectedImageProps = Omit<
  React.ComponentProps<typeof Image>,
  "draggable" | "onContextMenu" | "onDragStart"
>;

function ProtectedImage({ className = "", ...props }: ProtectedImageProps) {
  return (
    <Image
      {...props}
      draggable={false}
      onContextMenu={blockContextMenu}
      onDragStart={blockContextMenu}
      className={`pointer-events-none select-none [-webkit-touch-callout:none] [-webkit-user-drag:none] ${className}`}
    />
  );
}

export default function AboutUs() {
  return (
    <section
      aria-labelledby="about-us-title"
      onContextMenu={blockContextMenu}
      className="relative isolate overflow-hidden bg-[#004a8a] text-white mt-10"
    >
      <div className="mx-auto w-full max-w-[1400px] xl:px-12">
        <div className="relative [container-type:inline-size] xl:aspect-[1328/770]">
          <article className="relative z-20 px-12 pt-12 text-[15px] sm:px-[4.5rem] sm:pt-16 lg:px-28 xl:absolute xl:left-0 xl:top-[10%] xl:w-[52.6%] xl:p-0 xl:text-[1.303cqw]">
            <header>
              <h2
                id="about-us-title"
                className="text-[1.6em] font-extrabold uppercase leading-none tracking-tight"
              >
                tentang ZN AutoCar
              </h2>
              <div
                aria-hidden="true"
                className="mt-[0.7em] h-[3px] w-40 bg-[#f4c93a] xl:w-[38.7%]"
              />
            </header>

            <p className="mt-[1.3em] max-w-2xl leading-[1.35] xl:max-w-none text-justify">
              ZN Auto Car adalah showroom jual beli mobil baru dan bekas yang
              berlokasi di Jalan Raya Rangkasbitung–Pandeglang KM 8,
              Warunggunung, Lebak. Kami menyediakan beragam pilihan unit siap
              pakai dari berbagai merek. Setiap unit yang masuk sudah dicek
              kondisinya secara menyeluruh, mulai dari mesin, kelistrikan,
              hingga kelengkapan surat-surat yang terjamin aman. Di ZN Autocar
              Anda juga bisa melakukan test drive unit yang Anda pilih dengan
              menghubungi kontak kami, atau Anda bisa melakukan penjadwalan test
              drive melalui kanal website kami untuk memastikan keberadaan stok
              unit sebelum anda mendatangi showroom.
            </p>

            <Link
              href="#"
              className="mt-[1.6em] inline-block bg-[#f4c93a] px-[1.4em] py-[1.25em] text-[0.84em] font-bold uppercase italic leading-none tracking-wide text-[#004a8a] transition-colors hover:bg-accent-dark"
            >
              Selengkapnya
            </Link>
          </article>

          <div className="relative mt-10 aspect-[485/430] sm:aspect-[16/10] lg:aspect-[2/1] xl:contents">
            <div
              aria-hidden="true"
              className="absolute bottom-0 left-1/2 h-[44%] w-screen -translate-x-1/2 xl:h-[41%]"
            >
              <ProtectedImage
                src={IMG.floor}
                alt=""
                fill
                sizes="100vw"
                quality={70}
                className="object-cover object-top"
              />
              <div className="absolute inset-x-0 bottom-0 h-2/2 bg-linear-to-t from-surface to-transparent" />
            </div>

            <figure className="absolute inset-x-0 top-0 h-[56%] overflow-hidden xl:inset-x-auto xl:left-[58%] xl:h-[45.5%] xl:w-[42%]">
              <ProtectedImage
                src={IMG.showroom}
                alt="Deretan mobil klasik di showroom"
                fill
                sizes="(min-width: 1280px) 42vw, 100vw"
                quality={75}
                className="object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-secondary/50 xl:hidden"
              />
            </figure>

            <figure className="absolute left-[4%] top-[36%] z-20 h-[54%] w-[92%] xl:left-[37%] xl:top-[32%] xl:h-[50%] xl:w-[80%]">
              <ProtectedImage
                src={IMG.unit}
                alt="Corvette Sting Ray merah klasik"
                fill
                sizes="(min-width: 1280px) 80vw, 92vw"
                quality={85}
                className="object-contain"
              />
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
}
