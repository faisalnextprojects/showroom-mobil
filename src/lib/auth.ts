import { cache } from "react";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { ADMIN_CARS_PATH, LOGIN_PATH, SELL_CAR_PATH } from "@/lib/routes";
import type { Profile } from "@/types/profiles";

export interface AuthContext {
  user: User;
  profile: Profile | null;
}

/** User yang sedang login (null bila belum). Di-cache per request. */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return user;
});

/** Profil (role, nama, telepon) milik user yang sedang login. */
export const getCurrentProfile = cache(async (): Promise<Profile | null> => {
  const user = await getCurrentUser();
  if (!user) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  // Jangan disamarkan jadi "bukan admin": error di sini berarti masalah
  // konfigurasi (mis. GRANT/RLS belum dijalankan), bukan role yang salah.
  if (error) throw new Error(`Gagal memuat profil: ${error.message}`);

  return data;
});

/** Untuk Server Component: arahkan ke halaman masuk jika belum login. */
export async function requireUser(nextPath: string): Promise<AuthContext> {
  const user = await getCurrentUser();

  if (!user) {
    redirect(`${LOGIN_PATH}?next=${encodeURIComponent(nextPath)}`);
  }

  return { user, profile: await getCurrentProfile() };
}

/** Untuk Server Component halaman admin. */
export async function requireAdmin(
  nextPath: string = ADMIN_CARS_PATH,
): Promise<AuthContext> {
  const user = await getCurrentUser();

  if (!user) redirect(`${LOGIN_PATH}?next=${encodeURIComponent(nextPath)}`);

  const profile = await getCurrentProfile();
  if (profile?.role !== "admin") redirect(SELL_CAR_PATH);

  return { user, profile };
}

export function getDisplayName({ user, profile }: AuthContext): string {
  const metadataName = user.user_metadata?.full_name;

  return (
    profile?.full_name ||
    (typeof metadataName === "string" ? metadataName : "") ||
    user.email ||
    "Pengguna"
  );
}
