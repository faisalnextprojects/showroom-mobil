import { revalidatePath, updateTag } from "next/cache";

/**
 * Menyegarkan cache halaman katalog setelah data mobil berubah.
 * Hanya boleh dipanggil dari Server Action (batasan `updateTag`).
 */
export function revalidateCarPages(slugs: (string | null | undefined)[] = []) {
  updateTag("cars");

  revalidatePath("/admin/cars");
  revalidatePath("/cars");
  revalidatePath("/cars/[slug]", "page");
  revalidatePath("/");

  for (const slug of new Set(slugs.filter(Boolean))) {
    revalidatePath(`/cars/${slug}`);
  }
}
