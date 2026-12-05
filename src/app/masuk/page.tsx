import { redirect } from "next/navigation";
import AuthForm from "@/components/jual-mobil/AuthForm";
import { getCurrentProfile, getCurrentUser } from "@/lib/auth";
import { getHomePath, getSafeRedirect } from "@/lib/routes";

export const metadata = { title: "Masuk atau Daftar" };

interface PageProps {
  searchParams: Promise<{ next?: string; mode?: string }>;
}

export default async function LoginPage({ searchParams }: PageProps) {
  const { next, mode } = await searchParams;

  // `null` = tidak ada tujuan khusus, pakai halaman default sesuai role.
  const redirectTo = next ? getSafeRedirect(next) : null;

  if (await getCurrentUser()) {
    // Tujuan sudah diketahui: tidak perlu query profil sama sekali.
    if (redirectTo) redirect(redirectTo);

    const profile = await getCurrentProfile();
    redirect(getHomePath(profile?.role));
  }

  return (
    <AuthForm
      initialMode={mode === "daftar" ? "register" : "login"}
      redirectTo={redirectTo}
    />
  );
}
