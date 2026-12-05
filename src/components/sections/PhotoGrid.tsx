"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence } from "framer-motion";
import { PhotoDetailViewer } from "@/components/sections/CarDetailContent";

interface PhotoGridProps {
  images: string[];
  altText: string;
  label: string;
}

const PHOTO_GRID_SIZES =
  "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 200px";

export default function PhotoGrid({ images, altText, label }: PhotoGridProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const total = images.length;
  const isOpen = activeIndex !== null;
  const categoryLabel = label.toLowerCase();

  const close = useCallback(() => setActiveIndex(null), []);
  const showNext = useCallback(
    () =>
      setActiveIndex((index) => (index === null ? index : (index + 1) % total)),
    [total],
  );
  const showPrev = useCallback(
    () =>
      setActiveIndex((index) =>
        index === null ? index : (index - 1 + total) % total,
      ),
    [total],
  );

  useEffect(() => {
    if (!isOpen) return;

    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
      else if (event.key === "ArrowRight") showNext();
      else if (event.key === "ArrowLeft") showPrev();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, close, showNext, showPrev]);

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {images.map((src, index) => (
          <li
            key={src}
            className="relative aspect-[4/3] overflow-hidden bg-primary"
          >
            <button
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Perbesar foto ${categoryLabel} ke-${index + 1}`}
              className="absolute inset-0 cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
            >
              <Image
                src={src}
                alt={`${altText} - foto ${categoryLabel} ke-${index + 1}`}
                fill
                sizes={PHOTO_GRID_SIZES}
                className="object-cover transition-opacity duration-200 hover:opacity-90"
              />
            </button>
          </li>
        ))}
      </ul>

      <AnimatePresence>
        {activeIndex !== null && (
          <PhotoDetailViewer
            key="detail"
            images={images}
            altText={`${altText} ${categoryLabel}`}
            activeIndex={activeIndex}
            onPrev={showPrev}
            onNext={showNext}
            onClose={close}
          />
        )}
      </AnimatePresence>
    </>
  );
}
