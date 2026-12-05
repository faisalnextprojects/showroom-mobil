import SellCarForm from "@/components/jual-mobil/SellCarForm";
import { getDisplayName, requireUser } from "@/lib/auth";
import { SELL_CAR_NEW_PATH } from "@/lib/routes";

export const metadata = { title: "Jual Mobil Baru" };

export default async function NewSubmissionPage() {
  const auth = await requireUser(SELL_CAR_NEW_PATH);

  return (
    <div className="space-y-6">
      <header className="border-l-4 border-accent pl-3">
        <h1 className="text-xl font-bold text-neutral-900">Jual Mobil Anda</h1>
        <p className="mt-0.5 text-xs text-muted">
          Lengkapi data di bawah. Setelah dikirim, admin akan meninjau
          pengajuan Anda sebelum unit tampil di katalog.
        </p>
      </header>

      <SellCarForm
        sellerId={auth.user.id}
        defaultName={getDisplayName(auth)}
        defaultPhone={auth.profile?.phone ?? ""}
      />
    </div>
  );
}
