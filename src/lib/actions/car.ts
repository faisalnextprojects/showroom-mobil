"use server";

import { createClient } from "@/lib/supabase/server";
import { createClient as createPublicClient } from "@supabase/supabase-js";
import { revalidatePath, updateTag, unstable_cache } from "next/cache";
import type {
  ConditionType,
  TransmissionType,
  FuelType,
  CarStatus,
} from "@/types/cars";
import type { Database } from "@/types/database";
import {
  DEALER_OWNER_COUNT,
  MAX_DOCUMENTS,
  MAX_DOCUMENT_LENGTH,
  MAX_FEATURES,
  MAX_FEATURE_LENGTH,
  hasTag,
  normalizeTag,
} from "@/lib/car-details";

interface CarDetailColumns {
  owner_count?: number | null;
  plate_code?: string | null;
  city?: string | null;
  seats?: number | null;
  engine_cc?: number | null;
  features?: string[] | null;
  documents?: string[] | null;
}

type CarRow = Database["public"]["Tables"]["cars"]["Row"];
type CarInsert = Database["public"]["Tables"]["cars"]["Insert"];
type CarUpdate = Database["public"]["Tables"]["cars"]["Update"];

const MAX_OWNER_COUNT = 4;
const MAX_SEATS = 60;
const MAX_ENGINE_CC = 20000;
const MAX_CITY_LENGTH = 60;

const getAnonSupabase = () =>
  createPublicClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );

export interface CreateCarInput extends CarDetailColumns {
  title: string;
  brand: string;
  model: string;
  variant?: string;
  year: number;
  mileage?: number;
  condition?: ConditionType;
  transmission: TransmissionType;
  fuel_type: FuelType;
  price: number;
  discount_price?: number;
  description?: string;
  status?: CarStatus;
  images?: string[];
  exterior_images?: string[];
  interior_images?: string[];
  image_url?: string;
  slug: string;
  views?: number;
}

export type UpdateCarInput = Partial<CreateCarInput>;

function toBoundedInt(
  value: number | null | undefined,
  min: number,
  max: number,
) {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  const rounded = Math.round(value);
  return rounded >= min && rounded <= max ? rounded : null;
}

function toOwnerCount(value: number | null | undefined) {
  return toBoundedInt(value, DEALER_OWNER_COUNT, MAX_OWNER_COUNT);
}

function toSeats(value: number | null | undefined) {
  return toBoundedInt(value, 1, MAX_SEATS);
}

function toEngineCc(value: number | null | undefined) {
  return toBoundedInt(value, 1, MAX_ENGINE_CC);
}

function toPlateCode(value: string | null | undefined) {
  const code = value?.trim().toUpperCase();
  return code && /^[A-Z]{1,2}$/.test(code) ? code : null;
}

function toCity(value: string | null | undefined) {
  const city = value?.replace(/\s+/g, " ").trim().slice(0, MAX_CITY_LENGTH);
  return city || null;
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

const toFeatures = (value: string[] | null | undefined) =>
  toTags(value, MAX_FEATURES, MAX_FEATURE_LENGTH);

const toDocuments = (value: string[] | null | undefined) =>
  toTags(value, MAX_DOCUMENTS, MAX_DOCUMENT_LENGTH);

function revalidateCarPages(slugs: (string | null | undefined)[] = []) {
  updateTag("cars");

  revalidatePath("/admin/cars");
  revalidatePath("/cars");
  revalidatePath("/cars/[slug]", "page");
  revalidatePath("/");

  for (const slug of new Set(slugs.filter(Boolean))) {
    revalidatePath(`/cars/${slug}`);
  }
}

export async function createCar(data: CreateCarInput): Promise<void> {
  const supabase = await createClient();

  const payload: CarInsert = {
    title: data.title,
    brand: data.brand,
    model: data.model,
    variant: data.variant ?? "",
    year: data.year,
    mileage: data.mileage ?? null,
    condition: data.condition ?? "Used",
    transmission: data.transmission,
    fuel_type: data.fuel_type,
    owner_count: toOwnerCount(data.owner_count),
    plate_code: toPlateCode(data.plate_code),
    city: toCity(data.city),
    seats: toSeats(data.seats),
    engine_cc: toEngineCc(data.engine_cc),
    features: toFeatures(data.features),
    documents: toDocuments(data.documents),
    price: data.price,
    discount_price: data.discount_price ?? null,
    description: data.description ?? null,
    status: data.status ?? "available",
    images: data.images ?? null,
    exterior_images: data.exterior_images ?? null,
    interior_images: data.interior_images ?? null,
    image_url: data.image_url ?? (data.images?.[0] || null),
    slug: data.slug,
    views: data.views ?? 0,
  };

  const { error } = await supabase.from("cars").insert(payload);

  if (error) {
    throw new Error(`Gagal menyimpan data unit: ${error.message}`);
  }

  revalidateCarPages([data.slug]);
}

export async function updateCar(
  id: string,
  data: UpdateCarInput,
): Promise<void> {
  const supabase = await createClient();

  const payload: CarUpdate = {
    ...(data.title !== undefined && { title: data.title }),
    ...(data.brand !== undefined && { brand: data.brand }),
    ...(data.model !== undefined && { model: data.model }),
    ...(data.variant !== undefined && { variant: data.variant }),
    ...(data.year !== undefined && { year: data.year }),
    ...(data.mileage !== undefined && { mileage: data.mileage ?? null }),
    ...(data.condition !== undefined && { condition: data.condition }),
    ...(data.transmission !== undefined && { transmission: data.transmission }),
    ...(data.fuel_type !== undefined && { fuel_type: data.fuel_type }),
    ...(data.owner_count !== undefined && {
      owner_count: toOwnerCount(data.owner_count),
    }),
    ...(data.plate_code !== undefined && {
      plate_code: toPlateCode(data.plate_code),
    }),
    ...(data.city !== undefined && { city: toCity(data.city) }),
    ...(data.seats !== undefined && { seats: toSeats(data.seats) }),
    ...(data.engine_cc !== undefined && {
      engine_cc: toEngineCc(data.engine_cc),
    }),
    ...(data.features !== undefined && {
      features: toFeatures(data.features),
    }),
    ...(data.documents !== undefined && {
      documents: toDocuments(data.documents),
    }),
    ...(data.price !== undefined && { price: data.price }),
    ...(data.discount_price !== undefined && {
      discount_price: data.discount_price,
    }),
    ...(data.description !== undefined && { description: data.description }),
    ...(data.status !== undefined && { status: data.status }),
    ...(data.images !== undefined && { images: data.images }),
    ...(data.exterior_images !== undefined && {
      exterior_images: data.exterior_images,
    }),
    ...(data.interior_images !== undefined && {
      interior_images: data.interior_images,
    }),
    ...(data.image_url !== undefined && { image_url: data.image_url }),
    ...(data.slug !== undefined && { slug: data.slug }),
    ...(data.views !== undefined && { views: data.views }),
  };

  const { data: updated, error } = await supabase
    .from("cars")
    .update(payload)
    .eq("id", id)
    .select("id, slug")
    .maybeSingle();

  if (error) {
    throw new Error(`Gagal memperbarui data unit: ${error.message}`);
  }

  if (!updated) {
    throw new Error(
      "Data unit tidak berubah. Pastikan unit masih ada dan akun Anda punya izin mengubah tabel cars.",
    );
  }

  revalidateCarPages([updated.slug, data.slug, id]);
}

export async function updateCarStatus(
  id: string,
  status: CarStatus,
): Promise<void> {
  const supabase = await createClient();

  const { error } = await supabase.from("cars").update({ status }).eq("id", id);

  if (error) {
    throw new Error(`Gagal memperbarui status unit: ${error.message}`);
  }

  revalidateCarPages();
}

export async function deleteCar(id: string): Promise<void> {
  const supabase = await createClient();

  const { error } = await supabase.from("cars").delete().eq("id", id);

  if (error) {
    throw new Error(`Gagal menghapus unit: ${error.message}`);
  }

  revalidateCarPages();
}

export async function incrementCarViews(carId: string): Promise<void> {
  const supabase = getAnonSupabase();

  const { error: rpcError } = await supabase.rpc("increment_car_views", {
    car_id: carId,
  });

  if (rpcError) {
    const { data } = await supabase
      .from("cars")
      .select("views")
      .eq("id", carId)
      .single();

    const currentViews = data?.views ?? 0;

    await supabase
      .from("cars")
      .update({ views: currentViews + 1 })
      .eq("id", carId);
  }
}

export const getTrendingCars = unstable_cache(
  async (limit = 6): Promise<CarRow[]> => {
    const supabase = getAnonSupabase();

    const { data, error } = await supabase
      .from("cars")
      .select("*")
      .in("status", ["available", "booked"])
      .order("views", { ascending: false })
      .limit(limit);

    if (error) {
      console.error("Gagal mengambil data mobil trending:", error.message);
      return [];
    }

    return data ?? [];
  },
  ["trending-cars"],
  { revalidate: 600, tags: ["cars"] },
);

export async function searchCars(query: string, limit = 5): Promise<CarRow[]> {
  if (!query || query.trim().length === 0) return [];

  const supabase = getAnonSupabase();
  const searchPattern = `%${query.trim()}%`;

  const { data, error } = await supabase
    .from("cars")
    .select("*")
    .or(
      `title.ilike.${searchPattern},brand.ilike.${searchPattern},model.ilike.${searchPattern}`,
    )
    .in("status", ["available", "booked"])
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("Gagal melakukan pencarian mobil:", error.message);
    return [];
  }

  return data ?? [];
}
