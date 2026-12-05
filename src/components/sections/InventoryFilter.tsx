"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import type { ComponentProps } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CarCardSkeleton } from "@/components/sections/CarCard";
import { INVENTORY_GRID_CLASS, INVENTORY_PATH } from "@/lib/inventory";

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
  "Suzuki",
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

const SKELETON_COUNT = 8;

/** Sidebar filter desktop: menempel di bawah navbar saat scroll. */
const SIDEBAR_STICKY_CLASS = "lg:sticky lg:top-28 lg:self-start";

/** Bar Filter + Urutkan di mobile: menempel tepat di bawah navbar (80px). */
const MOBILE_BAR_STICKY_CLASS =
  "sticky top-20 z-40 -mx-4 bg-surface px-4 py-2 sm:-mx-8 sm:px-8 lg:static lg:z-auto lg:mx-0 lg:bg-transparent lg:p-0";

type FilterKey =
  | "brand"
  | "condition"
  | "transmission"
  | "max_price"
  | "max_km";

type DraftFilters = Record<FilterKey, string>;

interface FilterValues {
  brand?: string;
  condition?: string;
  transmission?: string;
  fuel_type?: string;
  max_price?: string;
  max_km?: string;
}

interface SelectOption {
  label: string;
  value: string;
}

type SelectVariant = "default" | "solid" | "outline";

type SkeletonVariant = ComponentProps<typeof CarCardSkeleton>["variant"];

interface FilterField {
  key: FilterKey;
  id: string;
  label: string;
  options: (string | SelectOption)[];
  placeholder: string;
}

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

const FILTER_FIELDS: FilterField[] = [
  {
    key: "brand",
    id: "filter-brand",
    label: "Merek",
    options: BRAND_OPTIONS,
    placeholder: "Pilih Merek",
  },
  {
    key: "condition",
    id: "filter-condition",
    label: "Kondisi",
    options: CONDITION_OPTIONS,
    placeholder: "Pilih Kondisi",
  },
  {
    key: "transmission",
    id: "filter-transmission",
    label: "Transmisi",
    options: TRANSMISSION_OPTIONS,
    placeholder: "Pilih Transmisi",
  },
  {
    key: "max_price",
    id: "filter-max-price",
    label: "Rentang Harga",
    options: PRICE_OPTIONS,
    placeholder: "Pilih Rentang Harga",
  },
  {
    key: "max_km",
    id: "filter-max-km",
    label: "Jarak Tempuh Maks.",
    options: MILEAGE_OPTIONS,
    placeholder: "Pilih Jarak Tempuh",
  },
];

interface InventoryFilterProps {
  currentFilters?: FilterValues;
  filters?: FilterValues;
  onChange?: (filters: Record<string, string>) => void;
  onReset?: () => void;
  layout?: "bar" | "sidebar";
  children?: React.ReactNode;
}

interface CustomSelectProps {
  id: string;
  label: string;
  value: string;
  options: (string | SelectOption)[];
  placeholder: string;
  onChange: (value: string) => void;
  className?: string;
  hideLabel?: boolean;
  variant?: SelectVariant;
}

function normalizeOptions(options: (string | SelectOption)[]): SelectOption[] {
  return options.map((option) =>
    typeof option === "string" ? { label: option, value: option } : option,
  );
}

function getButtonTone(variant: SelectVariant, isOpen: boolean) {
  if (variant === "solid") {
    return "border-2 border-secondary bg-secondary text-primary hover:border-secondary-dark hover:bg-secondary-dark";
  }

  if (variant === "outline") {
    return "border-2 border-secondary bg-primary text-secondary-dark hover:bg-surface";
  }

  return `border bg-primary text-secondary-dark ${
    isOpen ? "border-secondary" : "border-line hover:border-secondary"
  }`;
}

function getOptionClass(isSelected: boolean) {
  return `cursor-pointer px-4 py-3 text-[11px] font-bold uppercase tracking-wider transition-colors xl:text-xs ${
    isSelected ? "bg-secondary text-primary" : "text-secondary hover:bg-surface"
  }`;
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
  const containerRef = useRef<HTMLDivElement>(null);

  const normalizedOptions = normalizeOptions(options);
  const selectedOption = normalizedOptions.find(
    (option) => option.value === value,
  );
  const isBlock = variant !== "default";

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggle = () => setIsOpen((prev) => !prev);

  const select = (nextValue: string) => {
    onChange(nextValue);
    setIsOpen(false);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") setIsOpen(false);
  };

  return (
    <div
      ref={containerRef}
      onKeyDown={handleKeyDown}
      className={`relative flex flex-col gap-1.5 ${className}`}
    >
      <label
        htmlFor={id}
        onClick={toggle}
        className={
          hideLabel
            ? "sr-only"
            : "cursor-pointer select-none text-[10px] font-bold uppercase tracking-[0.18em] text-secondary-dark xl:text-[11px]"
        }
      >
        {label}
      </label>

      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={toggle}
        className={`flex w-full items-center rounded-none px-3.5 py-2.5 font-bold uppercase tracking-wider transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-secondary focus:ring-offset-2 focus:ring-offset-surface ${
          isBlock
            ? "relative h-12 justify-center text-xs"
            : "h-12 justify-between text-[11px] xl:h-14 xl:text-xs"
        } ${getButtonTone(variant, isOpen)}`}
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
          <path d={isOpen ? "M12 8l8 8H4l8-8z" : "M12 16L4 8h16l-8 8z"} />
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
            onClick={() => select("")}
            className={getOptionClass(value === "")}
          >
            {placeholder}
          </li>

          {normalizedOptions.map((option) => (
            <li
              key={option.value}
              role="option"
              aria-selected={value === option.value}
              onClick={() => select(option.value)}
              className={getOptionClass(value === option.value)}
            >
              {option.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SubmitLabel({
  isPending,
  idleLabel,
}: {
  isPending: boolean;
  idleLabel: string;
}) {
  if (!isPending) return <>{idleLabel}</>;

  return (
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
  );
}

function SkeletonGrid({
  className,
  variant,
}: {
  className: string;
  variant?: SkeletonVariant;
}) {
  return (
    <section aria-label="Memuat Daftar Kendaraan">
      <div className={className}>
        {Array.from({ length: SKELETON_COUNT }).map((_, index) => (
          <CarCardSkeleton key={index} variant={variant} />
        ))}
      </div>
    </section>
  );
}

export default function InventoryFilter({
  currentFilters,
  filters,
  onChange,
  onReset,
  layout = "bar",
  children,
}: InventoryFilterProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const isSidebar = layout === "sidebar";
  const paramsString = searchParams.toString();
  const currentSort = searchParams.get("sort") ?? "";

  const readIncomingFilters = (): DraftFilters => {
    const incoming = { ...EMPTY_FILTERS };

    FILTER_KEYS.forEach((key) => {
      incoming[key] =
        currentFilters?.[key] ?? filters?.[key] ?? searchParams.get(key) ?? "";
    });

    return incoming;
  };

  const [draftFilters, setDraftFilters] =
    useState<DraftFilters>(readIncomingFilters);
  const [prevParamsString, setPrevParamsString] = useState(paramsString);

  if (prevParamsString !== paramsString) {
    setPrevParamsString(paramsString);
    setDraftFilters(readIncomingFilters());
  }

  const hasActiveFilters = Object.values(draftFilters).some(Boolean);

  const pushParams = (mutate: (params: URLSearchParams) => void) => {
    const params = new URLSearchParams(paramsString);
    mutate(params);
    params.delete("page");

    const query = params.toString();

    startTransition(() => {
      router.push(query ? `${INVENTORY_PATH}?${query}` : INVENTORY_PATH);
    });
  };

  const handleDraftChange = (key: FilterKey, value: string) => {
    setDraftFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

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

  const fields = FILTER_FIELDS.map((field) => (
    <CustomSelect
      key={field.key}
      id={field.id}
      label={field.label}
      value={draftFilters[field.key]}
      options={field.options}
      placeholder={field.placeholder}
      onChange={(value) => handleDraftChange(field.key, value)}
      variant={isSidebar ? "solid" : "default"}
      hideLabel={isSidebar}
    />
  ));

  if (isSidebar) {
    return (
      <div className="mx-auto w-full max-w-[1800px] px-4 pt-4 sm:px-8 xl:px-12">
        <div className="grid gap-y-4 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-x-6 xl:grid-cols-[18rem_minmax(0,1fr)]">
          {/* Bar Filter + Urutkan: sticky di mobile */}
          <div
            className={`flex items-center gap-3 sm:justify-end lg:col-span-2 lg:row-start-1 ${MOBILE_BAR_STICKY_CLASS}`}
          >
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

          {/* Sidebar filter: sticky di desktop */}
          <aside
            aria-label="Filter Kendaraan"
            className={`${isFilterOpen ? "block" : "hidden"} z-30 lg:col-start-1 lg:row-start-2 lg:block ${SIDEBAR_STICKY_CLASS}`}
          >
            <form onSubmit={handleSubmit}>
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

                <div className="flex flex-col gap-2">{fields}</div>

                <button
                  type="submit"
                  disabled={isPending}
                  className="mt-3 inline-flex h-12 w-full cursor-pointer items-center justify-center border-2 border-secondary bg-primary text-sm font-extrabold uppercase tracking-wide text-secondary transition-colors hover:bg-secondary hover:text-primary focus:outline-none focus:ring-2 focus:ring-secondary focus:ring-offset-2 focus:ring-offset-surface disabled:opacity-70"
                >
                  <SubmitLabel
                    isPending={isPending}
                    idleLabel="Terapkan Filter"
                  />
                </button>

                <div className="mt-4 border-b-[3px] border-accent" />
              </fieldset>
            </form>
          </aside>

          <div className="min-w-0 lg:col-start-2 lg:row-start-2">
            {isPending ? (
              <SkeletonGrid className={INVENTORY_GRID_CLASS} variant="dense" />
            ) : (
              children
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <section
        aria-label="Filter Kendaraan"
        className="relative left-1/2 z-30 -mt-32 mb-2 w-screen -translate-x-1/2 bg-primary text-secondary shadow-md transition-all sm:-mt-40 sm:mb-10 lg:mb-14"
      >
        <div className="w-full px-4 py-8 sm:px-8 sm:py-10 xl:px-12 xl:py-12">
          <form onSubmit={handleSubmit}>
            <fieldset className="m-0 border-0 p-0">
              <legend className="sr-only">Parameter Pencarian Kendaraan</legend>

              <div className="grid grid-cols-2 items-end gap-3 lg:grid-cols-6 xl:gap-5">
                {fields}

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
                    className="inline-flex h-12 w-full cursor-pointer items-center justify-center bg-accent text-lg font-extrabold uppercase tracking-[0.2em] text-secondary shadow-md transition-all duration-200 hover:bg-accent-dark focus:outline-none focus:ring-2 focus:ring-accent-dark focus:ring-offset-2 focus:ring-offset-primary active:scale-[0.98] disabled:opacity-70 xl:h-14 xl:text-3xl"
                  >
                    <SubmitLabel isPending={isPending} idleLabel="Cari" />
                  </button>
                </div>
              </div>
            </fieldset>
          </form>
        </div>
      </section>

      {isPending && children ? (
        <div className="pt-2">
          <SkeletonGrid className="grid grid-cols-2 gap-6 lg:grid-cols-4" />
        </div>
      ) : (
        children
      )}
    </>
  );
}
