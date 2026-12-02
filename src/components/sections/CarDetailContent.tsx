"use client";

import { useState, useEffect, useRef } from "react";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  animate,
  PanInfo,
} from "framer-motion";
import Image from "next/image";
import ImageGallery from "@/components/common/ImageGallery";
import CarImageGrid from "@/components/common/CarImageGrid";
import type { Car } from "@/types/cars";

interface CarDetailContentProps {
  car: Car;
  children?: React.ReactNode;
}

const CAROUSEL_ITEM_WIDTH = 300;
const CAROUSEL_GAP = 16;
const ITEM_STEP = CAROUSEL_ITEM_WIDTH + CAROUSEL_GAP;
const AUTO_SCROLL_MS = 5500;
const DRAG_THRESHOLD_PX = 5;

const TAB_ITEMS = [
  { id: "overview", label: "RINGKASAN" },
  { id: "spesifikasi", label: "SPESIFIKASI" },
  { id: "eksterior", label: "EKSTERIOR" },
  { id: "interior", label: "INTERIOR" },
] as const;

function OverviewGalleryCarousel({
  images,
  altText,
}: {
  images: string[];
  altText: string;
}) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const dragStartPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const isDragging = useRef(false);

  const originalLength = images.length;
  const extendedImages =
    originalLength > 1 ? [...images, ...images, ...images] : images;

  const x = useMotionValue(0);
  const totalOriginalWidth = originalLength * ITEM_STEP;

  useEffect(() => {
    if (originalLength <= 1 || isPaused || selectedIndex !== null) return;

    const interval = setInterval(() => {
      const currentX = x.get();
      const targetX = currentX - ITEM_STEP;

      setCurrentIndex((prev) => (prev + 1) % originalLength);

      animate(x, targetX, {
        duration: 1.2,
        ease: [0.25, 1, 0.5, 1],
        onComplete: () => {
          if (Math.abs(targetX) >= totalOriginalWidth * 2) {
            x.set(targetX + totalOriginalWidth);
          }
        },
      });
    }, AUTO_SCROLL_MS);

    return () => clearInterval(interval);
  }, [originalLength, isPaused, selectedIndex, totalOriginalWidth, x]);

  useEffect(() => {
    document.body.style.overflow = selectedIndex !== null ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [selectedIndex]);

  useEffect(() => {
    if (selectedIndex === null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        setSelectedIndex((prev) =>
          prev !== null ? (prev + 1) % originalLength : 0,
        );
      } else if (e.key === "ArrowLeft") {
        setSelectedIndex((prev) =>
          prev !== null ? (prev - 1 + originalLength) % originalLength : 0,
        );
      } else if (e.key === "Escape") {
        setSelectedIndex(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedIndex, originalLength]);

  const handleDotClick = (index: number) => {
    setCurrentIndex(index);
    const currentX = x.get();
    const currentSet = Math.floor(Math.abs(currentX) / totalOriginalWidth) || 0;
    const targetX = -(currentSet * totalOriginalWidth + index * ITEM_STEP);

    animate(x, targetX, {
      duration: 1.2,
      ease: [0.25, 1, 0.5, 1],
    });
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    dragStartPos.current = { x: e.clientX, y: e.clientY };
    isDragging.current = false;
    setIsPaused(true);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const deltaX = Math.abs(e.clientX - dragStartPos.current.x);
    const deltaY = Math.abs(e.clientY - dragStartPos.current.y);

    if (deltaX > DRAG_THRESHOLD_PX || deltaY > DRAG_THRESHOLD_PX) {
      isDragging.current = true;
    }
  };

  const handleDrag = () => {
    if (originalLength <= 1) return;
    const currentX = x.get();

    if (currentX > 0) {
      x.set(currentX - totalOriginalWidth);
    } else if (currentX < -totalOriginalWidth * 2) {
      x.set(currentX + totalOriginalWidth);
    }
  };

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    setIsPaused(false);
    if (originalLength <= 1) return;

    const currentX = x.get();
    const velocityX = info.velocity.x;
    const targetIndex = Math.round((-currentX - velocityX * 0.2) / ITEM_STEP);
    const rawIndex =
      ((targetIndex % originalLength) + originalLength) % originalLength;

    setCurrentIndex(rawIndex);

    animate(x, -targetIndex * ITEM_STEP, {
      duration: 0.8,
      ease: [0.16, 1, 0.3, 1],
      onComplete: () => {
        const finalX = -targetIndex * ITEM_STEP;
        if (Math.abs(finalX) >= totalOriginalWidth * 2) {
          x.set(finalX + totalOriginalWidth);
        } else if (finalX > 0) {
          x.set(finalX - totalOriginalWidth);
        }
      },
    });
  };

  const handleImageClick = (realIndex: number) => {
    if (!isDragging.current) {
      setSelectedIndex(realIndex);
    }
  };

  if (!images || images.length === 0) {
    return (
      <p className="rounded-xs border border-neutral-800 bg-neutral-900 p-8 text-center text-xs font-medium text-neutral-500">
        Belum ada foto galeri tersedia
      </p>
    );
  }

  const selectedImage = selectedIndex !== null ? images[selectedIndex] : null;

  return (
    <section aria-label={`Karusel galeri ${altText}`} className="space-y-4">
      <div
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        className="relative cursor-grab select-none overflow-hidden py-1 active:cursor-grabbing"
      >
        <motion.div
          style={{ x }}
          drag="x"
          dragElastic={0}
          dragMomentum={false}
          onDrag={handleDrag}
          onDragEnd={handleDragEnd}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          className="flex touch-pan-y gap-4"
        >
          {extendedImages.map((img, idx) => {
            const realIndex = idx % originalLength;
            return (
              <article
                key={idx}
                onClick={() => handleImageClick(realIndex)}
                className="relative aspect-[4/3] w-[85vw] shrink-0 cursor-pointer overflow-hidden border border-neutral-800 bg-neutral-900 transition-transform duration-300 active:scale-[0.98] sm:w-[45vw] md:w-[35vw] lg:w-[300px]"
              >
                <figure className="relative m-0 h-full w-full">
                  <Image
                    src={img}
                    alt={`${altText} - foto ke-${realIndex + 1}`}
                    fill
                    quality={75}
                    sizes="(max-width: 640px) 85vw, (max-width: 1024px) 45vw, 300px"
                    className="pointer-events-none object-cover"
                  />
                </figure>
              </article>
            );
          })}
        </motion.div>
      </div>

      {originalLength > 1 && (
        <nav
          aria-label="Navigasi slide foto"
          className="flex items-center justify-center gap-2 pt-1"
        >
          {images.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleDotClick(idx)}
              aria-label={`Buka slide foto ${idx + 1}`}
              className={`h-2 w-2 cursor-pointer rounded-full transition-all duration-300 focus:outline-none ${
                currentIndex % originalLength === idx
                  ? "scale-125 bg-white"
                  : "bg-neutral-700 hover:bg-neutral-500"
              }`}
            />
          ))}
        </nav>
      )}

      <AnimatePresence>
        {selectedImage && selectedIndex !== null && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`Tampilan foto ${altText}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={() => setSelectedIndex(null)}
            className="fixed inset-0 z-50 flex cursor-zoom-out items-center justify-center bg-black/95 p-4 backdrop-blur-md"
          >
            <button
              type="button"
              onClick={() => setSelectedIndex(null)}
              aria-label="Tutup gambar"
              className="absolute right-5 top-5 z-50 cursor-pointer p-2 text-3xl font-light leading-none text-neutral-400 transition-colors hover:text-white focus:outline-none"
            >
              ✕
            </button>

            <div
              onClick={(e) => e.stopPropagation()}
              className="relative flex h-full max-h-[85vh] w-full max-w-6xl items-center justify-center"
            >
              {originalLength > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedIndex((prev) =>
                      prev !== null
                        ? (prev - 1 + originalLength) % originalLength
                        : 0,
                    );
                  }}
                  aria-label="Foto sebelumnya"
                  className="absolute left-1 z-50 cursor-pointer p-1 text-neutral-400 transition-colors hover:text-white focus:outline-none md:-left-10"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3.5"
                    className="h-12 w-8 md:h-16 md:w-10"
                  >
                    <path
                      strokeLinecap="square"
                      strokeLinejoin="miter"
                      d="M15 19l-7-7 7-7"
                    />
                  </svg>
                </button>
              )}

              <figure className="relative m-0 flex h-full w-full items-center justify-center">
                <Image
                  src={selectedImage}
                  alt={`${altText} - foto ke-${selectedIndex + 1}`}
                  fill
                  quality={85}
                  priority
                  className="select-none object-contain"
                />
              </figure>

              {originalLength > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedIndex((prev) =>
                      prev !== null ? (prev + 1) % originalLength : 0,
                    );
                  }}
                  aria-label="Foto selanjutnya"
                  className="absolute right-1 z-50 cursor-pointer p-1 text-neutral-400 transition-colors hover:text-white focus:outline-none md:-right-10"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3.5"
                    className="h-12 w-8 md:h-16 md:w-10"
                  >
                    <path
                      strokeLinecap="square"
                      strokeLinejoin="miter"
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export default function CarDetailContent({
  car,
  children,
}: CarDetailContentProps) {
  const [activeTab, setActiveTab] = useState("overview");

  const carTitle =
    car.title || `${car.brand} ${car.model} ${car.variant || ""}`.trim();

  const overviewImages: string[] =
    car.images && car.images.length > 0
      ? car.images
      : car.image_url
        ? [car.image_url]
        : ["/placeholder-car.png"];

  const exteriorImages = car.exterior_images || [];
  const interiorImages = car.interior_images || [];

  const combinedGallery = [...exteriorImages, ...interiorImages];
  const combinedImages =
    combinedGallery.length > 0 ? combinedGallery : overviewImages;

  return (
    <div className="space-y-12">
      <section
        aria-label="Galeri Utama Kendaraan"
        className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12"
      >
        <div className="lg:col-span-7">
          <ImageGallery images={overviewImages} altText={carTitle} />
        </div>

        <aside className="lg:col-span-5">{children}</aside>
      </section>

      <section aria-label="Informasi Detail Kendaraan" className="space-y-8">
        <nav
          aria-label="Tab Detail Kendaraan"
          className="z-20 border-b border-neutral-800 bg-neutral-950 py-3 sm:top-20"
        >
          <ul className="scrollbar-none flex touch-pan-x items-center gap-8 overflow-x-auto whitespace-nowrap px-1">
            {TAB_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <li key={item.id} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`relative inline-block cursor-pointer py-2 text-xs font-semibold uppercase tracking-[0.15em] transition-colors duration-200 sm:text-sm md:text-base ${
                      isActive
                        ? "text-white"
                        : "text-neutral-400 hover:text-neutral-200"
                    }`}
                  >
                    {item.label}
                    {isActive && (
                      <motion.div
                        layoutId="activeTabIndicator"
                        className="absolute bottom-0 left-0 right-0 h-[2px] bg-white"
                        transition={{
                          type: "spring",
                          stiffness: 400,
                          damping: 35,
                        }}
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="space-y-12 pt-2">
          {activeTab === "overview" && (
            <>
              <section
                aria-labelledby="heading-spesifikasi-ringkasan"
                className="space-y-3 rounded-xs border border-neutral-800 bg-neutral-900 p-6"
              >
                <h2
                  id="heading-spesifikasi-ringkasan"
                  className="text-base font-bold uppercase tracking-[0.15em] text-white md:text-[20px]"
                >
                  Spesifikasi
                </h2>
                <p className="whitespace-pre-line text-sm font-normal leading-relaxed tracking-wide text-neutral-300 md:text-base">
                  {car.description ||
                    "Belum ada deskripsi spesifikasi tambahan untuk unit ini."}
                </p>
              </section>

              <section aria-labelledby="heading-galeri" className="space-y-4">
                <h2
                  id="heading-galeri"
                  className="text-base font-bold uppercase tracking-[0.15em] text-white md:text-[20px]"
                >
                  Galeri
                </h2>
                <OverviewGalleryCarousel
                  images={combinedImages}
                  altText={carTitle}
                />
              </section>
            </>
          )}

          {activeTab === "spesifikasi" && (
            <section
              aria-label="Detail Spesifikasi"
              className="space-y-3 rounded-xs border border-neutral-800 bg-neutral-900 p-6"
            >
              <p className="whitespace-pre-line text-sm font-normal leading-relaxed tracking-wide text-neutral-300 md:text-base">
                {car.description ||
                  "Belum ada deskripsi spesifikasi tambahan untuk unit ini."}
              </p>
            </section>
          )}

          {activeTab === "eksterior" && (
            <section aria-label="Galeri Eksterior" className="space-y-4">
              <CarImageGrid
                images={exteriorImages}
                altText={`${carTitle} Eksterior`}
              />
            </section>
          )}

          {activeTab === "interior" && (
            <section aria-label="Galeri Interior" className="space-y-4">
              <CarImageGrid
                images={interiorImages}
                altText={`${carTitle} Interior`}
              />
            </section>
          )}
        </div>
      </section>
    </div>
  );
}
