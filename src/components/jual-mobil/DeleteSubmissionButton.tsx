"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteSubmission } from "@/lib/actions/submission";
import { getErrorMessage } from "@/lib/car-form-utils";

interface DeleteSubmissionButtonProps {
  id: string;
  /** pending = dibatalkan, rejected = dihapus */
  status: "pending" | "rejected";
}

const COPY = {
  pending: {
    label: "Batalkan Pengajuan",
    busy: "Membatalkan...",
    confirm: "Batalkan pengajuan ini?",
    fallback: "Gagal membatalkan pengajuan.",
  },
  rejected: {
    label: "Hapus",
    busy: "Menghapus...",
    confirm: "Hapus pengajuan ini secara permanen?",
    fallback: "Gagal menghapus pengajuan.",
  },
} as const;

export default function DeleteSubmissionButton({
  id,
  status,
}: DeleteSubmissionButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  const copy = COPY[status];

  const handleClick = () => {
    if (!window.confirm(copy.confirm)) return;

    setError("");

    startTransition(async () => {
      try {
        await deleteSubmission(id);
        router.refresh();
      } catch (err: unknown) {
        setError(getErrorMessage(err, copy.fallback));
      }
    });
  };

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={isPending}
        className="cursor-pointer rounded-md border border-line bg-primary px-3 py-1.5 text-xs font-semibold text-neutral-900 transition-colors hover:border-second hover:text-second disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPending ? copy.busy : copy.label}
      </button>
      {error && (
        <p role="alert" className="text-[11px] font-semibold text-second">
          {error}
        </p>
      )}
    </div>
  );
}
