"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  Car,
  TransmissionType,
  FuelType,
  CarStatus,
  ConditionType,
  TRANSMISSION_OPTIONS,
  FUEL_OPTIONS,
  FUEL_LABELS,
  CONDITION_LABELS,
} from "@/types/cars";
import { createCar, updateCar } from "@/lib/actions/car";
import { createClient } from "@/lib/supabase/client";
import { BRANDS } from "@/lib/constants/brands";
import {
  CITY_SUGGESTIONS,
  DEALER_OWNER_COUNT,
  DOCUMENT_SUGGESTIONS,
  FEATURE_SUGGESTIONS,
  MAX_DOCUMENTS,
  MAX_DOCUMENT_LENGTH,
  MAX_FEATURES,
  MAX_FEATURE_LENGTH,
  OWNER_OPTIONS,
  PLATE_GROUPS,
  SEAT_OPTIONS,
  hasTag,
  normalizeTag,
  toOptionalInt,
  toOptionalText,
} from "@/lib/car-details";
import FontAwesomeIcon from "@/components/common/FontAwesomeIcon";
import { faCloudArrowUp } from "@fortawesome/free-solid-svg-icons";

const CONDITION_VALUES: ConditionType[] = ["New", "Used", "Exclusive"];

const STATUS_OPTIONS: { value: CarStatus; label: string }[] = [
  { value: "available", label: "Tersedia (Available)" },
  { value: "reserved", label: "Dipesan (Reserved)" },
  { value: "sold", label: "Terjual (Sold)" },
];

const INPUT_CLASS =
  "w-full rounded-md border border-line bg-primary px-3.5 py-2.5 text-sm font-medium text-neutral-900 placeholder:font-normal placeholder:text-muted focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/15";

const LABEL_CLASS = "mb-1.5 block text-xs font-semibold text-neutral-900";

const MODE_BUTTON_CLASS =
  "rounded px-3 py-1 text-xs font-semibold transition-colors";

const CHIP_CLASS =
  "inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 py-1 text-xs font-semibold text-neutral-900";

const SUGGESTION_LIMIT = 10;

type ImageCategory = "images" | "exterior_images" | "interior_images";
type DiscountMode = "fixed" | "percentage";

interface CarFormProps {
  initialData?: Car | null;
}

const clampPercent = (value: number) => Math.min(100, Math.max(0, value));

const calculateCut = (price: number, percent: number) =>
  Math.round((price * percent) / 100);

const calculatePercent = (price: number, cut: number) =>
  price && cut ? clampPercent(Math.round((cut / price) * 100)) : 0;

const normalizeInitialDiscount = (price: number, discount: number) => {
  if (!discount || discount <= 0) return 0;
  return discount <= 100 && price > 0
    ? calculateCut(price, discount)
    : discount;
};

const formatRupiah = (value: number) => `Rp ${value.toLocaleString("id-ID")}`;

const generateTitle = (model: string, variant: string) =>
  `${model} ${variant}`.replace(/\s+/g, " ").trim();

const generateSlug = (text: string) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");

const getErrorMessage = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

const addTag = (tags: string[], value: string, maxItems: number) =>
  hasTag(tags, value) || tags.length >= maxItems ? tags : [...tags, value];

const removeAt = (tags: string[], index: number) =>
  tags.filter((_, i) => i !== index);

const getInitialImages = (car?: Car | null) => {
  if (car?.images && car.images.length > 0) return car.images;
  return car?.image_url ? [car.image_url] : [];
};

interface FieldProps {
  label: string;
  className?: string;
  children: React.ReactNode;
}

function Field({ label, className, children }: FieldProps) {
  return (
    <label className={className}>
      <span className={LABEL_CLASS}>{label}</span>
      {children}
    </label>
  );
}

interface FormSectionProps {
  title: string;
  description: string;
  children: React.ReactNode;
}

function FormSection({ title, description, children }: FormSectionProps) {
  return (
    <section className="space-y-5 rounded-lg border border-line bg-primary p-5 shadow-xs sm:p-6">
      <header className="border-l-4 border-accent pl-3">
        <h2 className="text-sm font-bold text-neutral-900">{title}</h2>
        <p className="mt-0.5 text-xs text-muted">{description}</p>
      </header>
      {children}
    </section>
  );
}

interface ImageUploaderProps {
  title: string;
  description: string;
  images: string[];
  isUploading: boolean;
  isDisabled: boolean;
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemove: (index: number) => void;
}

function ImageUploader({
  title,
  description,
  images,
  isUploading,
  isDisabled,
  onUpload,
  onRemove,
}: ImageUploaderProps) {
  return (
    <div className="space-y-3 rounded-md border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-xs font-bold text-neutral-900">
            {title}{" "}
            <span className="font-semibold text-muted">({images.length})</span>
          </h3>
          <p className="text-[11px] text-muted">{description}</p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-line bg-primary px-3.5 py-1.5 text-xs font-semibold text-neutral-900 transition-colors hover:border-secondary has-disabled:cursor-not-allowed has-disabled:opacity-50">
          <FontAwesomeIcon
            icon={faCloudArrowUp}
            className="h-3.5 w-3.5 text-secondary"
          />
          {isUploading ? "Mengunggah..." : "Unggah Foto"}
          <input
            type="file"
            accept="image/*"
            multiple
            disabled={isDisabled}
            onChange={onUpload}
            className="hidden"
          />
        </label>
      </div>

      {images.length > 0 ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {images.map((url, index) => (
            <li
              key={url}
              className="relative aspect-4/3 overflow-hidden rounded-md border border-line bg-primary"
            >
              <Image
                src={url}
                alt={`${title} ${index + 1}`}
                fill
                sizes="(max-width: 640px) 50vw, 20vw"
                className="object-cover"
              />
              <button
                type="button"
                onClick={() => onRemove(index)}
                aria-label={`Hapus ${title} ${index + 1}`}
                className="absolute right-1.5 top-1.5 rounded bg-primary/95 px-2 py-1 text-[11px] font-semibold text-neutral-900 shadow-xs transition-colors hover:text-second"
              >
                Hapus
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-md border border-dashed border-line bg-primary py-6 text-center text-xs text-muted">
          Belum ada foto dalam kategori ini.
        </p>
      )}
    </div>
  );
}

interface TagInputProps {
  id: string;
  itemName: string;
  placeholder: string;
  suggestions: readonly string[];
  items: string[];
  maxItems: number;
  maxLength: number;
  onAdd: (value: string) => void;
  onRemove: (index: number) => void;
}

function TagInput({
  id,
  itemName,
  placeholder,
  suggestions,
  items,
  maxItems,
  maxLength,
  onAdd,
  onRemove,
}: TagInputProps) {
  const [draft, setDraft] = useState("");
  const [hint, setHint] = useState("");

  const inputId = `${id}-input`;
  const listId = `${id}-suggestions`;
  const hintId = `${id}-hint`;

  const isFull = items.length >= maxItems;
  const quickSuggestions = suggestions
    .filter((suggestion) => !hasTag(items, suggestion))
    .slice(0, SUGGESTION_LIMIT);

  const submitDraft = (value = draft) => {
    const item = normalizeTag(value, maxLength);

    if (!item) {
      setHint(`Ketik nama ${itemName} terlebih dahulu.`);
      return;
    }
    if (isFull) {
      setHint(`Maksimal ${maxItems} ${itemName}.`);
      return;
    }
    if (hasTag(items, item)) {
      setHint(`"${item}" sudah ada di daftar.`);
      return;
    }

    onAdd(item);
    setDraft("");
    setHint("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      submitDraft();
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor={inputId} className={LABEL_CLASS}>
          Tambah {capitalize(itemName)}
        </label>
        <div className="flex gap-2">
          <input
            id={inputId}
            type="text"
            value={draft}
            list={listId}
            maxLength={maxLength}
            disabled={isFull}
            onChange={(e) => {
              setDraft(e.target.value);
              setHint("");
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            aria-describedby={hintId}
            className={INPUT_CLASS}
          />
          <button
            type="button"
            onClick={() => submitDraft()}
            disabled={isFull}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md bg-accent px-4 text-sm font-bold text-neutral-900 transition-colors hover:bg-accent-dark disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span aria-hidden="true" className="text-base leading-none">
              +
            </span>
            Tambah
          </button>
        </div>
        <datalist id={listId}>
          {suggestions.map((suggestion) => (
            <option key={suggestion} value={suggestion} />
          ))}
        </datalist>
        <p id={hintId} className="mt-1.5 text-[11px] text-muted">
          {hint ||
            `Tekan Enter atau klik Tambah. ${items.length}/${maxItems} ${itemName}.`}
        </p>
      </div>

      {items.length > 0 ? (
        <ul
          aria-label={`${capitalize(itemName)} terpilih`}
          className="flex flex-wrap gap-2"
        >
          {items.map((item, index) => (
            <li key={item} className={CHIP_CLASS}>
              <span>{item}</span>
              <button
                type="button"
                onClick={() => onRemove(index)}
                aria-label={`Hapus ${itemName} ${item}`}
                className="cursor-pointer text-muted transition-colors hover:text-second"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-md border border-dashed border-line bg-surface py-4 text-center text-xs text-muted">
          Belum ada {itemName} yang ditambahkan.
        </p>
      )}

      {quickSuggestions.length > 0 && !isFull && (
        <div>
          <p className="mb-2 text-[11px] font-semibold text-muted">
            Saran cepat
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {quickSuggestions.map((suggestion) => (
              <li key={suggestion}>
                <button
                  type="button"
                  onClick={() => submitDraft(suggestion)}
                  className="cursor-pointer rounded-md border border-dashed border-line bg-primary px-2.5 py-1 text-xs font-semibold text-muted transition-colors hover:border-secondary hover:text-neutral-900"
                >
                  + {suggestion}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function CarForm({ initialData }: CarFormProps) {
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading] = useState(false);
  const [uploadingCategory, setUploadingCategory] =
    useState<ImageCategory | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  const [brand, setBrand] = useState<string>(initialData?.brand || BRANDS[0]);
  const [model, setModel] = useState(initialData?.model || "");
  const [variant, setVariant] = useState(initialData?.variant || "");
  const [title, setTitle] = useState(initialData?.title || "");

  const initialPrice = initialData?.price || 0;
  const initialCut = normalizeInitialDiscount(
    initialPrice,
    initialData?.discount_price || 0,
  );

  const [discountMode, setDiscountMode] = useState<DiscountMode>("percentage");
  const [priceValue, setPriceValue] = useState(initialPrice);
  const [discountPriceValue, setDiscountPriceValue] = useState(initialCut);
  const [discountPercentValue, setDiscountPercentValue] = useState(
    calculatePercent(initialPrice, initialCut),
  );

  const [images, setImages] = useState<string[]>(getInitialImages(initialData));
  const [exteriorImages, setExteriorImages] = useState<string[]>(
    initialData?.exterior_images || [],
  );
  const [interiorImages, setInteriorImages] = useState<string[]>(
    initialData?.interior_images || [],
  );

  const [features, setFeatures] = useState<string[]>(
    initialData?.features || [],
  );
  const [documents, setDocuments] = useState<string[]>(
    initialData?.documents || [],
  );

  const imageState: Record<
    ImageCategory,
    [string[], React.Dispatch<React.SetStateAction<string[]>>]
  > = {
    images: [images, setImages],
    exterior_images: [exteriorImages, setExteriorImages],
    interior_images: [interiorImages, setInteriorImages],
  };

  const coverImage = images[0] || exteriorImages[0] || interiorImages[0] || "";
  const finalNetPrice = Math.max(0, priceValue - discountPriceValue);
  const isBusy = loading || uploadingCategory !== null;

  const handleModelChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setModel(e.target.value);
    setTitle(generateTitle(e.target.value, variant));
  };

  const handleVariantChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setVariant(e.target.value);
    setTitle(generateTitle(model, e.target.value));
  };

  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newPrice = Number(e.target.value) || 0;
    setPriceValue(newPrice);

    if (discountMode === "percentage") {
      setDiscountPriceValue(calculateCut(newPrice, discountPercentValue));
      return;
    }

    setDiscountPercentValue(calculatePercent(newPrice, discountPriceValue));
  };

  const handlePercentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const percent = clampPercent(
      e.target.value === "" ? 0 : Number(e.target.value),
    );
    setDiscountPercentValue(percent);
    setDiscountPriceValue(calculateCut(priceValue, percent));
  };

  const handleFixedDiscountChange = (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const cut = e.target.value === "" ? 0 : Number(e.target.value);
    setDiscountPriceValue(cut);
    setDiscountPercentValue(calculatePercent(priceValue, cut));
  };

  const handleModeChange = (mode: DiscountMode) => {
    setDiscountMode(mode);

    if (mode === "percentage") {
      setDiscountPriceValue(calculateCut(priceValue, discountPercentValue));
      return;
    }

    setDiscountPercentValue(calculatePercent(priceValue, discountPriceValue));
  };

  const handleAddFeature = (value: string) =>
    setFeatures((prev) => addTag(prev, value, MAX_FEATURES));

  const handleRemoveFeature = (index: number) =>
    setFeatures((prev) => removeAt(prev, index));

  const handleAddDocument = (value: string) =>
    setDocuments((prev) => addTag(prev, value, MAX_DOCUMENTS));

  const handleRemoveDocument = (index: number) =>
    setDocuments((prev) => removeAt(prev, index));

  const uploadFile = async (file: File) => {
    const extension = file.name.split(".").pop();
    const uniqueId =
      typeof window !== "undefined" && window.crypto?.randomUUID
        ? window.crypto.randomUUID()
        : `${file.name.replace(/[^a-zA-Z0-9]/g, "")}-${file.size}`;
    const filePath = `cars/${uniqueId}.${extension}`;

    const { error } = await supabase.storage
      .from("car-images")
      .upload(filePath, file);

    if (error) throw new Error(`Upload gagal: ${error.message}`);

    return supabase.storage.from("car-images").getPublicUrl(filePath).data
      .publicUrl;
  };

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    category: ImageCategory,
  ) => {
    const input = e.target;
    const files = input.files;
    if (!files || files.length === 0) return;

    setUploadingCategory(category);
    setErrorMsg("");

    try {
      const urls: string[] = [];
      for (const file of Array.from(files)) {
        urls.push(await uploadFile(file));
      }
      imageState[category][1]((prev) => [...prev, ...urls]);
    } catch (err: unknown) {
      setErrorMsg(getErrorMessage(err, "Gagal mengunggah foto."));
    } finally {
      setUploadingCategory(null);
      input.value = "";
    }
  };

  const handleRemoveImage = (category: ImageCategory, index: number) => {
    imageState[category][1]((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (images.length === 0) {
      setErrorMsg("Harap unggah minimal 1 foto utama.");
      return;
    }

    setLoading(true);
    setErrorMsg("");

    const formData = new FormData(e.currentTarget);
    const finalTitle = title.trim() || model.trim();
    const inputSlug = (formData.get("slug") as string)?.trim();

    const slug =
      inputSlug ||
      initialData?.slug ||
      generateSlug(`${brand} ${finalTitle}`) ||
      `car-${Date.now()}`;

    const discountCut =
      discountMode === "percentage"
        ? calculateCut(priceValue, discountPercentValue)
        : discountPriceValue;

    const payload = {
      title: finalTitle,
      slug,
      brand,
      model,
      variant,
      year: Number(formData.get("year")),
      mileage: Number(formData.get("mileage")) || 0,
      price: priceValue,
      discount_price: discountCut,
      condition: ((formData.get("condition") as string) ||
        "New") as ConditionType,
      transmission: formData.get("transmission") as TransmissionType,
      fuel_type: formData.get("fuel_type") as FuelType,
      owner_count: toOptionalInt(
        formData.get("owner_count"),
        DEALER_OWNER_COUNT,
      ),
      plate_code: toOptionalText(formData.get("plate_code")),
      city: toOptionalText(formData.get("city")),
      seats: toOptionalInt(formData.get("seats")),
      engine_cc: toOptionalInt(formData.get("engine_cc")),
      features,
      documents,
      description: (formData.get("description") as string) || "",
      status: (formData.get("status") as CarStatus) || "available",
      images,
      exterior_images: exteriorImages,
      interior_images: interiorImages,
      image_url: coverImage,
    };

    try {
      if (initialData?.id) {
        await updateCar(initialData.id, payload);
      } else {
        await createCar(payload);
      }
      router.push("/admin/cars");
      router.refresh();
    } catch (err: unknown) {
      setErrorMsg(getErrorMessage(err, "Gagal menyimpan data."));
      setLoading(false);
    }
  };

  const renderUploader = (
    category: ImageCategory,
    uploaderTitle: string,
    description: string,
  ) => (
    <ImageUploader
      title={uploaderTitle}
      description={description}
      images={imageState[category][0]}
      isUploading={uploadingCategory === category}
      isDisabled={uploadingCategory !== null}
      onUpload={(e) => handleFileUpload(e, category)}
      onRemove={(index) => handleRemoveImage(category, index)}
    />
  );

  return (
    <form
      onSubmit={handleSubmit}
      className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]"
    >
      <div className="space-y-6">
        <FormSection
          title="Galeri Foto Kendaraan"
          description="Minimal 1 foto utama. Foto pertama dipakai sebagai cover di katalog."
        >
          {renderUploader(
            "images",
            "Foto Utama / Cover *",
            "Tampilan utama di kartu dan katalog mobil.",
          )}
          {renderUploader(
            "exterior_images",
            "Galeri Eksterior",
            "Bodi luar, velg, lampu, dan tampak samping atau belakang.",
          )}
          {renderUploader(
            "interior_images",
            "Galeri Interior",
            "Kemudi, dasbor, jok, bagasi, dan fitur kabin.",
          )}
        </FormSection>

        <FormSection
          title="Identitas Unit"
          description="Merek, model, tipe, dan judul yang tampil di katalog."
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Merek / Brand *">
              <select
                name="brand"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                required
                className={INPUT_CLASS}
              >
                {BRANDS.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Model *">
              <input
                name="model"
                value={model}
                onChange={handleModelChange}
                required
                placeholder="Civic"
                className={INPUT_CLASS}
              />
            </Field>

            <Field label="Tipe">
              <input
                name="variant"
                value={variant}
                onChange={handleVariantChange}
                placeholder="RS Turbo"
                className={INPUT_CLASS}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Judul Tampilan Unit (Otomatis)">
              <input
                name="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Civic RS Turbo"
                className={`${INPUT_CLASS} bg-surface font-semibold`}
              />
            </Field>

            <Field label="Slug URL Custom (Opsional)">
              <input
                name="slug"
                defaultValue={initialData?.slug || ""}
                placeholder="honda-civic-rs-turbo"
                className={`${INPUT_CLASS} bg-surface`}
              />
            </Field>
          </div>
        </FormSection>

        <FormSection
          title="Spesifikasi Teknis"
          description="Kondisi, tahun, jarak tempuh, transmisi, bahan bakar, mesin, dan kursi."
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
            <Field label="Kondisi *">
              <select
                name="condition"
                defaultValue={initialData?.condition || "New"}
                className={INPUT_CLASS}
              >
                {CONDITION_VALUES.map((value) => (
                  <option key={value} value={value}>
                    {CONDITION_LABELS[value]}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Tahun *">
              <input
                type="number"
                name="year"
                defaultValue={initialData?.year || new Date().getFullYear()}
                required
                className={INPUT_CLASS}
              />
            </Field>

            <Field label="Kilometer (KM)">
              <input
                type="number"
                name="mileage"
                min="0"
                defaultValue={initialData?.mileage || 0}
                placeholder="0"
                className={INPUT_CLASS}
              />
            </Field>

            <Field label="Transmisi *">
              <select
                name="transmission"
                defaultValue={
                  initialData?.transmission || TRANSMISSION_OPTIONS[0]
                }
                className={INPUT_CLASS}
              >
                {TRANSMISSION_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Bahan Bakar *">
              <select
                name="fuel_type"
                defaultValue={initialData?.fuel_type || FUEL_OPTIONS[0]}
                className={INPUT_CLASS}
              >
                {FUEL_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {FUEL_LABELS[option]}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Kapasitas Mesin">
              <div className="relative">
                <input
                  type="number"
                  name="engine_cc"
                  min="0"
                  step="1"
                  defaultValue={initialData?.engine_cc ?? ""}
                  placeholder="1500"
                  className={`${INPUT_CLASS} pr-10`}
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted">
                  cc
                </span>
              </div>
            </Field>

            <Field label="Jumlah Kursi">
              <select
                name="seats"
                defaultValue={initialData?.seats ?? ""}
                className={INPUT_CLASS}
              >
                <option value="">Pilih jumlah kursi</option>
                {SEAT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </FormSection>

        <FormSection
          title="Kepemilikan & Registrasi"
          description="Riwayat pemilik, kode plat nomor, dan kota lokasi unit."
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
            <Field label="Pemilik">
              <select
                name="owner_count"
                defaultValue={initialData?.owner_count ?? ""}
                className={INPUT_CLASS}
              >
                <option value="">Pilih pemilik</option>
                {OWNER_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Plat Nomor">
              <select
                name="plate_code"
                defaultValue={initialData?.plate_code ?? ""}
                className={INPUT_CLASS}
              >
                <option value="">Pilih kode plat</option>
                {PLATE_GROUPS.map((group) => (
                  <optgroup key={group.island} label={group.island}>
                    {group.plates.map((plate) => (
                      <option key={plate.code} value={plate.code}>
                        {plate.code} - {plate.region}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </Field>

            <Field label="Kota">
              <input
                type="text"
                name="city"
                list="city-suggestions"
                maxLength={60}
                defaultValue={initialData?.city ?? ""}
                placeholder="Jakarta Selatan"
                className={INPUT_CLASS}
              />
              <datalist id="city-suggestions">
                {CITY_SUGGESTIONS.map((city) => (
                  <option key={city} value={city} />
                ))}
              </datalist>
            </Field>
          </div>
        </FormSection>

        <FormSection
          title="Kelengkapan Dokumen"
          description="Ketik dokumen lalu klik Tambah, misalnya STNK, BPKB, atau Faktur."
        >
          <TagInput
            id="document"
            itemName="dokumen"
            placeholder="Contoh: STNK, BPKB, KIR"
            suggestions={DOCUMENT_SUGGESTIONS}
            items={documents}
            maxItems={MAX_DOCUMENTS}
            maxLength={MAX_DOCUMENT_LENGTH}
            onAdd={handleAddDocument}
            onRemove={handleRemoveDocument}
          />
        </FormSection>

        <FormSection
          title="Fitur Unggulan"
          description="Ketik fitur lalu klik Tambah, misalnya AC, Sunroof, atau Kamera Mundur."
        >
          <TagInput
            id="feature"
            itemName="fitur"
            placeholder="Contoh: AC, Sunroof, Kamera Mundur"
            suggestions={FEATURE_SUGGESTIONS}
            items={features}
            maxItems={MAX_FEATURES}
            maxLength={MAX_FEATURE_LENGTH}
            onAdd={handleAddFeature}
            onRemove={handleRemoveFeature}
          />
        </FormSection>

        <FormSection
          title="Harga & Skema Diskon"
          description="Harga OTR dan potongan, dalam persen atau nominal rupiah."
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Harga OTR (Rp) *">
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted">
                  Rp
                </span>
                <input
                  type="number"
                  name="price"
                  value={priceValue || ""}
                  onChange={handlePriceChange}
                  required
                  placeholder="1000000000"
                  className={`${INPUT_CLASS} pl-10 font-bold`}
                />
              </div>
            </Field>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-neutral-900">
                  Mode Diskon
                </span>
                <div
                  role="group"
                  aria-label="Mode diskon"
                  className="flex rounded-md border border-line bg-surface p-0.5"
                >
                  <button
                    type="button"
                    aria-pressed={discountMode === "percentage"}
                    onClick={() => handleModeChange("percentage")}
                    className={`${MODE_BUTTON_CLASS} ${
                      discountMode === "percentage"
                        ? "bg-accent text-neutral-900"
                        : "text-muted hover:text-neutral-900"
                    }`}
                  >
                    Persen (%)
                  </button>
                  <button
                    type="button"
                    aria-pressed={discountMode === "fixed"}
                    onClick={() => handleModeChange("fixed")}
                    className={`${MODE_BUTTON_CLASS} ${
                      discountMode === "fixed"
                        ? "bg-accent text-neutral-900"
                        : "text-muted hover:text-neutral-900"
                    }`}
                  >
                    Nominal (Rp)
                  </button>
                </div>
              </div>

              {discountMode === "percentage" ? (
                <div className="grid grid-cols-2 gap-2">
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      aria-label="Persentase diskon"
                      value={discountPercentValue || ""}
                      onChange={handlePercentChange}
                      placeholder="0"
                      className={`${INPUT_CLASS} pr-8`}
                    />
                    <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted">
                      %
                    </span>
                  </div>
                  <output
                    aria-label="Nominal diskon"
                    className={`${INPUT_CLASS} block cursor-not-allowed bg-surface text-muted`}
                  >
                    {formatRupiah(discountPriceValue)}
                  </output>
                </div>
              ) : (
                <input
                  type="number"
                  aria-label="Nominal diskon"
                  value={discountPriceValue || ""}
                  onChange={handleFixedDiscountChange}
                  placeholder="0"
                  className={INPUT_CLASS}
                />
              )}
            </div>
          </div>
        </FormSection>

        <FormSection
          title="Deskripsi"
          description="Spesifikasi lengkap, catatan garansi, atau kondisi fisik mobil."
        >
          <textarea
            name="description"
            rows={5}
            aria-label="Deskripsi dan fitur utama"
            defaultValue={initialData?.description || ""}
            placeholder="Tuliskan spesifikasi lengkap, catatan garansi, atau kondisi fisik mobil..."
            className={INPUT_CLASS}
          />
        </FormSection>
      </div>

      <aside className="lg:sticky lg:top-8">
        <section
          aria-label="Pratinjau dan publikasi"
          className="overflow-hidden rounded-lg border border-line bg-primary shadow-xs"
        >
          <figure className="relative aspect-4/3 bg-surface">
            {coverImage ? (
              <Image
                src={coverImage}
                alt="Pratinjau cover unit"
                fill
                sizes="320px"
                className="object-cover"
              />
            ) : (
              <figcaption className="flex h-full items-center justify-center text-xs text-muted">
                Belum ada foto utama
              </figcaption>
            )}
          </figure>

          <div className="space-y-1 p-4">
            <p className="text-xs font-semibold text-muted">{brand}</p>
            <h2 className="text-base font-bold leading-snug text-neutral-900">
              {title || "Judul unit belum diisi"}
            </h2>

            {priceValue > 0 && (
              <div className="space-y-1.5 pt-2">
                {discountPriceValue > 0 && (
                  <p className="flex items-center gap-2 text-xs">
                    <del className="text-muted">{formatRupiah(priceValue)}</del>
                    <span className="rounded bg-second/10 px-1.5 py-0.5 font-semibold text-second">
                      Hemat {discountPercentValue}%
                    </span>
                  </p>
                )}
                <p className="text-xl font-bold tracking-tight text-neutral-900">
                  {formatRupiah(finalNetPrice)}
                </p>
              </div>
            )}

            {features.length > 0 && (
              <p className="pt-2 text-[11px] text-muted">
                {features.length} fitur: {features.slice(0, 4).join(", ")}
                {features.length > 4 ? ", ..." : ""}
              </p>
            )}
          </div>

          <div className="space-y-4 border-t border-line p-4">
            <Field label="Status Publikasi Unit *">
              <select
                name="status"
                defaultValue={initialData?.status || "available"}
                className={INPUT_CLASS}
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>

            {errorMsg && (
              <p
                role="alert"
                className="rounded-md border border-second/30 bg-second/10 p-3 text-xs font-semibold text-second"
              >
                {errorMsg}
              </p>
            )}

            <div className="space-y-2">
              <button
                type="submit"
                disabled={isBusy}
                className="h-11 w-full cursor-pointer rounded-md bg-accent text-sm font-bold text-neutral-900 transition-colors hover:bg-accent-dark disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading
                  ? "Menyimpan..."
                  : initialData
                    ? "Simpan Perubahan"
                    : "Simpan Unit ke Katalog"}
              </button>
              <button
                type="button"
                onClick={() => router.back()}
                className="h-11 w-full cursor-pointer rounded-md border border-line bg-primary text-sm font-semibold text-neutral-900 transition-colors hover:border-secondary"
              >
                Batal
              </button>
            </div>
          </div>
        </section>
      </aside>
    </form>
  );
}
