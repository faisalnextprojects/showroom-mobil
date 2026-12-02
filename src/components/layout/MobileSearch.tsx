"use client";

import { useState, useEffect, useRef, useTransition, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faSearch,
  faSpinner,
  faClock,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { searchCars } from "@/lib/actions/car";
import type { Database } from "@/types/database";

type CarRow = Database["public"]["Tables"]["cars"]["Row"];

interface MobileSearchProps {
  isOpen: boolean;
  onClose: () => void;
}

const RECENT_SEARCHES_KEY = "car_recent_searches";
const MAX_RECENT_ITEMS = 5;

const getInitialRecentSearches = (): string[] => {
  if (typeof window === "undefined") return [];
  try {
    const saved = localStorage.getItem(RECENT_SEARCHES_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
};

const persistRecentSearches = (items: string[]) => {
  try {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(items));
  } catch (error) {
    console.error("Failed to save recent searches", error);
  }
};

export default function MobileSearch({ isOpen, onClose }: MobileSearchProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CarRow[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>(
    getInitialRecentSearches,
  );
  const [isPending, startTransition] = useTransition();

  // Kunci scroll & fokus input saat dibuka
  useEffect(() => {
    if (!isOpen) {
      document.body.style.overflow = "unset";
      return;
    }

    document.body.style.overflow = "hidden";
    const timer = setTimeout(() => inputRef.current?.focus(), 150);
    return () => clearTimeout(timer);
  }, [isOpen]);

  // Pencarian dengan debounce
  useEffect(() => {
    const trimmedQuery = query.trim();
    if (!trimmedQuery) return;

    const timer = setTimeout(() => {
      startTransition(async () => {
        const data = await searchCars(trimmedQuery, 6);
        setResults(data);
      });
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const saveRecentSearch = (searchTerm: string) => {
    const cleanTerm = searchTerm.trim();
    if (!cleanTerm) return;

    setRecentSearches((prev) => {
      const updated = [
        cleanTerm,
        ...prev.filter(
          (item) => item.toLowerCase() !== cleanTerm.toLowerCase(),
        ),
      ].slice(0, MAX_RECENT_ITEMS);

      persistRecentSearches(updated);
      return updated;
    });
  };

  const removeRecentSearch = (e: React.MouseEvent, itemToRemove: string) => {
    e.stopPropagation();
    setRecentSearches((prev) => {
      const updated = prev.filter((item) => item !== itemToRemove);
      persistRecentSearches(updated);
      return updated;
    });
  };

  const clearAllRecentSearches = () => {
    setRecentSearches([]);
    try {
      localStorage.removeItem(RECENT_SEARCHES_KEY);
    } catch (error) {
      console.error("Failed to clear recent searches", error);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setQuery(value);
    if (!value.trim()) setResults([]);
  };

  const handleClearInput = () => {
    setQuery("");
    setResults([]);
    inputRef.current?.focus();
  };

  const handleClose = useCallback(() => {
    setQuery("");
    setResults([]);
    onClose();
  }, [onClose]);

  const goToSearch = (searchTerm: string) => {
    saveRecentSearch(searchTerm);
    handleClose();
    router.push(`/cars?search=${encodeURIComponent(searchTerm)}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const searchQuery = query.trim();
    if (searchQuery) goToSearch(searchQuery);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.section
          aria-label="Pencarian Mobil Mobile"
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="fixed inset-0 z-[60] flex flex-col bg-primary text-secondary"
        >
          {/* Header pencarian */}
          <header className="flex items-center gap-3 border-b border-line px-4 py-4">
            <form
              onSubmit={handleSubmit}
              className="relative flex flex-1 items-center rounded-[12px] border border-line bg-surface px-3 py-2.5 transition-colors focus-within:border-secondary"
            >
              <FontAwesomeIcon
                icon={isPending ? faSpinner : faSearch}
                className={`pointer-events-none h-4 w-4 shrink-0 text-secondary ${
                  isPending ? "animate-spin" : ""
                }`}
              />

              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={handleInputChange}
                placeholder="Search"
                autoFocus
                style={{ fontSize: "16px" }}
                className="ml-3 w-full bg-transparent pr-1 text-base font-medium text-ink placeholder-muted focus:outline-none"
              />

              {query && (
                <button
                  type="button"
                  onClick={handleClearInput}
                  className="flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-full bg-muted text-primary transition-colors hover:bg-secondary"
                  aria-label="Clear input"
                >
                  <FontAwesomeIcon
                    icon={faXmark}
                    className="block h-2.5 w-2.5"
                    style={{ width: "10px", height: "10px" }}
                  />
                </button>
              )}
            </form>

            <button
              type="button"
              onClick={handleClose}
              className="shrink-0 cursor-pointer px-2 text-sm font-bold uppercase tracking-wide text-secondary active:text-secondary-dark"
            >
              Cancel
            </button>
          </header>

          {/* Konten utama */}
          <main className="flex-1 overflow-y-auto">
            {query.trim().length > 0 ? (
              <article>
                <header className="border-b border-line bg-surface px-6 py-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted">
                    Suggestions
                  </span>
                </header>

                {results.length > 0 ? (
                  <ul className="divide-y divide-line">
                    {results.map((car) => {
                      const imageSrc =
                        car.images?.[0] ||
                        car.image_url ||
                        "/images/placeholder.jpg";
                      const displayTitle =
                        car.title || `${car.brand} ${car.model}`.trim();
                      const formattedPrice = car.price
                        ? `IDR ${car.price.toLocaleString("id-ID")}`
                        : "Contact Us";

                      return (
                        <li key={car.id}>
                          <Link
                            href={`/cars/${car.slug || car.id}`}
                            onClick={() => {
                              saveRecentSearch(displayTitle);
                              handleClose();
                            }}
                            className="flex items-center gap-4 px-6 py-3.5 transition-colors active:bg-surface"
                          >
                            <figure className="relative m-0 h-12 w-16 shrink-0 overflow-hidden rounded border border-line bg-surface">
                              <Image
                                src={imageSrc}
                                alt={displayTitle}
                                fill
                                sizes="64px"
                                className="object-cover"
                              />
                            </figure>

                            <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
                              <div className="flex items-center justify-between gap-2">
                                <h3 className="truncate text-sm font-bold uppercase text-secondary">
                                  {displayTitle}
                                </h3>
                                {car.status === "booked" && (
                                  <span className="shrink-0 rounded border border-line bg-surface px-1.5 py-0.5 text-[10px] font-bold uppercase text-muted">
                                    Booked
                                  </span>
                                )}
                              </div>

                              <span className="w-fit bg-secondary px-2 py-0.5 text-sm font-semibold text-primary">
                                {formattedPrice}
                              </span>
                            </div>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  !isPending && (
                    <p className="p-10 text-center text-sm text-muted">
                      No results found for &quot;
                      <span className="font-medium text-secondary">
                        {query}
                      </span>
                      &quot;.
                    </p>
                  )
                )}
              </article>
            ) : (
              <article>
                {recentSearches.length > 0 ? (
                  <div className="py-2">
                    <header className="border-b border-line bg-surface px-6 py-2.5">
                      <span className="text-xs font-bold uppercase tracking-wider text-muted">
                        Recent Searches
                      </span>
                    </header>

                    <nav>
                      <ul className="divide-y divide-line">
                        {recentSearches.map((item) => (
                          <li key={item}>
                            <div
                              onClick={() => goToSearch(item)}
                              className="flex cursor-pointer items-center justify-between px-6 py-3.5 transition-colors active:bg-surface"
                            >
                              <div className="flex min-w-0 items-center gap-3.5 pr-2">
                                <FontAwesomeIcon
                                  icon={faClock}
                                  className="h-4 w-4 shrink-0 text-muted"
                                />
                                <span className="truncate text-sm font-medium text-secondary">
                                  {item}
                                </span>
                              </div>

                              <button
                                type="button"
                                onClick={(e) => removeRecentSearch(e, item)}
                                className="cursor-pointer p-1.5 text-muted active:text-secondary"
                                aria-label={`Remove ${item}`}
                              >
                                <FontAwesomeIcon
                                  icon={faXmark}
                                  className="block h-4 w-4"
                                />
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </nav>

                    <footer className="mt-6 flex justify-center px-6">
                      <button
                        type="button"
                        onClick={clearAllRecentSearches}
                        className="cursor-pointer px-4 py-2 text-xs font-bold uppercase tracking-wider text-muted transition-colors active:text-secondary"
                      >
                        Clear all recent
                      </button>
                    </footer>
                  </div>
                ) : (
                  <p className="p-12 text-center text-sm leading-relaxed text-muted">
                    Type a car name or brand to search
                  </p>
                )}
              </article>
            )}
          </main>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
