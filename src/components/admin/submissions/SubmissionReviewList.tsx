"use client";

import { useCallback, useState } from "react";
import Image from "next/image";
import StatusBadge from "@/components/submissions/StatusBadge";
import SubmissionReviewDialog from "@/components/admin/submissions/SubmissionReviewDialog";
import { formatRupiah } from "@/lib/car-form-utils";
import { formatDate, getCoverImage } from "@/lib/submissions";
import type { CarSubmissionWithCar } from "@/types/submissions";

interface SubmissionReviewListProps {
  submissions: CarSubmissionWithCar[];
}

export default function SubmissionReviewList({
  submissions,
}: SubmissionReviewListProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Ambil dari props agar dialog selalu menampilkan data terbaru setelah refresh.
  const selected = submissions.find((item) => item.id === selectedId) ?? null;
  const closeDialog = useCallback(() => setSelectedId(null), []);

  if (submissions.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-line bg-primary py-16 text-center text-sm text-muted">
        Tidak ada pengajuan pada kategori ini.
      </p>
    );
  }

  return (
    <>
      <ul className="space-y-3">
        {submissions.map((submission) => {
          const cover = getCoverImage(submission);

          return (
            <li
              key={submission.id}
              className="flex flex-col gap-4 rounded-lg border border-line bg-primary p-4 shadow-xs sm:flex-row sm:items-center"
            >
              <figure className="relative m-0 aspect-4/3 w-full shrink-0 overflow-hidden rounded-md bg-surface sm:w-40">
                {cover ? (
                  <Image
                    src={cover}
                    alt={submission.title}
                    fill
                    sizes="(max-width: 640px) 100vw, 160px"
                    className="object-cover"
                  />
                ) : (
                  <figcaption className="flex h-full items-center justify-center text-xs text-muted">
                    Tanpa foto
                  </figcaption>
                )}
              </figure>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={submission.status} />
                  <span className="text-[11px] text-muted">
                    {formatDate(submission.created_at)}
                  </span>
                </div>

                <h2 className="truncate text-base font-bold text-neutral-900">
                  {submission.brand} {submission.title}
                </h2>

                <p className="text-xs text-muted">
                  {submission.year} · {submission.transmission}
                  {submission.city ? ` · ${submission.city}` : ""}
                </p>

                <p className="text-xs text-neutral-900">
                  <span className="font-semibold">{submission.seller_name}</span>{" "}
                  <span className="text-muted">· {submission.seller_phone}</span>
                </p>
              </div>

              <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                <p className="text-lg font-bold tracking-tight text-neutral-900">
                  {formatRupiah(submission.price)}
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedId(submission.id)}
                  className="h-9 cursor-pointer rounded-md bg-accent px-4 text-xs font-bold text-neutral-900 transition-colors hover:bg-accent-dark"
                >
                  {submission.status === "pending" ? "Tinjau" : "Lihat Detail"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {selected && (
        <SubmissionReviewDialog submission={selected} onClose={closeDialog} />
      )}
    </>
  );
}
