import { createClient } from "@/lib/supabase/server";
import BookingsManager from "@/components/dashboard/BookingsManager";
import type { Booking } from "@/types/bookings";

// Selalu ambil data terbaru dari database (bukan cache)
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("bookings")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(300);

  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-bold text-neutral-900">
            Booking &amp; Test Drive
          </h1>
          <p className="mt-1 text-xs text-neutral-500">
            Kelola permintaan booking dan test drive dari pelanggan.
          </p>
        </div>
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
          <p className="text-xs font-medium text-red-700">
            Gagal memuat data booking: {error.message}
          </p>
        </div>
      </div>
    );
  }

  return <BookingsManager initialBookings={(data ?? []) as Booking[]} />;
}
