"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile, getCurrentUser } from "@/lib/auth";
import { BRANDS } from "@/lib/constants/brands";
import { DEALER_OWNER_COUNT } from "@/lib/car-details";
import { generateSlug, generateTitle } from "@/lib/car-form-utils";
import { revalidateCarPages } from "@/lib/car-revalidate";
import {
  toBoundedInt,
  toCity,
  toDocuments,
  toEngineCc,
  toFeatures,
  toOwnerCount,
  toPlateCode,
  toSeats,
  toText,
} from "@/lib/car-sanitizers";
import { ADMIN_SUBMISSIONS_PATH, SELL_CAR_PATH } from "@/lib/routes";
import {
  MAX_DESCRIPTION_LENGTH,
  MAX_IMAGES_PER_CATEGORY,
  MAX_MILEAGE,
  MAX_NAME_LENGTH,
  MAX_PENDING_SUBMISSIONS,
  MAX_PRICE,
  MAX_TEXT_LENGTH,
  MIN_PRICE,
  MIN_YEAR,
  isOwnedImageUrl,
  normalizePhone,
} from "@/lib/submissions";
import { FUEL_OPTIONS, TRANSMISSION_OPTIONS } from "@/types/cars";
import type { Database } from "@/types/database";
import type { SubmitCarInput } from "@/types/submissions";

type SubmissionInsert =
  Database["public"]["Tables"]["car_submissions"]["Insert"];
type CarInsert = Database["public"]["Tables"]["cars"]["Insert"];
type Supabase = Awaited<ReturnType<typeof createClient>>;

const MIN_REJECT_NOTE_LENGTH = 5;
const MAX_NOTE_LENGTH = 500;

/* ------------------------------------------------------------------ */
/* Guard                                                               */
/* ------------------------------------------------------------------ */

async function requireSignedIn() {
  const user = await getCurrentUser();

  if (!user) throw new Error("Sesi berakhir. Silakan masuk kembali.");

  return user;
}

async function requireAdminUser() {
  const user = await requireSignedIn();
  const profile = await getCurrentProfile();

  if (profile?.role !== "admin") {
    throw new Error("Hanya admin yang dapat melakukan tindakan ini.");
  }

  return user;
}

/* ------------------------------------------------------------------ */
/* Validasi                                                            */
/* ------------------------------------------------------------------ */

function requireInt(
  value: number,
  min: number,
  max: number,
  message: string,
): number {
  const result = toBoundedInt(value, min, max);

  if (result === null) throw new Error(message);

  return result;
}

function requireOption<T extends string>(
  value: string,
  options: readonly string[],
  message: string,
): T {
  if (!options.includes(value)) throw new Error(message);

  return value as T;
}

function toImageList(value: string[] | null | undefined, userId: string) {
  const urls = [
    ...new Set((value ?? []).filter((url) => typeof url === "string")),
  ];

  if (urls.length > MAX_IMAGES_PER_CATEGORY) {
    throw new Error(`Maksimal ${MAX_IMAGES_PER_CATEGORY} foto per kategori.`);
  }

  if (!urls.every((url) => isOwnedImageUrl(url, userId))) {
    throw new Error("Ada foto yang tidak valid. Silakan unggah ulang.");
  }

  return urls;
}

/** Deskripsi boleh multi-baris, jadi baris baru dipertahankan. */
function toDescription(value: string | null | undefined) {
  if (typeof value !== "string") return null;

  const text = value
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, MAX_DESCRIPTION_LENGTH);

  return text || null;
}

function buildSubmissionPayload(
  input: SubmitCarInput,
  userId: string,
): SubmissionInsert {
  const sellerName = toText(input.seller_name, MAX_NAME_LENGTH);
  if (sellerName.length < 3) throw new Error("Nama lengkap wajib diisi.");

  const sellerPhone = normalizePhone(input.seller_phone ?? "");
  if (!sellerPhone) {
    throw new Error("Nomor WhatsApp tidak valid. Contoh: 0812 3456 7890.");
  }

  const brand = requireOption(
    input.brand,
    BRANDS as readonly string[],
    "Merek tidak valid.",
  );

  const model = toText(input.model, MAX_TEXT_LENGTH);
  if (!model) throw new Error("Model wajib diisi.");

  const variant = toText(input.variant, MAX_TEXT_LENGTH);
  const images = toImageList(input.images, userId);
  if (images.length === 0) {
    throw new Error("Harap unggah minimal 1 foto utama.");
  }

  const ownerCount = toOwnerCount(input.owner_count);

  return {
    seller_id: userId,
    seller_name: sellerName,
    seller_phone: sellerPhone,

    title: generateTitle(model, variant),
    brand,
    model,
    variant,
    year: requireInt(
      input.year,
      MIN_YEAR,
      new Date().getFullYear() + 1,
      "Tahun kendaraan tidak valid.",
    ),
    condition: "Used",
    mileage: requireInt(
      input.mileage,
      0,
      MAX_MILEAGE,
      "Kilometer kendaraan tidak valid.",
    ),
    transmission: requireOption(
      input.transmission,
      TRANSMISSION_OPTIONS as readonly string[],
      "Transmisi tidak valid.",
    ),
    fuel_type: requireOption(
      input.fuel_type,
      FUEL_OPTIONS as readonly string[],
      "Bahan bakar tidak valid.",
    ),
    // Penjual perorangan bukan dealer.
    owner_count: ownerCount === DEALER_OWNER_COUNT ? null : ownerCount,
    plate_code: toPlateCode(input.plate_code),
    city: toCity(input.city),
    seats: toSeats(input.seats),
    engine_cc: toEngineCc(input.engine_cc),

    price: requireInt(
      input.price,
      MIN_PRICE,
      MAX_PRICE,
      "Harga yang diminta tidak valid.",
    ),
    description: toDescription(input.description),
    features: toFeatures(input.features),
    documents: toDocuments(input.documents),

    images,
    exterior_images: toImageList(input.exterior_images, userId),
    interior_images: toImageList(input.interior_images, userId),
  };
}

/** Slug unik: tambahkan angka di belakang bila sudah dipakai unit lain. */
async function buildUniqueSlug(supabase: Supabase, text: string) {
  const base = generateSlug(text) || `mobil-${Date.now()}`;

  const { data } = await supabase
    .from("cars")
    .select("slug")
    .like("slug", `${base}%`);

  const taken = new Set((data ?? []).map((row) => row.slug));
  if (!taken.has(base)) return base;

  let suffix = 2;
  while (taken.has(`${base}-${suffix}`)) suffix += 1;

  return `${base}-${suffix}`;
}

function revalidateSubmissionPages() {
  revalidatePath(SELL_CAR_PATH);
  revalidatePath(ADMIN_SUBMISSIONS_PATH);
}

/* ------------------------------------------------------------------ */
/* Aksi penjual                                                        */
/* ------------------------------------------------------------------ */

/** Batas jumlah pengajuan yang menunggu per penjual (anti-spam). */
async function assertPendingQuota(supabase: Supabase, userId: string) {
  const { count, error } = await supabase
    .from("car_submissions")
    .select("id", { count: "exact", head: true })
    .eq("seller_id", userId)
    .eq("status", "pending");

  if (error) {
    throw new Error(`Gagal memeriksa pengajuan: ${error.message}`);
  }

  if ((count ?? 0) >= MAX_PENDING_SUBMISSIONS) {
    throw new Error(
      `Anda masih memiliki ${MAX_PENDING_SUBMISSIONS} pengajuan yang menunggu persetujuan. Tunggu hingga diproses admin.`,
    );
  }
}

export async function submitCarForSale(input: SubmitCarInput): Promise<void> {
  const user = await requireSignedIn();
  const supabase = await createClient();

  const payload = buildSubmissionPayload(input, user.id);
  await assertPendingQuota(supabase, user.id);

  const { error } = await supabase.from("car_submissions").insert(payload);

  if (error) {
    throw new Error(`Gagal mengirim pengajuan: ${error.message}`);
  }

  revalidateSubmissionPages();
}

/**
 * Penjual memperbaiki pengajuan yang DITOLAK lalu mengajukannya ulang.
 * Status kembali ke "pending" dan catatan admin dikosongkan.
 */
export async function updateSubmission(
  id: string,
  input: SubmitCarInput,
): Promise<void> {
  const user = await requireSignedIn();
  const supabase = await createClient();

  const payload = buildSubmissionPayload(input, user.id);
  await assertPendingQuota(supabase, user.id);

  const { data, error } = await supabase
    .from("car_submissions")
    .update({
      ...payload,
      status: "pending",
      admin_note: null,
      reviewed_by: null,
      reviewed_at: null,
    })
    .eq("id", id)
    .eq("seller_id", user.id)
    .eq("status", "rejected")
    .select("id");

  if (error) {
    throw new Error(`Gagal memperbarui pengajuan: ${error.message}`);
  }

  if (!data?.length) {
    throw new Error(
      "Pengajuan tidak dapat diedit. Hanya pengajuan yang ditolak yang bisa diperbaiki.",
    );
  }

  revalidateSubmissionPages();
}

/** Batalkan pengajuan yang menunggu, atau hapus pengajuan yang ditolak. */
export async function deleteSubmission(id: string): Promise<void> {
  const user = await requireSignedIn();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("car_submissions")
    .delete()
    .eq("id", id)
    .eq("seller_id", user.id)
    .in("status", ["pending", "rejected"])
    .select("id");

  if (error) {
    throw new Error(`Gagal menghapus pengajuan: ${error.message}`);
  }

  if (!data?.length) {
    throw new Error(
      "Pengajuan tidak dapat dihapus karena sudah disetujui atau tidak ditemukan.",
    );
  }

  revalidateSubmissionPages();
}

/* ------------------------------------------------------------------ */
/* Aksi admin                                                          */
/* ------------------------------------------------------------------ */

export async function approveSubmission(
  id: string,
  note?: string,
): Promise<void> {
  const admin = await requireAdminUser();
  const supabase = await createClient();

  // Klaim dulu (pending -> approved) agar dua admin tidak menyetujui bersamaan.
  const { data: submission, error: claimError } = await supabase
    .from("car_submissions")
    .update({
      status: "approved",
      admin_note: toText(note, MAX_NOTE_LENGTH) || null,
      reviewed_by: admin.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("status", "pending")
    .select("*")
    .maybeSingle();

  if (claimError) {
    throw new Error(`Gagal menyetujui pengajuan: ${claimError.message}`);
  }

  if (!submission) {
    throw new Error("Pengajuan tidak ditemukan atau sudah diproses.");
  }

  const slug = await buildUniqueSlug(
    supabase,
    `${submission.brand} ${submission.title}`,
  );

  const car: CarInsert = {
    title: submission.title,
    slug,
    brand: submission.brand,
    model: submission.model,
    variant: submission.variant,
    year: submission.year,
    condition: submission.condition,
    mileage: submission.mileage,
    transmission: submission.transmission,
    fuel_type: submission.fuel_type,
    owner_count: submission.owner_count,
    plate_code: submission.plate_code,
    city: submission.city,
    seats: submission.seats,
    engine_cc: submission.engine_cc,
    price: submission.price,
    discount_price: null,
    description: submission.description,
    features: submission.features,
    documents: submission.documents,
    images: submission.images,
    exterior_images: submission.exterior_images,
    interior_images: submission.interior_images,
    image_url:
      submission.images[0] ??
      submission.exterior_images[0] ??
      submission.interior_images[0] ??
      null,
    status: "available",
    views: 0,
  };

  const { data: created, error: carError } = await supabase
    .from("cars")
    .insert(car)
    .select("id, slug")
    .single();

  if (carError) {
    // Gagal membuat unit: kembalikan pengajuan ke pending.
    await supabase
      .from("car_submissions")
      .update({
        status: "pending",
        admin_note: null,
        reviewed_by: null,
        reviewed_at: null,
      })
      .eq("id", id);

    throw new Error(`Gagal menayangkan unit ke katalog: ${carError.message}`);
  }

  await supabase
    .from("car_submissions")
    .update({ car_id: created.id })
    .eq("id", id);

  revalidateCarPages([created.slug]);
  revalidateSubmissionPages();
}

export async function rejectSubmission(
  id: string,
  note: string,
): Promise<void> {
  const admin = await requireAdminUser();
  const supabase = await createClient();

  const reason = toText(note, MAX_NOTE_LENGTH);
  if (reason.length < MIN_REJECT_NOTE_LENGTH) {
    throw new Error("Alasan penolakan wajib diisi (minimal 5 karakter).");
  }

  const { data, error } = await supabase
    .from("car_submissions")
    .update({
      status: "rejected",
      admin_note: reason,
      reviewed_by: admin.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("status", "pending")
    .select("id");

  if (error) {
    throw new Error(`Gagal menolak pengajuan: ${error.message}`);
  }

  if (!data?.length) {
    throw new Error("Pengajuan tidak ditemukan atau sudah diproses.");
  }

  revalidateSubmissionPages();
}
