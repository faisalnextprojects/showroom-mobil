import type { UserRole } from "@/types/profiles";

export const LOGIN_PATH = "/masuk";
export const SELL_CAR_PATH = "/jual-mobil";
export const SELL_CAR_NEW_PATH = "/jual-mobil/baru";

export const getSellCarEditPath = (id: string) => `${SELL_CAR_PATH}/${id}/edit`;

export const ADMIN_CARS_PATH = "/admin/cars";
export const ADMIN_DASHBOARD_PATH = "/admin/dashboard";
export const ADMIN_SUBMISSIONS_PATH = "/admin/jual-mobil";

/** Halaman tujuan default setelah login, sesuai role. */
export function getHomePath(role: UserRole | null | undefined): string {
  return role === "admin" ? ADMIN_CARS_PATH : SELL_CAR_PATH;
}

/**
 * Hanya mengizinkan path internal supaya parameter `next`
 * tidak bisa dipakai sebagai open redirect.
 */
export function getSafeRedirect(
  next: string | null | undefined,
  fallback: string = SELL_CAR_PATH,
): string {
  if (!next) return fallback;
  if (!next.startsWith("/")) return fallback;
  if (next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
