"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { createCar } from "@/lib/actions/car";
import {
  ConditionType,
  TransmissionType,
  FuelType,
  CarStatus,
  CONDITION_OPTIONS,
  TRANSMISSION_OPTIONS,
  FUEL_OPTIONS,
  FUEL_LABELS,
} from "@/types/cars";
import FontAwesomeIcon from "@/components/common/FontAwesomeIcon";
import {
  faSpinner,
  faCloudArrowUp,
  faXmark,
  faPercent,
  faMoneyBillWave,
} from "@fortawesome/free-solid-svg-icons";

const BRANDS = [
  "BMW",
  "Mercedes-Benz",
  "Porsche",
  "Ferrari",
  "Lamborghini",
  "Land Rover",
  "Mini",
  "Audi",
  "Maserati",
  "Aston Martin",
  "Bentley",
  "Rolls-Royce",
  "McLaren",
  "Jaguar",
  "Subaru",
  "Lexus",
  "Honda",
  "Toyota",
  "Hyundai",
  "Kia",
  "Mazda",
  "Nissan",
  "Mitsubishi",
  "Suzuki",
] as const;

const STATUS_OPTIONS: { value: CarStatus; label: string }[] = [
  { value: "available", label: "Tersedia (Available)" },
  { value: "reserved", label: "Dipesan (Reserved)" },
  { value: "sold", label: "Terjual (Sold)" },
];

const NUMBER_FIELDS = ["year", "price", "discount_price", "mileage"];

const INPUT_CLASS =
  "w-full rounded-md border border-line bg-primary px-3 py-2 text-xs font-medium text-slate-900 placeholder:text-muted focus:border-secondary focus:outline-none";

const LABEL_CLASS = "mb-1.5 block text-xs font-semibold text-slate-900";

const SECTION_CLASS =
  "space-y-5 rounded-lg border border-line bg-primary p-5 shadow-xs sm:p-6";

const SECTION_TITLE_CLASS =
  "text-sm font-bold uppercase tracking-wider text-slate-900";

const UPLOAD_BUTTON_CLASS =
  "absolute right-1 top-1 rounded-full bg-secondary/80 p-1 text-xs text-primary transition-colors hover:bg-second";

const MODE_BUTTON_CLASS =
  "flex items-center gap-1 rounded-xs px-2 py-0.5 text-[11px] font-medium transition-colors";

type DiscountType = "percentage" | "fixed";
type GalleryCategory = "main" | "exterior" | "interior";

interface CarFormData {
  title: string;
  brand: string;
  model: string;
  variant: string;
  year: number;
  mileage: number;
  transmission: TransmissionType;
  fuel_type: FuelType;
  condition: ConditionType;
  price: number;
  discount_price: number;
  description: string;
  status: CarStatus;
}

const clampPercent = (value: number) => Math.min(100, Math.max(0, value));

const calculateDiscount = (price: number, percent: number) =>
  Math.round((price * percent) / 100);

const calculatePercent = (price: number, discount: number) =>
  price > 0 ? clampPercent(Math.round((discount / price) * 100)) : 0;

const formatRupiah = (value: number) => `Rp ${value.toLocaleString("id-ID")}`;

const generateTitle = (model: string, variant: string) =>
  `${model} ${variant}`.replace(/\s+/g, " ").trim();

const generateSlug = (text: string) =>
  `${text.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now()}`;

const getErrorMessage = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

interface FieldProps {
  id: string;
  label: string;
  children: React.ReactNode;
}

function Field({ id, label, children }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className={LABEL_CLASS}>
        {label}
      </label>
      {children}
    </div>
  );
}

interface SectionHeaderProps {
  id: string;
  title: string;
  description: string;
}

function SectionHeader({ id, title, description }: SectionHeaderProps) {
  return (
    <header className="border-b border-line pb-3">
      <h2 id={id} className={SECTION_TITLE_CLASS}>
        {title}
      </h2>
      <p className="mt-0.5 text-xs text-muted">{description}</p>
    </header>
  );
}

interface GalleryFieldProps {
  label: string;
  uploadLabel: string;
  alt: string;
  images: string[];
  withDivider?: boolean;
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemove: (index: number) => void;
}

function GalleryField({
  label,
  uploadLabel,
  alt,
  images,
  withDivider = false,
  onUpload,
  onRemove,
}: GalleryFieldProps) {
  return (
    <div
      className={`space-y-2 ${withDivider ? "border-t border-line pt-3" : ""}`}
    >
      <span className="block text-xs font-semibold text-slate-900">
        {label}
      </span>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {images.map((url, index) => (
          <div
            key={url}
            className="relative aspect-4/3 overflow-hidden rounded-md border border-line"
          >
            <img src={url} alt={alt} className="h-full w-full object-cover" />
            <button
              type="button"
              aria-label={`Hapus ${alt} ${index + 1}`}
              onClick={() => onRemove(index)}
              className={UPLOAD_BUTTON_CLASS}
            >
              <FontAwesomeIcon icon={faXmark} className="h-3 w-3" />
            </button>
          </div>
        ))}
        <label className="flex aspect-4/3 cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed border-line bg-surface transition-colors hover:border-secondary">
          <FontAwesomeIcon
            icon={faCloudArrowUp}
            className="h-5 w-5 text-muted"
          />
          <span className="mt-1 text-[11px] font-semibold text-slate-900">
            {uploadLabel}
          </span>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={onUpload}
            className="hidden"
          />
        </label>
      </div>
    </div>
  );
}

export default function NewCarPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [discountType, setDiscountType] = useState<DiscountType>("percentage");
  const [discountPercent, setDiscountPercent] = useState(0);

  const [formData, setFormData] = useState<CarFormData>({
    title: "",
    brand: BRANDS[0],
    model: "",
    variant: "",
    year: new Date().getFullYear(),
    mileage: 0,
    transmission: TRANSMISSION_OPTIONS[0],
    fuel_type: FUEL_OPTIONS[0],
    condition: CONDITION_OPTIONS[0],
    price: 0,
    discount_price: 0,
    description: "",
    status: "available",
  });

  const [images, setImages] = useState<string[]>([]);
  const [exteriorImages, setExteriorImages] = useState<string[]>([]);
  const [interiorImages, setInteriorImages] = useState<string[]>([]);

  const finalNetPrice = Math.max(0, formData.price - formData.discount_price);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
  ) => {
    const { name, value } = e.target;
    const parsedValue = NUMBER_FIELDS.includes(name)
      ? value === ""
        ? 0
        : Number(value)
      : value;

    const next: CarFormData = { ...formData, [name]: parsedValue };

    if (name === "model" || name === "variant") {
      next.title = generateTitle(next.model, next.variant);
    }

    if (name === "price" && discountType === "percentage") {
      next.discount_price = calculateDiscount(next.price, discountPercent);
    }

    if (name === "discount_price" && discountType === "fixed") {
      setDiscountPercent(calculatePercent(next.price, next.discount_price));
    }

    setFormData(next);
  };

  const handleDiscountTypeChange = (type: DiscountType) => {
    setDiscountType(type);

    if (type === "percentage") {
      setFormData((prev) => ({
        ...prev,
        discount_price: calculateDiscount(prev.price, discountPercent),
      }));
      return;
    }

    setDiscountPercent(
      calculatePercent(formData.price, formData.discount_price),
    );
  };

  const handleDiscountPercentChange = (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const percent = clampPercent(
      e.target.value === "" ? 0 : Number(e.target.value),
    );
    setDiscountPercent(percent);

    if (discountType === "percentage") {
      setFormData((prev) => ({
        ...prev,
        discount_price: calculateDiscount(prev.price, percent),
      }));
    }
  };

  const uploadFiles = async (files: FileList) => {
    const supabase = createClient();
    const uploadedUrls: string[] = [];

    for (const file of Array.from(files)) {
      const extension = file.name.split(".").pop();
      const randomId = Math.random().toString(36).substring(2, 9);
      const filePath = `units/${Date.now()}-${randomId}.${extension}`;

      const { error } = await supabase.storage
        .from("car-images")
        .upload(filePath, file);

      if (error) throw error;

      const { data } = supabase.storage
        .from("car-images")
        .getPublicUrl(filePath);

      uploadedUrls.push(data.publicUrl);
    }

    return uploadedUrls;
  };

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    category: GalleryCategory,
  ) => {
    const input = e.target;
    const files = input.files;
    if (!files || files.length === 0) return;

    const setters = {
      main: setImages,
      exterior: setExteriorImages,
      interior: setInteriorImages,
    };

    setUploading(true);
    try {
      const urls = await uploadFiles(files);
      setters[category]((prev) => [...prev, ...urls]);
    } catch (err: unknown) {
      alert(getErrorMessage(err, "Gagal mengunggah foto."));
    } finally {
      setUploading(false);
      input.value = "";
    }
  };

  const removeImage = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    index: number,
  ) => setter((prev) => prev.filter((_, i) => i !== index));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (images.length === 0) {
      alert("Harap unggah minimal 1 foto utama.");
      return;
    }

    setLoading(true);
    try {
      const title = formData.title.trim() || formData.model.trim();
      const discountPrice =
        discountType === "percentage"
          ? calculateDiscount(formData.price, discountPercent)
          : formData.discount_price;

      await createCar({
        ...formData,
        title,
        discount_price: discountPrice,
        slug: generateSlug(`${formData.brand} ${title}`),
        images,
        exterior_images: exteriorImages,
        interior_images: interiorImages,
      });

      router.push("/admin/cars");
      router.refresh();
    } catch (err: unknown) {
      alert(getErrorMessage(err, "Gagal menyimpan unit mobil."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 pb-16">
      <header className="border-b border-line pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-black">
          Tambah Mobil Baru
        </h1>
        <p className="mt-1 text-xs text-muted">
          Lengkapi formulir di bawah ini untuk menambahkan unit mobil ke
          inventaris.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-6">
        <section aria-labelledby="identity-heading" className={SECTION_CLASS}>
          <SectionHeader
            id="identity-heading"
            title="Judul & Identitas Mobil"
            description="Informasi dasar merek, model, varian, dan judul katalog."
          />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Field id="brand" label="Merek / Brand *">
              <select
                id="brand"
                name="brand"
                value={formData.brand}
                onChange={handleChange}
                className={INPUT_CLASS}
              >
                {BRANDS.map((brand) => (
                  <option key={brand} value={brand}>
                    {brand}
                  </option>
                ))}
              </select>
            </Field>

            <Field id="model" label="Model *">
              <input
                id="model"
                type="text"
                name="model"
                required
                placeholder="Contoh: Civic / Serie 3"
                value={formData.model}
                onChange={handleChange}
                className={INPUT_CLASS}
              />
            </Field>

            <Field id="variant" label="Varian">
              <input
                id="variant"
                type="text"
                name="variant"
                placeholder="Contoh: RS Turbo / M Sport"
                value={formData.variant}
                onChange={handleChange}
                className={INPUT_CLASS}
              />
            </Field>
          </div>

          <Field id="title" label="Judul Tampilan Unit (Otomatis) *">
            <input
              id="title"
              type="text"
              name="title"
              required
              value={formData.title}
              onChange={handleChange}
              className={`${INPUT_CLASS} bg-surface font-semibold`}
            />
          </Field>
        </section>

        <section aria-labelledby="specs-heading" className={SECTION_CLASS}>
          <SectionHeader
            id="specs-heading"
            title="Spesifikasi & Harga"
            description="Kondisi teknis, transmisi, harga OTR, dan skema diskon."
          />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <Field id="condition" label="Kondisi *">
              <select
                id="condition"
                name="condition"
                value={formData.condition}
                onChange={handleChange}
                className={INPUT_CLASS}
              >
                {CONDITION_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </Field>

            <Field id="transmission" label="Transmisi *">
              <select
                id="transmission"
                name="transmission"
                value={formData.transmission}
                onChange={handleChange}
                className={INPUT_CLASS}
              >
                {TRANSMISSION_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </Field>

            <Field id="fuel_type" label="Bahan Bakar *">
              <select
                id="fuel_type"
                name="fuel_type"
                value={formData.fuel_type}
                onChange={handleChange}
                className={INPUT_CLASS}
              >
                {FUEL_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {FUEL_LABELS[option]}
                  </option>
                ))}
              </select>
            </Field>

            <Field id="status" label="Status *">
              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleChange}
                className={INPUT_CLASS}
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field id="year" label="Tahun *">
              <input
                id="year"
                type="number"
                name="year"
                required
                value={formData.year || ""}
                onChange={handleChange}
                className={INPUT_CLASS}
              />
            </Field>

            <Field id="mileage" label="Kilometer (KM)">
              <input
                id="mileage"
                type="number"
                name="mileage"
                value={formData.mileage || ""}
                onChange={handleChange}
                className={INPUT_CLASS}
              />
            </Field>
          </div>

          <div className="space-y-4 rounded-md border border-line bg-surface p-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field id="price" label="Harga OTR (Rp) *">
                <input
                  id="price"
                  type="number"
                  name="price"
                  required
                  placeholder="Contoh: 1000000000"
                  value={formData.price || ""}
                  onChange={handleChange}
                  className={`${INPUT_CLASS} px-3.5 text-sm font-bold`}
                />
              </Field>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="block text-xs font-semibold text-slate-900">
                    Mode Diskon
                  </span>
                  <div className="flex rounded border border-line bg-primary p-0.5">
                    <button
                      type="button"
                      onClick={() => handleDiscountTypeChange("percentage")}
                      className={`${MODE_BUTTON_CLASS} ${
                        discountType === "percentage"
                          ? "bg-secondary font-semibold text-primary"
                          : "text-muted hover:text-slate-900"
                      }`}
                    >
                      <FontAwesomeIcon
                        icon={faPercent}
                        className="h-2.5 w-2.5"
                      />
                      Persen (%)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDiscountTypeChange("fixed")}
                      className={`${MODE_BUTTON_CLASS} ${
                        discountType === "fixed"
                          ? "bg-secondary font-semibold text-primary"
                          : "text-muted hover:text-slate-900"
                      }`}
                    >
                      <FontAwesomeIcon
                        icon={faMoneyBillWave}
                        className="h-2.5 w-2.5"
                      />
                      Nominal (Rp)
                    </button>
                  </div>
                </div>

                {discountType === "percentage" ? (
                  <div className="grid grid-cols-2 gap-2">
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        placeholder="10"
                        aria-label="Persentase diskon"
                        value={discountPercent || ""}
                        onChange={handleDiscountPercentChange}
                        className={`${INPUT_CLASS} pr-7`}
                      />
                      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted">
                        %
                      </span>
                    </div>
                    <input
                      type="text"
                      readOnly
                      aria-label="Nominal diskon"
                      value={formatRupiah(formData.discount_price || 0)}
                      className={`${INPUT_CLASS} cursor-not-allowed bg-surface text-muted`}
                    />
                  </div>
                ) : (
                  <input
                    type="number"
                    name="discount_price"
                    aria-label="Nominal diskon"
                    placeholder="Masukkan nominal rupiah potongan..."
                    value={formData.discount_price || ""}
                    onChange={handleChange}
                    className={INPUT_CLASS}
                  />
                )}
              </div>
            </div>

            {formData.price > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs">
                <span className="font-medium text-muted">
                  Kalkulasi Harga Bersih:
                </span>
                <div className="flex items-baseline gap-2">
                  {formData.discount_price > 0 && (
                    <span className="text-xs text-muted line-through">
                      {formatRupiah(formData.price)}
                    </span>
                  )}
                  <span className="text-base font-bold text-slate-900">
                    {formatRupiah(finalNetPrice)}
                  </span>
                  {formData.discount_price > 0 && (
                    <span className="rounded-xs border border-second/30 bg-second/10 px-1.5 py-0.5 text-[10px] font-semibold text-second">
                      Hemat {discountPercent}% (
                      {formatRupiah(formData.discount_price)})
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          <Field id="description" label="Deskripsi Unit">
            <textarea
              id="description"
              name="description"
              rows={4}
              placeholder="Jelaskan kondisi unit, fitur unggulan, garansi, atau catatan penting..."
              value={formData.description}
              onChange={handleChange}
              className={`${INPUT_CLASS} p-3 font-normal`}
            />
          </Field>
        </section>

        <section aria-labelledby="gallery-heading" className={SECTION_CLASS}>
          <SectionHeader
            id="gallery-heading"
            title="Galeri Foto Kategori"
            description="Unggah foto kendaraan sesuai dengan bagian-bagiannya."
          />

          <GalleryField
            label="1. Foto Utama / Cover * (Wajib minimal 1 foto)"
            uploadLabel="Upload Utama"
            alt="Foto Utama"
            images={images}
            onUpload={(e) => handleImageUpload(e, "main")}
            onRemove={(index) => removeImage(setImages, index)}
          />

          <GalleryField
            label="2. Foto Eksterior"
            uploadLabel="Upload Eksterior"
            alt="Foto Eksterior"
            images={exteriorImages}
            withDivider
            onUpload={(e) => handleImageUpload(e, "exterior")}
            onRemove={(index) => removeImage(setExteriorImages, index)}
          />

          <GalleryField
            label="3. Foto Interior"
            uploadLabel="Upload Interior"
            alt="Foto Interior"
            images={interiorImages}
            withDivider
            onUpload={(e) => handleImageUpload(e, "interior")}
            onRemove={(index) => removeImage(setInteriorImages, index)}
          />
        </section>

        <footer className="flex justify-end gap-3 border-t border-line pt-4">
          <Link
            href="/admin/cars"
            className="rounded-md border border-line bg-primary px-5 py-2 text-xs font-semibold text-slate-900 transition-colors hover:border-secondary"
          >
            Batal
          </Link>
          <button
            type="submit"
            disabled={loading || uploading}
            className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-accent px-6 py-2 text-xs font-bold text-slate-900 transition-colors hover:bg-accent-dark disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading || uploading ? (
              <>
                <FontAwesomeIcon
                  icon={faSpinner}
                  className="h-3.5 w-3.5 animate-spin"
                />
                <span>Memproses...</span>
              </>
            ) : (
              <span>Simpan Unit ke Katalog</span>
            )}
          </button>
        </footer>
      </form>
    </main>
  );
}
