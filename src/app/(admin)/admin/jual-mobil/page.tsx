import Link from "next/link";
import SubmissionReviewList from "@/components/admin/submissions/SubmissionReviewList";
import { requireAdmin } from "@/lib/auth";
import {
  getSubmissionCounts,
  getSubmissions,
} from "@/lib/queries/submissions";
import { ADMIN_SUBMISSIONS_PATH } from "@/lib/routes";
import {
  SUBMISSION_STATUSES,
  SUBMISSION_STATUS_LABELS,
  type SubmissionStatus,
} from "@/types/submissions";

export const metadata = { title: "Pengajuan Jual Mobil | Panel Admin" };

type Filter = SubmissionStatus | "all";

interface PageProps {
  searchParams: Promise<{ status?: string }>;
}

function parseFilter(value: string | undefined): Filter {
  if (value === "all") return "all";

  return SUBMISSION_STATUSES.find((status) => status === value) ?? "pending";
}

export default async function AdminSubmissionsPage({
  searchParams,
}: PageProps) {
  await requireAdmin();

  const filter = parseFilter((await searchParams).status);

  const [submissions, counts] = await Promise.all([
    getSubmissions(filter === "all" ? undefined : filter),
    getSubmissionCounts(),
  ]);

  const total = SUBMISSION_STATUSES.reduce(
    (sum, status) => sum + counts[status],
    0,
  );

  const tabs: { value: Filter; label: string; count: number }[] = [
    ...SUBMISSION_STATUSES.map((status) => ({
      value: status,
      label: SUBMISSION_STATUS_LABELS[status],
      count: counts[status],
    })),
    { value: "all", label: "Semua", count: total },
  ];

  return (
    <div className="space-y-6">
      <header className="border-l-4 border-accent pl-3">
        <h1 className="text-2xl font-bold tracking-tight text-black">
          Pengajuan Jual Mobil
        </h1>
        <p className="mt-0.5 text-xs text-muted">
          Tinjau unit dari penjual. Unit yang disetujui langsung tayang di
          katalog.
        </p>
      </header>

      <nav aria-label="Filter status" className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const isActive = tab.value === filter;

          return (
            <Link
              key={tab.value}
              href={`${ADMIN_SUBMISSIONS_PATH}?status=${tab.value}`}
              aria-current={isActive ? "page" : undefined}
              className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors ${
                isActive
                  ? "border-accent bg-accent text-neutral-900"
                  : "border-line bg-primary text-muted hover:border-secondary hover:text-neutral-900"
              }`}
            >
              {tab.label}
              <span className="rounded-full bg-neutral-900/10 px-1.5 text-[11px] leading-5">
                {tab.count}
              </span>
            </Link>
          );
        })}
      </nav>

      <SubmissionReviewList submissions={submissions} />
    </div>
  );
}
