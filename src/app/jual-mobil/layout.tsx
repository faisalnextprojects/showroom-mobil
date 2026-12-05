import SellerHeader from "@/components/jual-mobil/SellerHeader";
import { getDisplayName, requireUser } from "@/lib/auth";
import { SELL_CAR_PATH } from "@/lib/routes";

export default async function SellerLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Belum login -> /masuk?next=/jual-mobil
  const auth = await requireUser(SELL_CAR_PATH);

  return (
    <div className="min-h-screen bg-surface font-sans text-secondary antialiased">
      <SellerHeader
        name={getDisplayName(auth)}
        isAdmin={auth.profile?.role === "admin"}
      />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  );
}
