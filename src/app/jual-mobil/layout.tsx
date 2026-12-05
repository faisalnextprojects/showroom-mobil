import SellerHeader from "@/components/jual-mobil/SellerHeader";
import { getDisplayName, requireUser } from "@/lib/auth";
import { SELL_CAR_PATH } from "@/lib/routes";

export default async function SellerLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const auth = await requireUser(SELL_CAR_PATH);

  return (
    <div className="flex min-h-screen bg-surface font-sans text-secondary antialiased">
      <SellerHeader
        name={getDisplayName(auth)}
        isAdmin={auth.profile?.role === "admin"}
      />

      <main className="mx-auto min-w-0 max-w-6xl flex-1 p-4 md:p-8">
        {children}
      </main>
    </div>
  );
}