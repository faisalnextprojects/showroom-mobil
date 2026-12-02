"use client";

import { useState, useRef, useEffect, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CarCardSkeleton } from "@/components/sections/CarCard";

const INVENTORY_PATH = "/cars/inventor";

const BRAND_OPTIONS = [
  "Toyota",
  "BMW",
  "Mercedes-Benz",
  "Porsche",
  "Lexus",
  "Honda",
  "Ferrari",
  "Lamborghini",
  "Land Rover",
  "Hyundai",
  "Audi",
  "Maserati",
  "Aston Martin",
  "Bentley",
  "Rolls-Royce",
  "McLaren",
  "Jaguar",
  "Subaru",
];

const CONDITION_OPTIONS = [
  { label: "Baru", value: "New" },
  { label: "Bekas", value: "Used" },
  { label: "Eksklusif", value: "Exclusive" },
];

const TRANSMISSION_OPTIONS = [
  { label: "Transmisi Otomatis", value: "Automatic Transmission" },
  { label: "Transmisi Manual", value: "Manual Transmission" },
  { label: "Hibrida", value: "Hybrid" },
];

const PRICE_OPTIONS = [
  { label: "< Rp 1 Miliar", value: "1000000000" },
  { label: "< Rp 2,5 Miliar", value: "2500000000" },
  { label: "< Rp 5 Miliar", value: "5000000000" },
  { label: "< Rp 10 Miliar", value: "10000000000" },
  { label: "< Rp 20 Miliar", value: "20000000000" },
  { label: "< Rp 35 Miliar", value: "35000000000" },
  { label: "< Rp 50 Miliar", value: "50000000000" },
  { label: "< Rp 75 Miliar", value: "75000000000" },
  { label: "< Rp 100 Miliar", value: "100000000000" },
];

const MILEAGE_OPTIONS = [
  { label: "< 5.000 km", value: "5000" },
  { label: "< 10.000 km", value: "10000" },
  { label: "< 25.000 km", value: "25000" },
  { label: "< 50.000 km", value: "50000" },
  { label: "< 100.000 km", value: "100000" },
  { label: "< 250.000 km", value: "250000" },
];

const SORT_OPTIONS = [
  { label: "Terbaru", value: "newest" },
  { label: "Harga Terendah", value: "price_asc" },
  { label: "Harga Tertinggi", value: "price_desc" },
  { label: "Tahun Terbaru", value: "year_desc" },
  { label: "Tahun Terlama", value: "year_asc" },
];

interface FilterValues {
  brand?: string;
  condition?: string;
  transmission?: string;
  fuel_type?: string;
  max_price?: string;
  max_km?: string;
}

type FilterKey =
  | "brand"
  | "condition"
  | "transmission"
  | "max_price"
  | "max_km";

type DraftFilters = Record<FilterKey, string>;

const FILTER_KEYS: FilterKey[] = [
  "brand",
  "condition",
  "transmission",
  "max_price",
  "max_km",
];

const EMPTY_FILTERS: DraftFilters = {
  brand: "",
  condition: "",
  transmission: "",
  max_price: "",
  max_km: "",
};

interface CustomSelectOption {
  label: string;
  value: string;
}

const FILTER_FIELDS: {
  key: FilterKey;
  id: string;
  label: string;
  options: (string | CustomSelectOption)[];
  placeholder: string;
}[] = [
  {
    key: "brand",
    id: "filter-brand",
    label: "Merek",
    options: BRAND_OPTIONS,
    placeholder: "Semua Merek",
  },
  {
    key: "condition",
    id: "filter-condition",
    label: "Kondisi",
    options: CONDITION_OPTIONS,
    placeholder: "Semua Kondisi",
  },
  {
    key: "transmission",
    id: "filter-transmission",
    label: "Transmisi",
    options: TRANSMISSION_OPTIONS,
    placeholder: "Semua Transmisi",
  },
  {
    key: "max_price",
    id: "filter-max-price",
    label: "Harga Maksimal",
    options: PRICE_OPTIONS,
    placeholder: "Semua Harga",
  },
  {
    key: "max_km",
    id: "filter-max-km",
    label: "Jarak Tempuh Maks.",
    options: MILEAGE_OPTIONS,
    placeholder: "Semua Jarak Tempuh",
  },
];

interface InventoryFilterProps {
  currentFilters?: FilterValues;
  filters?: FilterValues;
  onChange?: (filters: Record<string, string>) => void;
  onReset?: () => void;
  /**
   * "bar"     : bar filter horizontal (tampilan lama, lebar penuh).
   * "sidebar" : filter di kiri + urutan di kanan atas, children di kanan.
   */
  layout?: "bar" | "sidebar";
  /** Judul halaman (layout "sidebar"): tampil di kiri, sejajar dengan dropdown urutan. */
  heading?: React.ReactNode;
  children?: React.ReactNode;
}

interface CustomSelectProps {
  id: string;
  label: string;
  value: string;
  options: (string | CustomSelectOption)[];
  placeholder: string;
  onChange: (val: string) => void;
  className?: string;
  hideLabel?: boolean;
  /**
   * default: kotak putih (bar filter di halaman utama)
   * solid  : biru penuh, teks putih di tengah (panel filter)
   * outline: putih dengan ring biru, teks biru di tengah (urutkan)
   */
  variant?: "default" | "solid" | "outline";
}

function CustomSelect({
  id,
  label,
  value,
  options,
  placeholder,
  onChange,
  className = "",
  hideLabel = false,
  variant = "default",
}: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const normalizedOptions: CustomSelectOption[] = options.map((opt) =>
    typeof opt === "string" ? { label: opt, value: opt } : opt,
  );

  const selectedOption = normalizedOptions.find((opt) => opt.value === value);

  const isBlock = variant !== "default";
  const buttonTone =
    variant === "solid"
      ? "border-2 border-secondary bg-secondary text-primary hover:border-secondary-dark hover:bg-secondary-dark"
      : variant === "outline"
        ? "border-2 border-secondary bg-primary text-secondary hover:bg-surface"
        : `border bg-primary text-secondary ${
            isOpen ? "border-secondary" : "border-line hover:border-secondary"
          }`;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") setIsOpen(false);
  };

  const selectValue = (nextValue: string) => {
    onChange(nextValue);
    setIsOpen(false);
  };

  const getOptionClass = (isSelected: boolean) =>
    `cursor-pointer px-4 py-3 text-[11px] font-bold uppercase tracking-wider transition-colors xl:text-xs ${
      isSelected
        ? "bg-secondary text-primary"
        : "text-secondary hover:bg-surface"
    }`;

  return (
    <div
      ref={dropdownRef}
      onKeyDown={handleKeyDown}
      className={`relative flex flex-col gap-1.5 ${className}`}
    >
      <label
        htmlFor={id}
        onClick={() => setIsOpen((prev) => !prev)}
        className={
          hideLabel
            ? "sr-only"
            : "cursor-pointer select-none text-[10px] font-bold uppercase tracking-[0.18em] text-secondary xl:text-[11px]"
        }
      >
        {label}
      </label>

      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`flex w-full items-center rounded-none px-3.5 py-2.5 font-bold uppercase tracking-wider transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-secondary focus:ring-offset-2 focus:ring-offset-surface ${
          isBlock
            ? "relative h-12 justify-center text-xs"
            : "h-12 justify-between text-[11px] xl:h-14 xl:text-xs"
        } ${buttonTone}`}
      >
        <span className={`truncate ${isBlock ? "px-6" : ""}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>

        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className={`h-3.5 w-3.5 shrink-0 ${
            isBlock ? "absolute right-3.5" : "ml-2"
          } ${variant === "solid" ? "fill-primary" : "fill-secondary"}`}
        >
          {isOpen ? (
            <path d="M12 8l8 8H4l8-8z" />
          ) : (
            <path d="M12 16L4 8h16l-8 8z" />
          )}
        </svg>
      </button>

      {isOpen && (
        <ul
          role="listbox"
          tabIndex={-1}
          aria-labelledby={id}
          className="custom-scrollbar absolute left-0 top-full z-[100] mt-1 max-h-60 w-full overflow-auto border border-line bg-primary py-1 shadow-xl focus:outline-none"
        >
          <li
            role="option"
            aria-selected={value === ""}
            onClick={() => selectValue("")}
            className={getOptionClass(value === "")}
          >
            {placeholder}
          </li>

          {normalizedOptions.map((opt) => (
            <li
              key={opt.value}
              role="option"
              aria-selected={value === opt.value}
              onClick={() => selectValue(opt.value)}
              className={getOptionClass(value === opt.value)}
            >
              {opt.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function InventoryFilter({
  currentFilters,
  filters,
  onChange,
  onReset,
  layout = "bar",
  heading,
  children,
}: InventoryFilterProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const getIncomingFilter = (key: FilterKey) =>
    currentFilters?.[key] ?? filters?.[key] ?? searchParams.get(key) ?? "";

  const readIncomingFilters = (): DraftFilters => ({
    brand: getIncomingFilter("brand"),
    condition: getIncomingFilter("condition"),
    transmission: getIncomingFilter("transmission"),
    max_price: getIncomingFilter("max_price"),
    max_km: getIncomingFilter("max_km"),
  });

  const [draftFilters, setDraftFilters] =
    useState<DraftFilters>(readIncomingFilters);
  const [prevParamsString, setPrevParamsString] = useState(() =>
    searchParams.toString(),
  );

  const currentParamsString = searchParams.toString();

  if (prevParamsString !== currentParamsString) {
    setPrevParamsString(currentParamsString);
    setDraftFilters(readIncomingFilters());
  }

  const currentSort = searchParams.get("sort") ?? "";

  /** Ubah query string (sort & search tetap terjaga), lalu kembali ke halaman 1. */
  const pushParams = (mutate: (params: URLSearchParams) => void) => {
    const params = new URLSearchParams(searchParams.toString());
    mutate(params);
    params.delete("page");

    const query = params.toString();

    startTransition(() => {
      // Tanpa scroll: false, supaya halaman tujuan selalu mulai dari atas.
      router.push(query ? `${INVENTORY_PATH}?${query}` : INVENTORY_PATH);
    });
  };

  const handleDraftChange = (key: FilterKey, value: string) => {
    setDraftFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleSearchSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();

    if (onChange) {
      onChange(draftFilters);
      return;
    }

    pushParams((params) => {
      FILTER_KEYS.forEach((key) => {
        if (draftFilters[key]) params.set(key, draftFilters[key]);
        else params.delete(key);
      });
    });

    setIsFilterOpen(false);
  };

  const handleReset = () => {
    setDraftFilters(EMPTY_FILTERS);

    if (onReset) {
      onReset();
      return;
    }

    pushParams((params) => {
      FILTER_KEYS.forEach((key) => params.delete(key));
    });
  };

  const handleSortChange = (value: string) => {
    pushParams((params) => {
      if (value) params.set("sort", value);
      else params.delete("sort");
    });
  };

  const hasActiveFilters = Object.values(draftFilters).some(Boolean);

  const renderFields = () =>
    FILTER_FIELDS.map((field) => (
      <CustomSelect
        key={field.key}
        id={field.id}
        label={field.label}
        value={draftFilters[field.key]}
        options={field.options}
        placeholder={field.placeholder}
        onChange={(val) => handleDraftChange(field.key, val)}
        variant={layout === "sidebar" ? "solid" : "default"}
        hideLabel={layout === "sidebar"}
      />
    ));

  const renderSubmitContent = (idleLabel: string) =>
    isPending ? (
      <span className="flex items-center gap-2">
        <svg
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          className="h-4 w-4 animate-spin text-current"
        >
          <circle
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
            className="opacity-25"
          />
          <path
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            className="opacity-75"
          />
        </svg>
        <span>Mencari...</span>
      </span>
    ) : (
      idleLabel
    );

  /* ------------------------------ Layout: sidebar ----------------------------- */
  if (layout === "sidebar") {
    return (
      <div className="mx-auto w-full max-w-[1800px] px-4 sm:px-8 xl:px-12">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">{heading}</div>

          <div className="flex w-full items-center gap-3 sm:w-auto">
            <button
              type="button"
              onClick={() => setIsFilterOpen((prev) => !prev)}
              aria-expanded={isFilterOpen}
              className="inline-flex h-12 shrink-0 cursor-pointer items-center border-2 border-secondary bg-primary px-5 text-xs font-bold uppercase tracking-wider text-secondary transition-colors hover:bg-surface lg:hidden"
            >
              {isFilterOpen ? "Tutup Filter" : "Filter"}
            </button>

            <CustomSelect
              id="inventory-sort"
              label="Urutkan"
              hideLabel
              variant="outline"
              value={currentSort}
              options={SORT_OPTIONS}
              placeholder="Urutkan"
              onChange={handleSortChange}
              className="min-w-0 flex-1 sm:w-60 sm:flex-none"
            />
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-8 xl:grid-cols-[18rem_minmax(0,1fr)]">
          <aside
            aria-label="Filter Kendaraan"
            className={`${isFilterOpen ? "block" : "hidden"} z-30 lg:sticky lg:top-28 lg:block lg:self-start`}
          >
            <form onSubmit={handleSearchSubmit}>
              <fieldset className="m-0 border-0 p-0">
                <legend className="sr-only">
                  Parameter Pencarian Kendaraan
                </legend>

                <div className="mb-3 flex items-end justify-between border-b-[3px] border-accent pb-1">
                  <h2 className="text-3xl font-extrabold uppercase tracking-tight text-secondary">
                    Filter
                  </h2>

                  <button
                    type="button"
                    onClick={handleReset}
                    className="cursor-pointer pb-1.5 text-sm font-bold uppercase tracking-wide text-secondary transition-colors hover:text-secondary-dark"
                  >
                    Reset
                  </button>
                </div>

                <div className="flex flex-col gap-2">{renderFields()}</div>

                <button
                  type="submit"
                  disabled={isPending}
                  className="mt-3 inline-flex h-12 w-full cursor-pointer items-center justify-center border-2 border-secondary bg-primary text-sm font-extrabold uppercase tracking-wide text-secondary transition-colors hover:bg-secondary hover:text-primary focus:outline-none focus:ring-2 focus:ring-secondary focus:ring-offset-2 focus:ring-offset-surface disabled:opacity-70"
                >
                  {renderSubmitContent("Terapkan Filter")}
                </button>

                <div className="mt-4 border-b-[3px] border-accent" />
              </fieldset>
            </form>
          </aside>

          <div className="min-w-0">
            {isPending ? (
              <section aria-label="Memuat Daftar Kendaraan">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 min-[1400px]:grid-cols-4">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <CarCardSkeleton key={i} />
                  ))}
                </div>
              </section>
            ) : (
              children
            )}
          </div>
        </div>
      </div>
    );
  }

  /* -------------------------------- Layout: bar ------------------------------- */
  return (
    <>
      <section
        aria-label="Filter Kendaraan"
        className="relative left-1/2 z-30 -mt-32 mb-2 w-screen -translate-x-1/2 border-t-4 border-accent bg-primary text-secondary shadow-md transition-all sm:-mt-40 sm:mb-10 lg:mt-0 lg:mb-14"
      >
        <div className="w-full px-4 py-8 sm:px-8 sm:py-10 xl:px-12 xl:py-12">
          <form onSubmit={handleSearchSubmit}>
            <fieldset className="m-0 border-0 p-0">
              <legend className="sr-only">Parameter Pencarian Kendaraan</legend>

              <div className="grid grid-cols-2 items-end gap-3 lg:grid-cols-6 xl:gap-5">
                {renderFields()}

                <div className="flex h-full flex-col justify-end gap-1.5">
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={handleReset}
                      className="mb-0.5 cursor-pointer self-end text-[10px] font-bold uppercase tracking-widest text-muted transition-colors hover:text-secondary lg:self-start xl:text-[11px]"
                    >
                      Reset
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={isPending}
                    className="inline-flex h-12 w-full cursor-pointer items-center justify-center bg-accent text-lg font-extrabold uppercase italic tracking-[0.2em] text-secondary shadow-md transition-all duration-200 hover:bg-accent-dark focus:outline-none focus:ring-2 focus:ring-accent-dark focus:ring-offset-2 focus:ring-offset-primary active:scale-[0.98] disabled:opacity-70 xl:h-14 xl:text-xl"
                  >
                    {renderSubmitContent("Cari")}
                  </button>
                </div>
              </div>
            </fieldset>
          </form>
        </div>
      </section>

      {isPending && children ? (
        <section aria-label="Memuat Daftar Kendaraan" className="pt-2">
          <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <CarCardSkeleton key={i} />
            ))}
          </div>
        </section>
      ) : (
        children
      )}
    </>
  );
}
