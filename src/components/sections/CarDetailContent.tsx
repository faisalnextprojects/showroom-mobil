"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import type { Car, ConditionType } from "@/types/cars";
import CarBadge from "@/components/sections/CarBadge";

interface CarDetailContentProps {
  car: Car;
  children?: React.ReactNode;
}

interface CarGalleryProps {
  images: string[];
  /** Gambar (exterior/interior) yang tetap boleh di-zoom lewat klik + cursor magnifier saat hover */
  hoverZoomImages: string[];
  altText: string;
  condition?: ConditionType;
}

interface IconProps {
  className?: string;
}

interface PhotoGridViewerProps {
  images: string[];
  hoverZoomImages: string[];
  altText: string;
  onSelect: (index: number) => void;
  onClose: () => void;
}

interface PhotoDetailViewerProps {
  images: string[];
  altText: string;
  activeIndex: number;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
}

type ViewerMode = "none" | "grid" | "detail";
type DetailReturnTo = Exclude<ViewerMode, "detail">;

const PLACEHOLDER_IMAGE = "/placeholder-car.png";
const MAX_THUMBNAILS = 16;
const MOBILE_THUMBNAILS = 8;
const SWIPE_THRESHOLD_PX = 50;
/** Jumlah gambar di kiri/kanan gambar aktif yang di-preload di galeri utama */
const PRELOAD_RANGE = 2;

const MAIN_IMAGE_SIZES =
  "(max-width: 1024px) 100vw, (max-width: 1280px) 62vw, 800px";
const THUMBNAIL_SIZES =
  "(max-width: 640px) 25vw, (max-width: 1024px) 12vw, 100px";
const GRID_IMAGE_SIZES =
  "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw";
const DETAIL_IMAGE_SIZES = "(max-width: 1024px) 100vw, 1024px";
const DETAIL_IMAGE_WIDTH = 1600;
const DETAIL_IMAGE_HEIGHT = 1067;
const DETAIL_IMAGE_QUALITY = 85;

const FADE_MOTION = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.15 },
};

const OVERLAY_BUTTON_CLASS =
  "flex h-10 w-10 items-center justify-center bg-slate-900/50 text-white transition duration-200 hover:z-10 hover:scale-105  focus:outline-none focus-visible:ring-2 focus-visible:ring-accent";

const ROUND_BUTTON_CLASS =
  "flex h-9 w-9 items-center justify-center rounded-full bg-neutral-700/50 text-white shadow-lg transition-colors hover:bg-neutral-700/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent";

const GALLERY_PREV_CLASS = `${ROUND_BUTTON_CLASS} absolute left-3 top-1/2 z-10 -translate-y-1/2 sm:-left-4`;
const GALLERY_NEXT_CLASS = `${ROUND_BUTTON_CLASS} absolute right-3 top-1/2 z-10 -translate-y-1/2 sm:-right-4`;

/** Badge kondisi versi besar khusus halaman detail */
const DETAIL_BADGE_CLASS =
  "[&>span]:py-1.5 [&>span]:pl-4 [&>span]:pr-8 [&>span]:text-sm [&>span]:[clip-path:polygon(0_0,100%_0,calc(100%_-_0.75rem)_100%,0_100%)] sm:[&>span]:py-2 sm:[&>span]:pl-5 sm:[&>span]:pr-10 sm:[&>span]:text-base";

const GRID_ICON_POSITIONS = [2, 9.5, 17];

function CloseIcon({ className }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={6}
      strokeLinecap="round"
      className={className}
    >
      <path d="M5.5 5.5l13 13M18.5 5.5l-13 13" />
    </svg>
  );
}

function ChevronLeftIcon({ className }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M15 4.5l-7.5 7.5 7.5 7.5" />
    </svg>
  );
}

function ChevronRightIcon({ className }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M9 4.5l7.5 7.5-7.5 7.5" />
    </svg>
  );
}

function GridIcon({ className }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
    >
      {GRID_ICON_POSITIONS.flatMap((y) =>
        GRID_ICON_POSITIONS.map((x) => (
          <rect key={`${x}-${y}`} x={x} y={y} width={5} height={5} rx={0.6} />
        )),
      )}
    </svg>
  );
}

function ZoomIcon({ className }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      className={className}
    >
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5L21 21M8 10.5h5M10.5 8v5" />
    </svg>
  );
}

function getGalleryData(car: Car): {
  images: string[];
  hoverZoomImages: string[];
} {
  const coverImages = car.images?.length
    ? car.images
    : car.image_url
      ? [car.image_url]
      : [];

  const exteriorInteriorImages = [
    ...(car.exterior_images ?? []),
    ...(car.interior_images ?? []),
  ].filter(Boolean);

  const merged = [...coverImages, ...exteriorInteriorImages].filter(Boolean);
  const unique = Array.from(new Set(merged));

  return {
    images: unique.length > 0 ? unique : [PLACEHOLDER_IMAGE],
    hoverZoomImages: exteriorInteriorImages,
  };
}

/** Index di sekitar `index` (wrap-around) yang perlu di-preload */
function getNearbyIndexes(index: number, total: number): number[] {
  const result = new Set<number>();
  for (let offset = -PRELOAD_RANGE; offset <= PRELOAD_RANGE; offset++) {
    result.add((((index + offset) % total) + total) % total);
  }
  return Array.from(result);
}

function useSwipe(onNext: () => void, onPrev: () => void) {
  const startX = useRef<number | null>(null);

  return {
    onTouchStart: (event: React.TouchEvent) => {
      startX.current = event.touches[0].clientX;
    },
    onTouchEnd: (event: React.TouchEvent) => {
      if (startX.current === null) return;

      const deltaX = event.changedTouches[0].clientX - startX.current;
      startX.current = null;

      if (Math.abs(deltaX) < SWIPE_THRESHOLD_PX) return;
      if (deltaX < 0) onNext();
      else onPrev();
    },
  };
}

function PhotoGridViewer({
  images,
  hoverZoomImages,
  altText,
  onSelect,
  onClose,
}: PhotoGridViewerProps) {
  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`Semua foto ${altText}`}
      {...FADE_MOTION}
      className="fixed inset-0 z-[60] overflow-y-auto bg-primary"
    >
      <h2 className="sr-only">Semua foto {altText}</h2>

      <button
        type="button"
        onClick={onClose}
        aria-label="Tutup galeri"
        autoFocus
        className={`${ROUND_BUTTON_CLASS} fixed right-6 top-4 z-10`}
      >
        <CloseIcon className="h-5 w-5" />
      </button>

      <ul className="grid grid-cols-1 gap-0.5 sm:grid-cols-2 lg:grid-cols-3">
        {images.map((src, index) => {
          const allowHoverZoom = hoverZoomImages.includes(src);

          return (
            <li key={src}>
              <button
                type="button"
                onClick={() => onSelect(index)}
                aria-label={`Buka foto ke-${index + 1} dari ${images.length}`}
                className={`relative block aspect-[3/2] w-full overflow-hidden bg-surface focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-accent ${
                  allowHoverZoom ? "cursor-zoom-in" : "cursor-pointer"
                }`}
              >
                <Image
                  src={src}
                  alt=""
                  fill
                  sizes={GRID_IMAGE_SIZES}
                  className="object-cover transition-opacity duration-200 hover:opacity-90"
                />
              </button>
            </li>
          );
        })}
      </ul>
    </motion.div>
  );
}

export function PhotoDetailViewer({
  images,
  altText,
  activeIndex,
  onPrev,
  onNext,
  onClose,
}: PhotoDetailViewerProps) {
  const swipe = useSwipe(onNext, onPrev);
  const total = images.length;
  const hasMultiple = total > 1;

  // Preload foto sebelumnya & selanjutnya dengan props yang SAMA persis
  // dengan gambar utama, supaya URL /_next/image identik dan cache terpakai.
  const preloadIndexes = hasMultiple
    ? Array.from(
        new Set([(activeIndex - 1 + total) % total, (activeIndex + 1) % total]),
      )
    : [];

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`Tampilan foto ${altText}`}
      {...FADE_MOTION}
      {...swipe}
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-0 md:p-8"
    >
      <figure
        onClick={(event) => event.stopPropagation()}
        className="relative m-0 w-full md:w-auto md:max-w-5xl"
      >
        <Image
          src={images[activeIndex]}
          alt={`${altText} - foto ke-${activeIndex + 1}`}
          width={DETAIL_IMAGE_WIDTH}
          height={DETAIL_IMAGE_HEIGHT}
          quality={DETAIL_IMAGE_QUALITY}
          sizes={DETAIL_IMAGE_SIZES}
          className="block h-auto max-h-[100dvh] w-full select-none object-contain md:max-h-[85vh] md:w-auto md:max-w-full"
        />

        {preloadIndexes.length > 0 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute h-0 w-0 overflow-hidden opacity-0"
          >
            {preloadIndexes.map((index) => (
              <Image
                key={images[index]}
                src={images[index]}
                alt=""
                width={DETAIL_IMAGE_WIDTH}
                height={DETAIL_IMAGE_HEIGHT}
                quality={DETAIL_IMAGE_QUALITY}
                sizes={DETAIL_IMAGE_SIZES}
                loading="eager"
              />
            ))}
          </div>
        )}

        <figcaption className="pointer-events-none absolute left-3 top-3 rounded-full bg-slate-900/30 px-2 py-1 text-xs font-bold uppercase tracking-wide text-white">
          {activeIndex + 1} / {total}
        </figcaption>

        {/* Mobile: X di dalam gambar. Desktop (md+): X di pojok luar gambar */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup foto"
          autoFocus
          className={`${ROUND_BUTTON_CLASS} absolute right-3 top-3 z-10 md:-right-4 md:-top-4`}
        >
          <CloseIcon className="h-4 w-4" />
        </button>

        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={onPrev}
              aria-label="Foto sebelumnya"
              className={`${ROUND_BUTTON_CLASS} absolute left-2 top-1/2 z-10 -translate-y-1/2 md:-left-5`}
            >
              <ChevronLeftIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onNext}
              aria-label="Foto selanjutnya"
              className={`${ROUND_BUTTON_CLASS} absolute right-2 top-1/2 z-10 -translate-y-1/2 md:-right-5`}
            >
              <ChevronRightIcon className="h-4 w-4" />
            </button>
          </>
        )}
      </figure>
    </motion.div>
  );
}

function CarGallery({
  images,
  hoverZoomImages,
  altText,
  condition,
}: CarGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [viewer, setViewer] = useState<ViewerMode>("none");
  const [detailReturnTo, setDetailReturnTo] = useState<DetailReturnTo>("none");

  const total = images.length;
  const hasMultiple = total > 1;

  // Index gambar yang sudah di-mount di galeri utama. Sekali ter-mount,
  // gambar tetap ada (hanya disembunyikan) sehingga pindah gambar instan.
  const [mountedIndexes, setMountedIndexes] = useState<number[]>(() =>
    getNearbyIndexes(0, total),
  );

  // Tambahkan gambar di sekitar posisi aktif ke daftar yang sudah di-mount.
  // Dilakukan saat render (bukan di useEffect) dan hanya jika ada index baru,
  // jadi tidak ada loop dan tidak ada cascading render.
  const nearbyIndexes = getNearbyIndexes(activeIndex, total);
  if (nearbyIndexes.some((index) => !mountedIndexes.includes(index))) {
    setMountedIndexes(
      Array.from(new Set([...mountedIndexes, ...nearbyIndexes])),
    );
  }

  const showNext = useCallback(
    () => setActiveIndex((index) => (index + 1) % total),
    [total],
  );
  const showPrev = useCallback(
    () => setActiveIndex((index) => (index - 1 + total) % total),
    [total],
  );

  const swipe = useSwipe(showNext, showPrev);

  const openGrid = () => setViewer("grid");
  const closeAll = () => setViewer("none");
  const closeDetail = () => setViewer(detailReturnTo);

  const openDetail = (index: number, returnTo: DetailReturnTo) => {
    setActiveIndex(index);
    setDetailReturnTo(returnTo);
    setViewer("detail");
  };

  useEffect(() => {
    if (viewer === "none") return;

    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setViewer(viewer === "detail" ? detailReturnTo : "none");
        return;
      }

      if (viewer !== "detail") return;
      if (event.key === "ArrowRight") showNext();
      else if (event.key === "ArrowLeft") showPrev();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [viewer, detailReturnTo, showNext, showPrev]);

  const isGridMounted =
    viewer === "grid" || (viewer === "detail" && detailReturnTo === "grid");

  const activeImage = images[activeIndex];
  // Gambar exterior/interior tetap bisa di-zoom lewat klik + cursor magnifier.
  // Gambar lain hanya bisa di-zoom lewat tombol magnifier.
  const canClickToZoom = hoverZoomImages.includes(activeImage);

  // Semua gambar yang sudah di-mount ditumpuk; hanya yang aktif terlihat.
  const mainImages = images.map((src, index) => {
    const isActive = index === activeIndex;
    if (!isActive && !mountedIndexes.includes(index)) return null;

    return (
      <Image
        key={src}
        src={src}
        alt={isActive ? `${altText} - foto ke-${index + 1}` : ""}
        aria-hidden={!isActive}
        fill
        priority={index === 0}
        loading={index === 0 ? undefined : "eager"}
        sizes={MAIN_IMAGE_SIZES}
        className={`object-cover ${isActive ? "opacity-100" : "opacity-0"}`}
      />
    );
  });

  return (
    <section aria-label={`Galeri foto ${altText}`}>
      <figure {...swipe} className="relative m-0 aspect-[4/3] sm:aspect-[16/9]">
        <div className="absolute inset-0 overflow-hidden bg-surface">
          {canClickToZoom ? (
            <button
              type="button"
              onClick={() => openDetail(activeIndex, "none")}
              aria-label="Perbesar foto"
              className="absolute inset-0 cursor-zoom-in"
            >
              {mainImages}
            </button>
          ) : (
            <div className="absolute inset-0 cursor-default">{mainImages}</div>
          )}
        </div>

        {/* Badge di dalam foto, pojok kiri atas, ukuran besar */}
        {condition && (
          <CarBadge condition={condition} className={DETAIL_BADGE_CLASS} />
        )}

        <div className="absolute right-0 top-0 flex">
          <button
            type="button"
            onClick={openGrid}
            aria-label="Lihat semua foto dalam grid"
            className={OVERLAY_BUTTON_CLASS}
          >
            <GridIcon className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => openDetail(activeIndex, "none")}
            aria-label="Perbesar foto"
            className={OVERLAY_BUTTON_CLASS}
          >
            <ZoomIcon className="h-5 w-5" />
          </button>
        </div>

        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={showPrev}
              aria-label="Foto sebelumnya"
              className={GALLERY_PREV_CLASS}
            >
              <ChevronLeftIcon className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={showNext}
              aria-label="Foto selanjutnya"
              className={GALLERY_NEXT_CLASS}
            >
              <ChevronRightIcon className="h-5 w-5" />
            </button>
          </>
        )}
      </figure>

      {hasMultiple && (
        <>
          <ul className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-8">
            {images.slice(0, MAX_THUMBNAILS).map((src, index) => {
              const isActive = index === activeIndex;

              return (
                <li
                  key={src}
                  className={
                    index >= MOBILE_THUMBNAILS ? "hidden sm:block" : undefined
                  }
                >
                  <button
                    type="button"
                    onClick={() => setActiveIndex(index)}
                    aria-label={`Tampilkan foto ke-${index + 1}`}
                    aria-current={isActive}
                    className="group relative block aspect-[4/3] w-full overflow-hidden bg-surface"
                  >
                    <Image
                      src={src}
                      alt=""
                      fill
                      sizes={THUMBNAIL_SIZES}
                      className="object-cover"
                    />
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 flex items-center justify-center text-xl font-bold text-accent transition-opacity duration-200 ${
                        isActive
                          ? "bg-black/60 opacity-100"
                          : "bg-black/40 opacity-0 group-hover:opacity-100"
                      }`}
                    >
                      {index + 1}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="mt-4 flex justify-center">
            <button
              type="button"
              onClick={openGrid}
              className="bg-accent px-4 py-2 text-xs font-bold uppercase tracking-wide text-secondary transition-colors hover:bg-accent-dark"
            >
              Lihat Semua Foto ({total})
            </button>
          </div>
        </>
      )}

      <AnimatePresence>
        {isGridMounted && (
          <PhotoGridViewer
            key="grid"
            images={images}
            hoverZoomImages={hoverZoomImages}
            altText={altText}
            onSelect={(index) => openDetail(index, "grid")}
            onClose={closeAll}
          />
        )}

        {viewer === "detail" && (
          <PhotoDetailViewer
            key="detail"
            images={images}
            altText={altText}
            activeIndex={activeIndex}
            onPrev={showPrev}
            onNext={showNext}
            onClose={closeDetail}
          />
        )}
      </AnimatePresence>
    </section>
  );
}

export default function CarDetailContent({
  car,
  children,
}: CarDetailContentProps) {
  const carTitle =
    car.title || `${car.brand} ${car.model} ${car.variant || ""}`.trim();

  const { images, hoverZoomImages } = getGalleryData(car);

  return (
    <section
      aria-label="Galeri dan Informasi Kendaraan"
      className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10"
    >
      <div className="lg:col-span-8">
        <CarGallery
          images={images}
          hoverZoomImages={hoverZoomImages}
          altText={carTitle}
          condition={car.condition}
        />
      </div>

      <aside className="lg:col-span-4">{children}</aside>
    </section>
  );
}
