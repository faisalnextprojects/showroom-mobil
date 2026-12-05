import Image from "next/image";
import Link from "next/link";
import FontAwesomeIcon from "@/components/common/FontAwesomeIcon";
import { faCar, faEye, faPenToSquare } from "@fortawesome/free-solid-svg-icons";
import StatusBadge from "@/components/submissions/StatusBadge";
import DeleteSubmissionButton from "@/components/jual-mobil/DeleteSubmissionButton";
import { getSellCarEditPath } from "@/lib/routes";
import { formatDate, getCoverImage } from "@/lib/submissions";
import { formatEngine, formatOwner, formatSeats } from "@/lib/car-details";
import { CONDITION_LABELS, FUEL_LABELS } from "@/types/cars";
import type { CarSubmissionWithCar } from "@/types/submissions";

interface SpecItem {
  label: string;
  value: string | number | null | undefined;
}

const ICON_BUTTON_CLASS =
  "inline-flex h-8 w-8 items-center justify-center rounded-md border border-neutral-200 bg-white text-neutral-600 transition-all hover:bg-neutral-50 hover:text-neutral-900 focus:outline-none";

export default function SubmissionCard({
  submission,
}: {
  submission: CarSubmissionWithCar;
}) {
  const cover = getCoverImage(submission);
  const { status, car } = submission;
  const displayTitle = `${submission.brand} ${submission.title}`;

  const mileageLabel = submission.mileage
    ? `${Number(submission.mileage).toLocaleString("id-ID")} km`
    : "-";

  const specs: SpecItem[] = [
    { label: "Merek", value: submission.brand },
    { label: "Model", value: submission.model },
    { label: "Tipe", value: submission.variant },
    {
      label: "Kondisi",
      value: CONDITION_LABELS[submission.condition] ?? submission.condition,
    },
    { label: "Tahun", value: submission.year },
    { label: "Jarak Tempuh", value: mileageLabel },
    { label: "Transmisi", value: submission.transmission },
    {
      label: "Bahan Bakar",
      value: FUEL_LABELS[submission.fuel_type] ?? submission.fuel_type,
    },
    { label: "Kapasitas Mesin", value: formatEngine(submission.engine_cc) },
    { label: "Jumlah Kursi", value: formatSeats(submission.seats) },
    { label: "Pemilik", value: formatOwner(submission.owner_count) },
    { label: "Plat Nomor", value: submission.plate_code?.toUpperCase() },
    { label: "Kota", value: submission.city },
  ];

  return (
    <tr className="transition-colors hover:bg-neutral-50/50">
      {/* unit mobil */}
      <td className="max-w-xs px-5 py-3.5 align-top">
        <div className="flex items-center gap-3">
          <figure className="relative m-0 h-12 w-16 shrink-0 overflow-hidden rounded border border-neutral-200 bg-neutral-100">
            {cover ? (
              <Image
                src={cover}
                alt={submission.title}
                fill
                sizes="64px"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-neutral-400">
                <FontAwesomeIcon icon={faCar} className="h-4 w-4" />
              </div>
            )}
          </figure>

          <div className="flex min-w-0 flex-col justify-center">
            <p className="line-clamp-2 text-sm font-semibold leading-snug text-neutral-900">
              {displayTitle}
            </p>
            <span className="mt-0.5 truncate text-[11px] font-normal text-neutral-400">
              Diajukan {formatDate(submission.created_at)}
            </span>
          </div>
        </div>

        {submission.admin_note && (
          <p
            className={`mt-2 rounded-md border p-2 text-[11px] leading-snug ${
              status === "rejected"
                ? "border-second/30 bg-second/10 text-second"
                : "border-line bg-surface text-neutral-900"
            }`}
          >
            <span className="font-bold">Catatan penolakan: </span>
            {submission.admin_note}
          </p>
        )}
      </td>

      {/* status */}
      <td className="whitespace-nowrap px-5 py-3.5 align-top">
        <StatusBadge status={status} />
      </td>

      {/* aksi */}
      <td className="whitespace-nowrap px-5 py-3.5 align-top">
        <div className="inline-flex items-start justify-start gap-1.5">
          {status === "rejected" && (
            <Link
              href={getSellCarEditPath(submission.id)}
              className={ICON_BUTTON_CLASS}
              title="Edit & Ajukan Ulang"
              aria-label={`Edit dan ajukan ulang ${displayTitle}`}
            >
              <FontAwesomeIcon icon={faPenToSquare} className="h-3.5 w-3.5" />
            </Link>
          )}

          {status === "approved" && car && (
            <Link
              href={`/cars/${car.slug}`}
              className={ICON_BUTTON_CLASS}
              title="Lihat di Katalog"
              aria-label={`Lihat ${displayTitle} di katalog`}
            >
              <FontAwesomeIcon icon={faEye} className="h-3.5 w-3.5" />
            </Link>
          )}

          {status !== "approved" && (
            <DeleteSubmissionButton id={submission.id} status={status} />
          )}
        </div>
      </td>

      {/* spesifikasi (paling kanan, tersusun ke bawah) */}
      <td className="min-w-64 px-5 py-3.5 align-top">
        <dl>
          {specs.map(({ label, value }) => (
            <div
              key={label}
              className="flex items-center justify-between gap-4 border-b border-neutral-100 py-1.5 last:border-b-0"
            >
              <dt className="text-[10px] font-bold uppercase tracking-wide text-neutral-400">
                {label}
              </dt>
              <dd className="text-right text-xs font-medium capitalize text-neutral-800">
                {value || "-"}
              </dd>
            </div>
          ))}
        </dl>
      </td>
    </tr>
  );
}
