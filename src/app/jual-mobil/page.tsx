import Link from "next/link";
import FontAwesomeIcon from "@/components/common/FontAwesomeIcon";
import { faPlus } from "@fortawesome/free-solid-svg-icons";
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
      {terkirim && (
        <p
          role="status"
          className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-700"
        >
          Pengajuan berhasil dikirim. Admin akan meninjau dan menghubungi Anda
          lewat WhatsApp.
        </p>
      )}

      <section
        aria-label="Daftar Pengajuan Jual Mobil"
        className="overflow-hidden rounded-lg border border-neutral-200 bg-white text-neutral-900 shadow-sm"
      >
        {/* header: judul di kiri, tombol Jual Mobil Baru di kanan */}
        <header className="flex flex-col gap-4 border-b border-neutral-200 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-neutral-900">
              Pengajuan Jual Mobil Saya
            </h1>
            <p className="mt-0.5 text-xs font-medium text-neutral-500">
              Total Pengajuan:{" "}
              <span className="font-semibold text-neutral-900">
                {submissions.length}
              </span>
            </p>
            <p className="mt-0.5 text-xs font-normal text-neutral-400">
              Unit tampil di katalog setelah disetujui admin.
            </p>
          </div>

          <Link
            href={SELL_CAR_NEW_PATH}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-neutral-900 px-4 text-xs font-semibold text-white transition-opacity hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:ring-offset-2 active:scale-[0.98]"
          >
            <FontAwesomeIcon icon={faPlus} className="h-3.5 w-3.5" />
            <span>Jual Mobil Baru</span>
          </Link>
        </header>

        {/* tabel */}
        <div className="custom-scrollbar overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">
              Daftar pengajuan jual mobil saya
            </caption>

            <thead className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
              <tr>
                <th scope="col" className="px-5 py-3">
                  Unit Mobil
                </th>
                <th scope="col" className="px-5 py-3">
                  Status
                </th>
                <th scope="col" className="px-5 py-3">
                  Aksi
                </th>
                <th scope="col" className="px-5 py-3">
                  Spesifikasi
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-neutral-200 text-sm font-normal text-neutral-800">
              {submissions.length > 0 ? (
                submissions.map((submission) => (
                  <SubmissionCard key={submission.id} submission={submission} />
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="px-5 py-12 text-center">
                    <p className="text-base font-bold text-neutral-900">
                      Belum ada pengajuan
                    </p>
                    <p className="mx-auto mt-1 max-w-sm text-xs font-normal text-neutral-500">
                      Isi data mobil Anda, unggah foto, lalu kirim. Admin akan
                      memeriksanya sebelum ditayangkan.
                    </p>
                    <Link
                      href={SELL_CAR_NEW_PATH}
                      className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-md bg-neutral-900 px-4 text-xs font-semibold text-white transition-opacity hover:opacity-90 active:scale-[0.98]"
                    >
                      <FontAwesomeIcon icon={faPlus} className="h-3.5 w-3.5" />
                      <span>Mulai Jual Mobil</span>
                    </Link>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
