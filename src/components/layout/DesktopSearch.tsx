"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";

interface DesktopSearchProps {
  isOpen: boolean;
  onClose: () => void;
  initialQuery?: string;
  onClear?: () => void;
}

export default function DesktopSearch({
  isOpen,
  onClose,
  initialQuery = "",
  onClear,
}: DesktopSearchProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState(initialQuery);
  const [prevInitialQuery, setPrevInitialQuery] = useState(initialQuery);

  if (prevInitialQuery !== initialQuery) {
    setPrevInitialQuery(initialQuery);
    setQuery(initialQuery);
  }

  useEffect(() => {
    if (!isOpen) return;

    document.body.style.overflow = "hidden";
    const timer = setTimeout(() => inputRef.current?.focus(), 100);

    return () => {
      clearTimeout(timer);
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  const handleClear = () => {
    setQuery("");
    onClear?.();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const searchQuery = query.trim();
    if (!searchQuery) return;

    onClose();
    router.push(`/cars?search=${encodeURIComponent(searchQuery)}`);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Search vehicles"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-primary/95 px-6 text-secondary backdrop-blur-md sm:px-12"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="absolute right-6 top-6 inline-block cursor-pointer p-2 text-neutral-900 transition-colors duration-300 hover:text-[#f8c933] sm:right-8 sm:top-8"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.25}
              strokeLinecap="round"
              aria-hidden="true"
              className="h-14 w-14"
            >
              <path d="M5 5l14 14M19 5L5 19" />
            </svg>
          </button>

          <div className="w-full max-w-3xl">
            <form
              onSubmit={handleSubmit}
              style={{ borderBottomColor: "#f8c933" }}
              className="relative flex items-center gap-3 border-b-2 pb-4"
            >
              <label htmlFor="desktop-search-input" className="sr-only">
                Search vehicles
              </label>
              <input
                id="desktop-search-input"
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="KETIK UNTUK MENCARI..."
                className="w-full bg-transparent text-2xl font-bold uppercase tracking-widest text-secondary placeholder-muted/40 focus:outline-none sm:text-4xl"
              />

              {query && (
                <button
                  type="button"
                  onClick={handleClear}
                  aria-label="Clear search query"
                  className="flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-full bg-secondary text-neutral-900 transition-colors duration-300 hover:text-[#f8c933]"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.25}
                    strokeLinecap="round"
                    aria-hidden="true"
                    className="h-3.5 w-3.5"
                  >
                    <path d="M5 5l14 14M19 5L5 19" />
                  </svg>
                </button>
              )}
            </form>

            <p className="mt-4 text-[11px] uppercase tracking-[0.2em] text-muted">
              Tekan Enter untuk mencari
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
