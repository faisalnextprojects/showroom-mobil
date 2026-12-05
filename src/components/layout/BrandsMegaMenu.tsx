"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { BRANDS, getBrandSlug, type Brand } from "@/lib/constants/brands";

const BRAND_LOGO_FILES: Record<Brand, string> = {
  Toyota: "toyota",
  Daihatsu: "daihatsu",
  Honda: "honda",
  Mitsubishi: "mitsubishi",
  Suzuki: "suzuki",
  Wuling: "wuling",
  Hyundai: "hyundai",
  Isuzu: "isuzu",
  Nissan: "nissan",
  Mazda: "mazda",
  Kia: "kia",
  BYD: "byd",
  Chery: "chery",
  BAIC: "baic",
  Lexus: "lexus",
  BMW: "bmw",
  "Mercedes-Benz": "mercedes",
};

export const BRAND_CARDS = BRANDS.map((name) => ({
  name,
  slug: getBrandSlug(name),
  image: `/images/brands/${BRAND_LOGO_FILES[name]}.png`,
}));

const SCROLL_IDLE_DELAY_MS = 1000;

export default function BrandsMegaMenu() {
  const [isScrolling, setIsScrolling] = useState(false);
  const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleScroll = () => {
    setIsScrolling(true);

    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }

    scrollTimeoutRef.current = setTimeout(() => {
      setIsScrolling(false);
    }, SCROLL_IDLE_DELAY_MS);
  };

  useEffect(() => {
    return () => {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, []);

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="absolute left-0 top-full mt-7 w-[1100px] bg-white text-neutral-900 shadow-md rounded-md border border-neutral-200 z-50 p-8 overflow-visible"
    >
      <div className="absolute -top-3 left-10 w-6 h-6 bg-white border-t border-l border-neutral-200 rotate-45 z-10" />

      <header className="pb-4 mb-6 border-b border-neutral-200 relative z-20">
        <h2 className="text-[17px] font-black uppercase tracking-widest text-neutral-500">
          Select a brand
        </h2>
      </header>

      <nav
        aria-label="Brands Navigation"
        onScroll={handleScroll}
        className={`max-h-[600px] overflow-y-auto pt-3 px-2 custom-scrollbar relative z-20 ${
          isScrolling ? "is-scrolling" : ""
        }`}
      >
        <ul className="grid grid-cols-3 gap-6 pb-2 group/list">
          {BRAND_CARDS.map((brand) => (
            <li key={brand.slug}>
              <Link
                href={`/cars?brand=${brand.slug}`}
                className="group block relative z-10 hover:z-30"
              >
                <div className="relative h-56 w-full rounded-md bg-white border border-neutral-200 shadow-sm p-6 overflow-hidden transition-all duration-300 group-hover:scale-105 group-hover:shadow-md group-hover/list:brightness-50 group-hover:!brightness-100">
                  <Image
                    src={brand.image}
                    alt={`${brand.name} logo`}
                    fill
                    loading="lazy"
                    quality={65}
                    sizes="(max-width: 768px) 90vw, (max-width: 1200px) 30vw, 330px"
                    className="object-contain p-4 transition-transform duration-300 group-hover:scale-105"
                    placeholder="empty"
                    decoding="async"
                  />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
        }

        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }

        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: transparent;
          border-radius: 8px;
          transition: background-color 0.3s ease;
        }

        .custom-scrollbar.is-scrolling::-webkit-scrollbar-track {
          background: #f1f1f1;
        }

        .custom-scrollbar.is-scrolling::-webkit-scrollbar-thumb {
          background: #a3a3a3;
        }

        .custom-scrollbar.is-scrolling::-webkit-scrollbar-thumb:hover {
          background: #737373;
        }
      `}</style>
    </motion.section>
  );
}
