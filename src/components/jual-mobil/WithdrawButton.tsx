"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { withdrawSubmission } from "@/lib/actions/submission";
import { getErrorMessage } from "@/lib/car-form-utils";

export default function WithdrawButton({ id }: { id: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  const handleClick = () => {
    if (!window.confirm("Batalkan pengajuan ini?")) return;

    setError("");

    startTransition(async () => {
      try {
        await withdrawSubmission(id);
        router.refresh();
      } catch (err: unknown) {
        setError(getErrorMessage(err, "Gagal membatalkan pengajuan."));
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
        {isPending ? "Membatalkan..." : "Batalkan Pengajuan"}
      </button>
      {error && (
        <p role="alert" className="text-[11px] font-semibold text-second">
          {error}
        </p>
      )}
    </div>
  );
}
