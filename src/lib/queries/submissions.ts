import { createClient } from "@/lib/supabase/server";
import {
  SUBMISSION_STATUSES,
  type CarSubmission,
  type CarSubmissionWithCar,
  type SubmissionStatus,
} from "@/types/submissions";

const SUBMISSION_SELECT = "*, car:cars(slug)";

/** Pengajuan milik satu penjual (RLS memastikan hanya miliknya yang terbaca). */
export async function getMySubmissions(
  userId: string,
): Promise<CarSubmissionWithCar[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("car_submissions")
    .select(SUBMISSION_SELECT)
    .eq("seller_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Gagal memuat pengajuan Anda: ${error.message}`);
  }

  return (data ?? []) as CarSubmissionWithCar[];
}

/** Satu pengajuan milik penjual (untuk halaman edit). Null bila bukan miliknya. */
export async function getMySubmissionById(
  userId: string,
  id: string,
): Promise<CarSubmission | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("car_submissions")
    .select("*")
    .eq("id", id)
    .eq("seller_id", userId)
    .maybeSingle();

  if (error) {
    throw new Error(`Gagal memuat pengajuan: ${error.message}`);
  }

  return data;
}

/** Semua pengajuan, opsional difilter status. Hanya admin yang lolos RLS. */
export async function getSubmissions(
  status?: SubmissionStatus,
): Promise<CarSubmissionWithCar[]> {
  const supabase = await createClient();

  let query = supabase
    .from("car_submissions")
    .select(SUBMISSION_SELECT)
    .order("created_at", { ascending: false });

  if (status) query = query.eq("status", status);

  const { data, error } = await query;

  if (error) {
    throw new Error(`Gagal memuat pengajuan: ${error.message}`);
  }

  return (data ?? []) as CarSubmissionWithCar[];
}

/** Jumlah pengajuan per status untuk tab filter admin. */
export async function getSubmissionCounts(): Promise<
  Record<SubmissionStatus, number>
> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("car_submissions")
    .select("status");

  if (error) {
    throw new Error(`Gagal menghitung pengajuan: ${error.message}`);
  }

  const counts = Object.fromEntries(
    SUBMISSION_STATUSES.map((status) => [status, 0]),
  ) as Record<SubmissionStatus, number>;

  for (const row of data ?? []) counts[row.status] += 1;

  return counts;
}
