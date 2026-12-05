"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  FUEL_LABELS,
  FUEL_OPTIONS,
  TRANSMISSION_OPTIONS,
  type FuelType,
  type TransmissionType,
} from "@/types/cars";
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
  toOptionalInt,
  toOptionalText,
} from "@/lib/car-details";
import {
  Field,
  FormSection,
  INPUT_CLASS,
  ImageUploader,
  TagInput,
} from "@/components/cars/form-parts";
import {
  addTag,
  formatRupiah,
  generateTitle,
  getErrorMessage,
  removeAt,
} from "@/lib/car-form-utils";
import { useImageGallery, type ImageCategory } from "@/hooks/useImageGallery";
import { submitCarForSale, updateSubmission } from "@/lib/actions/submission";
import { SELL_CAR_PATH } from "@/lib/routes";
import type { CarSubmission, SubmitCarInput } from "@/types/submissions";
import {
  MAX_DESCRIPTION_LENGTH,
  MAX_TEXT_LENGTH,
  getUploadFolder,
  normalizePhone,
} from "@/lib/submissions";

interface SellCarFormProps {
  sellerId: string;
  defaultName: string;
  defaultPhone: string;
  /** Diisi saat mengedit pengajuan yang ditolak; kosong = pengajuan baru. */
  submission?: CarSubmission;
}

const UPLOADERS: {
  category: ImageCategory;
  title: string;
  description: string;
}[] = [
  {
    category: "images",
    title: "Foto Utama / Cover *",
    description: "Tampak depan atau samping terbaik. Foto pertama jadi cover.",
  },
  {
    category: "exterior_images",
    title: "Foto Eksterior",
    description: "Bodi, velg, lampu, serta tampak belakang dan samping.",
  },
  {
    category: "interior_images",
    title: "Foto Interior",
    description: "Dasbor, kemudi, jok, bagasi, dan odometer.",
  },
];

/** Penjual perorangan tidak memilih opsi "dealer". */
const SELLER_OWNER_OPTIONS = OWNER_OPTIONS.filter(
  (option) => Number(option.value) !== DEALER_OWNER_COUNT,
);

export default function SellCarForm({
  sellerId,
  defaultName,
  defaultPhone,
  submission,
}: SellCarFormProps) {
  const router = useRouter();
  const { gallery, uploadingCategory, error, upload, remove, coverImage } =
    useImageGallery(getUploadFolder(sellerId), submission);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [brand, setBrand] = useState<string>(submission?.brand ?? BRANDS[0]);
  const [model, setModel] = useState(submission?.model ?? "");
  const [variant, setVariant] = useState(submission?.variant ?? "");
  const [price, setPrice] = useState(submission?.price ?? 0);

  const [features, setFeatures] = useState<string[]>(
    submission?.features ?? [],
  );
  const [documents, setDocuments] = useState<string[]>(
    submission?.documents ?? [],
  );

  const title = generateTitle(model, variant);
  const isBusy = loading || uploadingCategory !== null;
  const visibleError = errorMsg || error;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const formData = new FormData(e.currentTarget);
    const sellerPhone = String(formData.get("seller_phone") ?? "");

    if (gallery.images.length === 0) {
      setErrorMsg("Harap unggah minimal 1 foto utama.");
      return;
    }

    if (!normalizePhone(sellerPhone)) {
      setErrorMsg("Nomor WhatsApp tidak valid. Contoh: 0812 3456 7890.");
      return;
    }

    setLoading(true);
    setErrorMsg("");

    try {
      const input: SubmitCarInput = {
        seller_name: String(formData.get("seller_name") ?? ""),
        seller_phone: sellerPhone,
        brand,
        model,
        variant,
        year: Number(formData.get("year")),
        mileage: Number(formData.get("mileage")) || 0,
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
        price,
        description: String(formData.get("description") ?? ""),
        features,
        documents,
        images: gallery.images,
        exterior_images: gallery.exterior_images,
        interior_images: gallery.interior_images,
      };

      await (submission
        ? updateSubmission(submission.id, input)
        : submitCarForSale(input));

      router.push(`${SELL_CAR_PATH}?terkirim=1`);
      router.refresh();
    } catch (err: unknown) {
      setErrorMsg(getErrorMessage(err, "Gagal mengirim pengajuan."));
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]"
    >
      <div className="space-y-6">
        <FormSection
          title="Foto Kendaraan"
          description="Minimal 1 foto utama. Foto yang jelas mempercepat persetujuan."
        >
          {UPLOADERS.map(({ category, title: uploaderTitle, description }) => (
            <ImageUploader
              key={category}
              title={uploaderTitle}
              description={description}
              images={gallery[category]}
              isUploading={uploadingCategory === category}
              isDisabled={uploadingCategory !== null}
              onUpload={(e) => upload(e, category)}
              onRemove={(index) => remove(category, index)}
            />
          ))}
        </FormSection>

        <FormSection
          title="Identitas Unit"
          description="Merek, model, dan tipe mobil yang Anda jual."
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
                onChange={(e) => setModel(e.target.value)}
                required
                maxLength={MAX_TEXT_LENGTH}
                placeholder="Civic"
                className={INPUT_CLASS}
              />
            </Field>

            <Field label="Tipe">
              <input
                name="variant"
                value={variant}
                onChange={(e) => setVariant(e.target.value)}
                maxLength={MAX_TEXT_LENGTH}
                placeholder="RS Turbo"
                className={INPUT_CLASS}
              />
            </Field>
          </div>
        </FormSection>

        <FormSection
          title="Spesifikasi Teknis"
          description="Tahun, kilometer, transmisi, bahan bakar, mesin, dan kursi."
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
            <Field label="Tahun *">
              <input
                type="number"
                name="year"
                defaultValue={submission?.year ?? new Date().getFullYear()}
                required
                className={INPUT_CLASS}
              />
            </Field>

            <Field label="Kilometer (KM) *">
              <input
                type="number"
                name="mileage"
                min="0"
                required
                defaultValue={submission?.mileage ?? ""}
                placeholder="45000"
                className={INPUT_CLASS}
              />
            </Field>

            <Field label="Transmisi *">
              <select
                name="transmission"
                defaultValue={
                  submission?.transmission ?? TRANSMISSION_OPTIONS[0]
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
                defaultValue={submission?.fuel_type ?? FUEL_OPTIONS[0]}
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
                  defaultValue={submission?.engine_cc ?? ""}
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
                defaultValue={submission?.seats ?? ""}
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
                defaultValue={submission?.owner_count ?? ""}
                className={INPUT_CLASS}
              >
                <option value="">Pilih pemilik</option>
                {SELLER_OWNER_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Plat Nomor">
              <select
                name="plate_code"
                defaultValue={submission?.plate_code ?? ""}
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
                list="seller-city-suggestions"
                maxLength={60}
                defaultValue={submission?.city ?? ""}
                placeholder="Jakarta Selatan"
                className={INPUT_CLASS}
              />
              <datalist id="seller-city-suggestions">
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
            onAdd={(value) =>
              setDocuments((prev) => addTag(prev, value, MAX_DOCUMENTS))
            }
            onRemove={(index) => setDocuments((prev) => removeAt(prev, index))}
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
            onAdd={(value) =>
              setFeatures((prev) => addTag(prev, value, MAX_FEATURES))
            }
            onRemove={(index) => setFeatures((prev) => removeAt(prev, index))}
          />
        </FormSection>

        <FormSection
          title="Harga yang Diminta"
          description="Harga jual yang Anda inginkan. Admin dapat menghubungi Anda untuk negosiasi."
        >
          <Field label="Harga (Rp) *" className="block md:max-w-sm">
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted">
                Rp
              </span>
              <input
                type="number"
                name="price"
                min="0"
                value={price || ""}
                onChange={(e) => setPrice(Number(e.target.value) || 0)}
                required
                placeholder="250000000"
                className={`${INPUT_CLASS} pl-10 font-bold`}
              />
            </div>
          </Field>
        </FormSection>

        <FormSection
          title="Deskripsi"
          description="Kondisi fisik, riwayat servis, alasan dijual, atau catatan lain."
        >
          <textarea
            name="description"
            rows={5}
            defaultValue={submission?.description ?? ""}
            maxLength={MAX_DESCRIPTION_LENGTH}
            aria-label="Deskripsi mobil"
            placeholder="Contoh: Pajak hidup, servis rutin di bengkel resmi, tidak pernah banjir..."
            className={INPUT_CLASS}
          />
        </FormSection>
      </div>

      <aside className="lg:sticky lg:top-8">
        <section
          aria-label="Pratinjau dan pengiriman"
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
            {price > 0 && (
              <p className="pt-2 text-xl font-bold tracking-tight text-neutral-900">
                {formatRupiah(price)}
              </p>
            )}
          </div>

          <div className="space-y-4 border-t border-line p-4">
            <Field label="Nama Anda *">
              <input
                name="seller_name"
                defaultValue={defaultName}
                required
                maxLength={80}
                autoComplete="name"
                className={INPUT_CLASS}
              />
            </Field>

            <Field label="No. WhatsApp *">
              <input
                type="tel"
                inputMode="tel"
                name="seller_phone"
                defaultValue={defaultPhone}
                required
                autoComplete="tel"
                placeholder="0812 3456 7890"
                className={INPUT_CLASS}
              />
            </Field>

            <p className="rounded-md border border-line bg-surface p-3 text-[11px] leading-relaxed text-muted">
              Pengajuan akan ditinjau admin. Anda bisa memantau statusnya di
              halaman Pengajuan Saya.
            </p>

            {visibleError && (
              <p
                role="alert"
                className="rounded-md border border-second/30 bg-second/10 p-3 text-xs font-semibold text-second"
              >
                {visibleError}
              </p>
            )}

            <div className="space-y-2">
              <button
                type="submit"
                disabled={isBusy}
                className="h-11 w-full cursor-pointer rounded-md bg-accent text-sm font-bold text-neutral-900 transition-colors hover:bg-accent-dark disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading
                  ? "Mengirim..."
                  : submission
                    ? "Kirim Ulang Pengajuan"
                    : "Kirim Pengajuan"}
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
