"use client";

import { useEffect, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faMagnifyingGlass,
  faSpinner,
} from "@fortawesome/free-solid-svg-icons";
import { searchCars } from "@/lib/actions/car";
import type { Database } from "@/types/database";

type CarRow = Database["public"]["Tables"]["cars"]["Row"];

interface MobileSearchPanelProps {
  onClose: () => void;
}

interface SuggestionItemProps {
  car: CarRow;
  onSelect: () => void;
}

const SEARCH_DEBOUNCE_MS = 300;
const MAX_SUGGESTIONS = 6;
const PLACEHOLDER_IMAGE = "/images/placeholder.jpg";

function SuggestionItem({ car, onSelect }: SuggestionItemProps) {
  const imageSrc = car.images?.[0] || car.image_url || PLACEHOLDER_IMAGE;
  const title = car.title || `${car.brand} ${car.model}`.trim();
  const price = car.price
    ? `IDR ${car.price.toLocaleString("id-ID")}`
    : "Contact Us";

  return (
    <li>
      <Link
        href={`/cars/${car.slug || car.id}`}
        onClick={onSelect}
        className="flex items-center gap-3 bg-white px-3 py-2 transition-colors active:bg-[#f3f3f3]"
      >
        <figure className="relative m-0 h-10 w-14 shrink-0 overflow-hidden border border-[#d9d9d9] bg-[#f3f3f3]">
          <Image
            src={imageSrc}
            alt={title}
            fill
            sizes="56px"
            className="object-cover"
          />
        </figure>

        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 className="truncate text-xs font-bold uppercase text-[#004a87]">
            {title}
          </h3>
          <p className="text-xs font-semibold text-neutral-700">{price}</p>
        </div>

        {car.status === "booked" && (
          <span className="shrink-0 border border-[#d9d9d9] bg-[#f3f3f3] px-1.5 py-0.5 text-[9px] font-bold uppercase text-neutral-500">
            Booked
          </span>
        )}
      </Link>
    </li>
  );
}

export default function MobileSearchPanel({ onClose }: MobileSearchPanelProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CarRow[]>([]);
  const [isPending, startTransition] = useTransition();

  const trimmedQuery = query.trim();

  useEffect(() => {
    if (!trimmedQuery) return;

    const timer = setTimeout(() => {
      startTransition(async () => {
        const data = await searchCars(trimmedQuery, MAX_SUGGESTIONS);
        setResults(data);
      });
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [trimmedQuery]);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setQuery(value);
    if (!value.trim()) setResults([]);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!trimmedQuery) return;

    router.push(`/cars?search=${encodeURIComponent(trimmedQuery)}`);
    onClose();
  };

  return (
    <motion.section
      aria-label="Pencarian mobil"
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="absolute inset-x-0 top-full max-h-[calc(100dvh-5rem)] touch-manipulation overflow-y-auto bg-white px-4 py-3 shadow-lg"
    >
      <form
        role="search"
        onSubmit={handleSubmit}
        className="flex h-12 items-center gap-3 border border-[#d9d9d9] bg-[#f3f3f3] px-3.5 transition-colors focus-within:border-[#004a87]"
      >
        <FontAwesomeIcon
          icon={isPending ? faSpinner : faMagnifyingGlass}
          className={`pointer-events-none h-4 w-4 shrink-0 text-[#004a87] ${
            isPending ? "animate-spin" : ""
          }`}
        />

        {/* text-base (16px) mencegah auto-zoom Safari iOS saat input difokuskan */}
        <input
          type="search"
          value={query}
          onChange={handleChange}
          placeholder="Cari Merk Mobil"
          aria-label="Cari mobil"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          autoFocus
          className="w-full appearance-none bg-transparent text-base font-medium text-neutral-900 antialiased placeholder:font-normal placeholder:text-neutral-400 focus:outline-none [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
        />
      </form>

      {trimmedQuery && results.length > 0 && (
        <ul className="mt-3 divide-y divide-[#d9d9d9] border border-[#d9d9d9]">
          {results.map((car) => (
            <SuggestionItem key={car.id} car={car} onSelect={onClose} />
          ))}
        </ul>
      )}

      {trimmedQuery && results.length === 0 && !isPending && (
        <p className="mt-3 text-center text-xs text-neutral-500">
          No results found for &quot;
          <span className="font-medium text-[#004a87]">{trimmedQuery}</span>
          &quot;.
        </p>
      )}
    </motion.section>
  );
}
