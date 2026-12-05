"use client";

import { useState } from "react";
import Image from "next/image";
import FontAwesomeIcon from "@/components/common/FontAwesomeIcon";
import { faCloudArrowUp } from "@fortawesome/free-solid-svg-icons";
import { hasTag, normalizeTag } from "@/lib/car-details";
import { capitalize } from "@/lib/car-form-utils";

/**
 * Potongan UI form mobil yang dipakai bersama oleh form admin (CarForm)
 * dan form penjual (SellCarForm).
 */

export const INPUT_CLASS =
  "w-full rounded-md border border-line bg-primary px-3.5 py-2.5 text-sm font-medium text-neutral-900 placeholder:font-normal placeholder:text-muted focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/15";

export const LABEL_CLASS = "mb-1.5 block text-xs font-semibold text-neutral-900";

const CHIP_CLASS =
  "inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 py-1 text-xs font-semibold text-neutral-900";

const SUGGESTION_LIMIT = 10;

interface FieldProps {
  label: string;
  className?: string;
  children: React.ReactNode;
}

export function Field({ label, className, children }: FieldProps) {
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

export function FormSection({ title, description, children }: FormSectionProps) {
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

export function ImageUploader({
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

export function TagInput({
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
