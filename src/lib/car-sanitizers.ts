import {
  DEALER_OWNER_COUNT,
  MAX_DOCUMENTS,
  MAX_DOCUMENT_LENGTH,
  MAX_FEATURES,
  MAX_FEATURE_LENGTH,
  hasTag,
  normalizeTag,
} from "@/lib/car-details";

/**
 * Pembersih input unit mobil. Dipakai bersama oleh action admin (lib/actions/car)
 * dan action pengajuan penjual (lib/actions/submission) agar aturannya sama.
 */

export const MAX_OWNER_COUNT = 4;
export const MAX_SEATS = 60;
export const MAX_ENGINE_CC = 20000;
export const MAX_CITY_LENGTH = 60;

export function toBoundedInt(
  value: number | null | undefined,
  min: number,
  max: number,
) {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  const rounded = Math.round(value);
  return rounded >= min && rounded <= max ? rounded : null;
}

/** Teks satu baris: spasi berlebih dirapikan lalu dipotong sesuai batas. */
export function toText(value: string | null | undefined, maxLength: number) {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, maxLength);
}

export function toOwnerCount(value: number | null | undefined) {
  return toBoundedInt(value, DEALER_OWNER_COUNT, MAX_OWNER_COUNT);
}

export function toSeats(value: number | null | undefined) {
  return toBoundedInt(value, 1, MAX_SEATS);
}

export function toEngineCc(value: number | null | undefined) {
  return toBoundedInt(value, 1, MAX_ENGINE_CC);
}

export function toPlateCode(value: string | null | undefined) {
  const code = value?.trim().toUpperCase();
  return code && /^[A-Z]{1,2}$/.test(code) ? code : null;
}

export function toCity(value: string | null | undefined) {
  return toText(value, MAX_CITY_LENGTH) || null;
}

function toTags(
  value: string[] | null | undefined,
  maxItems: number,
  maxLength: number,
) {
  const result: string[] = [];

  for (const item of value ?? []) {
    if (typeof item !== "string") continue;

    const tag = normalizeTag(item, maxLength);
    if (!tag || hasTag(result, tag)) continue;

    result.push(tag);
    if (result.length >= maxItems) break;
  }

  return result;
}

export const toFeatures = (value: string[] | null | undefined) =>
  toTags(value, MAX_FEATURES, MAX_FEATURE_LENGTH);

export const toDocuments = (value: string[] | null | undefined) =>
  toTags(value, MAX_DOCUMENTS, MAX_DOCUMENT_LENGTH);
