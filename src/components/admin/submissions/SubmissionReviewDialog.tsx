"use client";

import { useEffect, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import StatusBadge from "@/components/submissions/StatusBadge";
import {
  approveSubmission,
  rejectSubmission,
} from "@/lib/actions/submission";
import { formatRupiah, getErrorMessage } from "@/lib/car-form-utils";
import { OWNER_OPTIONS } from "@/lib/car-details";
import {
  SUBMISSIONS_CHANGED_EVENT,
  formatDate,
  toWhatsAppNumber,
} from "@/lib/submissions";
import { FUEL_LABELS } from "@/types/cars";
import type { CarSubmissionWithCar } from "@/types/submissions";

interface SubmissionReviewDialogProps {
  submission: CarSubmissionWithCar;
  onClose: () => void;
}

const MIN_REJECT_NOTE_LENGTH = 5;

function Spec({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="rounded-md border border-line bg-surface px-3 py-2">
      <dt className="text-[11px] font-semibold text-muted">{label}</dt>
      <dd className="text-sm font-semibold text-neutral-900">{value || "-"}</dd>
    </div>
  );
}

function Chips({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;

  return (
    <section>
      <h3 className="mb-2 text-xs font-bold text-neutral-900">{title}</h3>
      <ul className="flex flex-wrap gap-1.5">
        {items.map((item) => (
          <li
            key={item}
            className="rounded-md border border-line bg-surface px-2.5 py-1 text-xs font-semibold text-neutral-900"
          >
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

function PhotoGroup({ title, urls }: { title: string; urls: string[] }) {
  if (urls.length === 0) return null;

  return (
    <section>
      <h3 className="mb-2 text-xs font-bold text-neutral-900">
        {title} <span className="font-semibold text-muted">({urls.length})</span>
      </h3>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {urls.map((url, index) => (
          <li key={url}>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="relative block aspect-4/3 overflow-hidden rounded-md border border-line bg-surface"
            >
              <Image
                src={url}
                alt={`${title} ${index + 1}`}
                fill
                sizes="160px"
                className="object-cover transition-transform duration-300 hover:scale-105"
              />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function SubmissionReviewDialog({
  submission,
  onClose,
}: SubmissionReviewDialogProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [note, setNote] = useState(submission.admin_note ?? "");
  const [error, setError] = useState("");

  const isPendingReview = submission.status === "pending";
  const ownerLabel = OWNER_OPTIONS.find(
    (option) => Number(option.value) === submission.owner_count,
  )?.label;

  // Kunci scroll halaman + tutup dengan Escape
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const review = (decision: "approve" | "reject") => {
    if (decision === "reject" && note.trim().length < MIN_REJECT_NOTE_LENGTH) {
      setError("Isi alasan penolakan (minimal 5 karakter) agar penjual tahu.");
      return;
    }

    setError("");

    startTransition(async () => {
      try {
        if (decision === "approve") {
          await approveSubmission(submission.id, note);
        } else {
          await rejectSubmission(submission.id, note);
        }

        window.dispatchEvent(new Event(SUBMISSIONS_CHANGED_EVENT));
        router.refresh();
        onClose();
      } catch (err: unknown) {
        setError(getErrorMessage(err, "Gagal memproses pengajuan."));
      }
    });
  };

  return (
    <dialog
      open
      aria-modal="true"
      aria-labelledby="review-title"
      className="fixed inset-0 z-[100] m-0 flex h-full max-h-none w-full max-w-none overflow-y-auto border-0 bg-black/60 p-4 backdrop-blur-xs"
    >
      <div className="relative m-auto w-full max-w-3xl overflow-hidden rounded-lg border border-line bg-primary shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="min-w-0 space-y-1">
            <StatusBadge status={submission.status} />
            <h2
              id="review-title"
              className="truncate text-lg font-bold text-neutral-900"
            >
              {submission.brand} {submission.title}
            </h2>
            <p className="text-xs text-muted">
              Diajukan {formatDate(submission.created_at)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="cursor-pointer rounded-md border border-line px-3 py-1.5 text-xs font-semibold text-neutral-900 transition-colors hover:border-secondary"
          >
            Tutup
          </button>
        </header>

        <div className="space-y-6 p-5">
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-surface p-4">
            <div>
              <p className="text-[11px] font-semibold text-muted">Penjual</p>
              <p className="text-sm font-bold text-neutral-900">
                {submission.seller_name}
              </p>
              <p className="text-xs text-muted">{submission.seller_phone}</p>
            </div>

            <a
              href={`https://wa.me/${toWhatsAppNumber(submission.seller_phone)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md bg-accent px-4 py-2 text-xs font-bold text-neutral-900 transition-colors hover:bg-accent-dark"
            >
              Hubungi via WhatsApp
            </a>
          </section>

          <p className="text-2xl font-bold tracking-tight text-neutral-900">
            {formatRupiah(submission.price)}
            <span className="ml-2 text-xs font-semibold text-muted">
              harga yang diminta
            </span>
          </p>

          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Spec label="Tahun" value={String(submission.year)} />
            <Spec
              label="Kilometer"
              value={
                submission.mileage !== null
                  ? `${submission.mileage.toLocaleString("id-ID")} km`
                  : null
              }
            />
            <Spec label="Transmisi" value={submission.transmission} />
            <Spec
              label="Bahan Bakar"
              value={FUEL_LABELS[submission.fuel_type] ?? submission.fuel_type}
            />
            <Spec
              label="Mesin"
              value={submission.engine_cc ? `${submission.engine_cc} cc` : null}
            />
            <Spec
              label="Kursi"
              value={submission.seats ? `${submission.seats} kursi` : null}
            />
            <Spec label="Pemilik" value={ownerLabel ?? null} />
            <Spec label="Plat Nomor" value={submission.plate_code} />
            <Spec label="Kota" value={submission.city} />
          </dl>

          <PhotoGroup title="Foto Utama" urls={submission.images} />
          <PhotoGroup title="Eksterior" urls={submission.exterior_images} />
          <PhotoGroup title="Interior" urls={submission.interior_images} />

          <Chips title="Kelengkapan Dokumen" items={submission.documents} />
          <Chips title="Fitur Unggulan" items={submission.features} />

          {submission.description && (
            <section>
              <h3 className="mb-2 text-xs font-bold text-neutral-900">
                Deskripsi
              </h3>
              <p className="whitespace-pre-line rounded-md border border-line bg-surface p-3 text-sm text-neutral-900">
                {submission.description}
              </p>
            </section>
          )}
        </div>

        <footer className="space-y-3 border-t border-line bg-surface p-5">
          {isPendingReview ? (
            <>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-neutral-900">
                  Catatan untuk penjual{" "}
                  <span className="font-normal text-muted">
                    (wajib jika menolak)
                  </span>
                </span>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={2}
                  maxLength={500}
                  placeholder="Contoh: Foto kurang jelas, mohon unggah ulang tampak depan."
                  className="w-full rounded-md border border-line bg-primary px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-muted focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/15"
                />
              </label>

              {error && (
                <p
                  role="alert"
                  className="rounded-md border border-second/30 bg-second/10 p-3 text-xs font-semibold text-second"
                >
                  {error}
                </p>
              )}

              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => review("reject")}
                  disabled={isPending}
                  className="h-10 cursor-pointer rounded-md bg-second px-5 text-sm font-bold text-primary transition-all hover:brightness-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isPending ? "Memproses..." : "Tolak"}
                </button>
                <button
                  type="button"
                  onClick={() => review("approve")}
                  disabled={isPending}
                  className="h-10 cursor-pointer rounded-md bg-accent px-5 text-sm font-bold text-neutral-900 transition-colors hover:bg-accent-dark disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isPending ? "Memproses..." : "Setujui & Tayangkan"}
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-2 text-sm">
              {submission.admin_note && (
                <p className="text-neutral-900">
                  <span className="font-bold">Catatan admin: </span>
                  {submission.admin_note}
                </p>
              )}
              {submission.reviewed_at && (
                <p className="text-xs text-muted">
                  Diproses {formatDate(submission.reviewed_at)}
                </p>
              )}
              {submission.status === "approved" && submission.car && (
                <Link
                  href={`/cars/${submission.car.slug}`}
                  className="inline-block rounded-md bg-accent px-4 py-2 text-xs font-bold text-neutral-900 transition-colors hover:bg-accent-dark"
                >
                  Lihat di Katalog
                </Link>
              )}
            </div>
          )}
        </footer>
      </div>
    </dialog>
  );
}
