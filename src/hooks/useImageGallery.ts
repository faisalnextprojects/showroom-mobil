"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getErrorMessage } from "@/lib/car-form-utils";
import {
  MAX_IMAGES_PER_CATEGORY,
  MAX_IMAGE_SIZE_MB,
  STORAGE_BUCKET,
} from "@/lib/submissions";

export type ImageCategory = "images" | "exterior_images" | "interior_images";

export type Gallery = Record<ImageCategory, string[]>;

const EMPTY_GALLERY: Gallery = {
  images: [],
  exterior_images: [],
  interior_images: [],
};

function getExtension(file: File) {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  return /^[a-z0-9]{1,5}$/.test(extension) ? extension : "jpg";
}

async function uploadImage(folder: string, file: File) {
  if (!file.type.startsWith("image/")) {
    throw new Error(`"${file.name}" bukan file gambar.`);
  }

  if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) {
    throw new Error(`"${file.name}" melebihi ${MAX_IMAGE_SIZE_MB} MB.`);
  }

  const supabase = createClient();
  const path = `${folder}/${crypto.randomUUID()}.${getExtension(file)}`;

  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, file);

  if (error) throw new Error(`Upload gagal: ${error.message}`);

  return supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path).data
    .publicUrl;
}

/**
 * Mengelola tiga kategori foto (utama, eksterior, interior):
 * unggah ke Supabase Storage di `folder`, hapus, dan status loading/error.
 * `initial` mengisi foto awal saat mengedit pengajuan.
 */
export function useImageGallery(folder: string, initial?: Partial<Gallery>) {
  const [gallery, setGallery] = useState<Gallery>({
    ...EMPTY_GALLERY,
    ...initial,
  });
  const [uploadingCategory, setUploadingCategory] =
    useState<ImageCategory | null>(null);
  const [error, setError] = useState("");

  const upload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    category: ImageCategory,
  ) => {
    const input = e.target;
    const files = Array.from(input.files ?? []);
    if (files.length === 0) return;

    setError("");

    if (gallery[category].length + files.length > MAX_IMAGES_PER_CATEGORY) {
      setError(`Maksimal ${MAX_IMAGES_PER_CATEGORY} foto per kategori.`);
      input.value = "";
      return;
    }

    setUploadingCategory(category);

    try {
      const urls: string[] = [];
      for (const file of files) urls.push(await uploadImage(folder, file));

      setGallery((prev) => ({
        ...prev,
        [category]: [...prev[category], ...urls],
      }));
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Gagal mengunggah foto."));
    } finally {
      setUploadingCategory(null);
      input.value = "";
    }
  };

  const remove = (category: ImageCategory, index: number) => {
    setGallery((prev) => ({
      ...prev,
      [category]: prev[category].filter((_, i) => i !== index),
    }));
  };

  const coverImage =
    gallery.images[0] ??
    gallery.exterior_images[0] ??
    gallery.interior_images[0] ??
    "";

  return { gallery, uploadingCategory, error, upload, remove, coverImage };
}
