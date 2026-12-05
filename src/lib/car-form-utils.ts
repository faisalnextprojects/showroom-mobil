import { hasTag } from "@/lib/car-details";

export const formatRupiah = (value: number) =>
  `Rp ${value.toLocaleString("id-ID")}`;

export const generateTitle = (model: string, variant: string) =>
  `${model} ${variant}`.replace(/\s+/g, " ").trim();

export const generateSlug = (text: string) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const getErrorMessage = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

export const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

export const addTag = (tags: string[], value: string, maxItems: number) =>
  hasTag(tags, value) || tags.length >= maxItems ? tags : [...tags, value];

export const removeAt = (tags: string[], index: number) =>
  tags.filter((_, i) => i !== index);
