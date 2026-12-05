import { notFound, redirect } from "next/navigation";
import SellCarForm from "@/components/jual-mobil/SellCarForm";
import { requireUser } from "@/lib/auth";
import { getMySubmissionById } from "@/lib/queries/submissions";
import { SELL_CAR_PATH, getSellCarEditPath } from "@/lib/routes";

export const metadata = { title: "Edit Pengajuan" };

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditSubmissionPage({ params }: PageProps) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) notFound();

  const { user } = await requireUser(getSellCarEditPath(id));

  // Hanya milik penjual ini (RLS + filter seller_id).
  const submission = await getMySubmissionById(user.id, id);
  if (!submission) notFound();

  // Hanya pengajuan yang ditolak yang boleh diedit.
  if (submission.status !== "rejected") redirect(SELL_CAR_PATH);

  return (
    <div className="space-y-6">
      <header className="border-l-4 border-accent pl-3">
        <h1 className="text-xl font-bold text-neutral-900">
          Edit Pengajuan: {submission.brand} {submission.title}
        </h1>
        <p className="mt-0.5 text-xs text-muted">
          Perbaiki data sesuai catatan admin, lalu kirim ulang untuk ditinjau.
        </p>
      </header>

      {submission.admin_note && (
        <p
          role="note"
          className="rounded-md border border-second/30 bg-second/10 p-3 text-sm text-second"
        >
          <span className="font-bold">Alasan penolakan: </span>
          {submission.admin_note}
        </p>
      )}

      <SellCarForm
        sellerId={user.id}
        defaultName={submission.seller_name}
        defaultPhone={submission.seller_phone}
        submission={submission}
      />
    </div>
  );
}
