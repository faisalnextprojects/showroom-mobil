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

interface PreparedImage {
  body: Blob;
  extension: string;
  contentType: string;
}

const EMPTY_GALLERY: Gallery = {
  images: [],
  exterior_images: [],
  interior_images: [],
};

const MAX_IMAGE_DIMENSION = 1920;
const WEBP_QUALITY = 0.82;
const WEBP_TYPE = "image/webp";
const CACHE_CONTROL_ONE_YEAR = "31536000";
const SKIP_COMPRESSION_TYPES = new Set(["image/gif", "image/svg+xml"]);

function getExtension(file: File) {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  return /^[a-z0-9]{1,5}$/.test(extension) ? extension : "jpg";
}

async function prepareImage(file: File): Promise<PreparedImage> {
  const original: PreparedImage = {
    body: file,
    extension: getExtension(file),
    contentType: file.type,
  };

  if (
    SKIP_COMPRESSION_TYPES.has(file.type) ||
    typeof createImageBitmap !== "function"
  ) {
    return original;
  }

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(
      1,
      MAX_IMAGE_DIMENSION / Math.max(bitmap.width, bitmap.height),
    );
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    if (!context) {
      bitmap.close();
      return original;
    }

    context.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, WEBP_TYPE, WEBP_QUALITY),
    );

    if (!blob || blob.type !== WEBP_TYPE) return original;
    if (scale === 1 && blob.size >= file.size) return original;

    return { body: blob, extension: "webp", contentType: WEBP_TYPE };
  } catch {
    return original;
  }
}

async function uploadImage(folder: string, file: File) {
  if (!file.type.startsWith("image/")) {
    throw new Error(`"${file.name}" bukan file gambar.`);
  }

  if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) {
    throw new Error(`"${file.name}" melebihi ${MAX_IMAGE_SIZE_MB} MB.`);
  }

  const supabase = createClient();
  const { body, extension, contentType } = await prepareImage(file);
  const path = `${folder}/${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, body, {
      contentType,
      cacheControl: CACHE_CONTROL_ONE_YEAR,
    });

  if (error) throw new Error(`Upload gagal: ${error.message}`);

  return supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path).data
    .publicUrl;
}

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
