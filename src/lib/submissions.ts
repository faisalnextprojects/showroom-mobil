import type { CarSubmission } from "@/types/submissions";

/* ---------- Batas & konfigurasi ---------- */

export const MAX_PENDING_SUBMISSIONS = 5;
export const MAX_IMAGES_PER_CATEGORY = 12;
export const MAX_IMAGE_SIZE_MB = 8;
export const MAX_DESCRIPTION_LENGTH = 3000;
export const MAX_NAME_LENGTH = 80;
export const MAX_TEXT_LENGTH = 60;
export const MIN_YEAR = 1980;
export const MAX_MILEAGE = 2_000_000;
export const MIN_PRICE = 1_000_000;
export const MAX_PRICE = 100_000_000_000;

export const STORAGE_BUCKET = "car-images";
const UPLOAD_ROOT = "submissions";

/** Event browser agar badge di sidebar admin ikut diperbarui setelah review. */
export const SUBMISSIONS_CHANGED_EVENT = "submissions:changed";

/* ---------- Upload foto ---------- */

/** Folder upload milik satu penjual, sesuai policy storage di migrasi SQL. */
export const getUploadFolder = (userId: string) => `${UPLOAD_ROOT}/${userId}`;

/** Pastikan URL foto benar-benar berasal dari folder upload milik penjual itu. */
export function isOwnedImageUrl(url: string, userId: string): boolean {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base || url.includes("..")) return false;

  const prefix = `${base}/storage/v1/object/public/${STORAGE_BUCKET}/${getUploadFolder(userId)}/`;
  return url.startsWith(prefix);
}

/* ---------- Telepon ---------- */

/** Normalisasi ke format lokal 08xxxxxxxxxx, atau null jika tidak valid. */
export function normalizePhone(value: string): string | null {
  const cleaned = value.replace(/[^\d+]/g, "").replace(/^\+?62/, "0");
  return /^08\d{8,12}$/.test(cleaned) ? cleaned : null;
}

/** 0812... -> 62812... untuk tautan wa.me */
export const toWhatsAppNumber = (phone: string) =>
  phone.replace(/\D/g, "").replace(/^0/, "62");

/* ---------- Tampilan ---------- */

export const getCoverImage = (
  submission: Pick<
    CarSubmission,
    "images" | "exterior_images" | "interior_images"
  >,
) =>
  submission.images[0] ??
  submission.exterior_images[0] ??
  submission.interior_images[0] ??
  null;

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
