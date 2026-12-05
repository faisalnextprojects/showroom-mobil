import Image from "next/image";
import Link from "next/link";
import StatusBadge from "@/components/submissions/StatusBadge";
import DeleteSubmissionButton from "@/components/jual-mobil/DeleteSubmissionButton";
import { getSellCarEditPath } from "@/lib/routes";
import { formatRupiah } from "@/lib/car-form-utils";
import { formatDate, getCoverImage } from "@/lib/submissions";
import type { CarSubmissionWithCar } from "@/types/submissions";

export default function SubmissionCard({
  submission,
}: {
  submission: CarSubmissionWithCar;
}) {
  const cover = getCoverImage(submission);
  const { status, car } = submission;

  return (
    <li className="flex flex-col gap-4 rounded-lg border border-line bg-primary p-4 shadow-xs sm:flex-row">
      <figure className="relative m-0 aspect-4/3 w-full shrink-0 overflow-hidden rounded-md bg-surface sm:w-48">
        {cover ? (
          <Image
            src={cover}
            alt={submission.title}
            fill
            sizes="(max-width: 640px) 100vw, 192px"
            className="object-cover"
          />
        ) : (
          <figcaption className="flex h-full items-center justify-center text-xs text-muted">
            Tanpa foto
          </figcaption>
        )}
      </figure>

      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={status} />
          <span className="text-[11px] text-muted">
            Diajukan {formatDate(submission.created_at)}
          </span>
        </div>

        <h2 className="truncate text-base font-bold text-neutral-900">
          {submission.brand} {submission.title}
        </h2>

        <p className="text-xs text-muted">
          {submission.year} · {submission.mileage?.toLocaleString("id-ID") ?? 0}{" "}
          km · {submission.transmission}
          {submission.city ? ` · ${submission.city}` : ""}
        </p>

        <p className="text-lg font-bold tracking-tight text-neutral-900">
          {formatRupiah(submission.price)}
        </p>

        {submission.admin_note && (
          <p
            className={`rounded-md border p-3 text-xs ${
              status === "rejected"
                ? "border-second/30 bg-second/10 text-second"
                : "border-line bg-surface text-neutral-900"
            }`}
          >
            <span className="font-bold">Catatan admin: </span>
            {submission.admin_note}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {status === "rejected" && (
            <Link
              href={getSellCarEditPath(submission.id)}
              className="rounded-md bg-accent px-3 py-1.5 text-xs font-bold text-neutral-900 transition-colors hover:bg-accent-dark"
            >
              Edit &amp; Ajukan Ulang
            </Link>
          )}

          {status !== "approved" && (
            <DeleteSubmissionButton id={submission.id} status={status} />
          )}

          {status === "approved" && car && (
            <Link
              href={`/cars/${car.slug}`}
              className="rounded-md bg-accent px-3 py-1.5 text-xs font-bold text-neutral-900 transition-colors hover:bg-accent-dark"
            >
              Lihat di Katalog
            </Link>
          )}
        </div>
      </div>
    </li>
  );
}
