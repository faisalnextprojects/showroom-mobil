import Link from "next/link";
import SubmissionCard from "@/components/jual-mobil/SubmissionCard";
import { requireUser } from "@/lib/auth";
import { getMySubmissions } from "@/lib/queries/submissions";
import { SELL_CAR_NEW_PATH, SELL_CAR_PATH } from "@/lib/routes";

export const metadata = { title: "Pengajuan Jual Mobil Saya" };

interface PageProps {
  searchParams: Promise<{ terkirim?: string }>;
}

export default async function SellerSubmissionsPage({
  searchParams,
}: PageProps) {
  const { terkirim } = await searchParams;
  const { user } = await requireUser(SELL_CAR_PATH);
  const submissions = await getMySubmissions(user.id);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="border-l-4 border-accent pl-3">
          <h1 className="text-xl font-bold text-neutral-900">
            Pengajuan Jual Mobil Saya
          </h1>
          <p className="mt-0.5 text-xs text-muted">
            Unit tampil di katalog setelah disetujui admin.
          </p>
        </div>

        <Link
          href={SELL_CAR_NEW_PATH}
          className="inline-flex h-10 items-center rounded-md bg-accent px-5 text-sm font-bold text-neutral-900 transition-colors hover:bg-accent-dark"
        >
          + Jual Mobil Baru
        </Link>
      </header>

      {terkirim && (
        <p
          role="status"
          className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-700"
        >
          Pengajuan berhasil dikirim. Admin akan meninjau dan menghubungi Anda
          lewat WhatsApp.
        </p>
      )}

      {submissions.length > 0 ? (
        <ul className="space-y-4">
          {submissions.map((submission) => (
            <SubmissionCard key={submission.id} submission={submission} />
          ))}
        </ul>
      ) : (
        <section className="rounded-lg border border-dashed border-line bg-primary px-6 py-16 text-center">
          <h2 className="text-base font-bold text-neutral-900">
            Belum ada pengajuan
          </h2>
          <p className="mx-auto mt-1 max-w-sm text-xs text-muted">
            Isi data mobil Anda, unggah foto, lalu kirim. Admin akan
            memeriksanya sebelum ditayangkan.
          </p>
          <Link
            href={SELL_CAR_NEW_PATH}
            className="mt-5 inline-flex h-10 items-center rounded-md bg-accent px-5 text-sm font-bold text-neutral-900 transition-colors hover:bg-accent-dark"
          >
            Mulai Jual Mobil
          </Link>
        </section>
      )}
    </div>
  );
}
