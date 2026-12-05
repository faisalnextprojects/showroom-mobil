"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import FontAwesomeIcon from "@/components/common/FontAwesomeIcon";
import { faTrash } from "@fortawesome/free-solid-svg-icons";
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
  const label = isPending ? copy.busy : copy.label;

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
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={isPending}
        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-red-600 bg-red-600 text-white transition-opacity hover:opacity-90 focus:outline-none active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
        title={label}
        aria-label={label}
      >
        <FontAwesomeIcon icon={faTrash} className="h-3.5 w-3.5" />
      </button>

      {error && (
        <p
          role="alert"
          className="max-w-40 whitespace-normal text-right text-[11px] font-semibold text-second"
        >
          {error}
        </p>
      )}
    </div>
  );
}
