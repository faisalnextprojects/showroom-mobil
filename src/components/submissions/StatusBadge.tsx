import {
  SUBMISSION_STATUS_LABELS,
  type SubmissionStatus,
} from "@/types/submissions";

const STATUS_CLASS: Record<SubmissionStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  approved: "bg-emerald-100 text-emerald-800",
  rejected: "bg-red-100 text-red-700",
};

export default function StatusBadge({ status }: { status: SubmissionStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS_CLASS[status]}`}
    >
      {SUBMISSION_STATUS_LABELS[status]}
    </span>
  );
}
