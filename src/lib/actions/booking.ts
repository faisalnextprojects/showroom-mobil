"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { CarStatus } from "@/types/cars";
import type { BookingStatus, BookingType } from "@/types/bookings";
import { normalizePhone, validateBookingForm } from "@/lib/validations/booking";

export type ActionResult = { ok: true } | { ok: false; error: string };

type ServerClient = Awaited<ReturnType<typeof createClient>>;

const RPC_ERRORS: Record<string, string> = {
  CAR_NOT_FOUND: "Unit tidak ditemukan.",
  CAR_UNAVAILABLE: "Maaf, unit ini sudah terjual.",
  CAR_ALREADY_BOOKED: "Maaf, unit ini sudah dibooking pelanggan lain.",
  INVALID_SCHEDULE: "Jadwal tidak valid. Pilih waktu yang akan datang.",
  DUPLICATE_REQUEST:
    "Anda sudah mengirim permintaan yang sama untuk unit ini. Mohon tunggu konfirmasi dari kami.",
  TOO_MANY_REQUESTS:
    "Terlalu banyak permintaan dalam waktu singkat. Silakan coba lagi nanti.",
};

/* ------------------------------------------------------------------ */
/* PUBLIK: dipanggil dari form booking / test drive                    */
/* ------------------------------------------------------------------ */

export async function createBooking(input: {
  carId: string;
  type: BookingType;
  name: string;
  phone: string;
  email: string;
  address: string;
  scheduleAt: string; // ISO string
  notes?: string;
}): Promise<ActionResult> {
  if (input.type !== "booking" && input.type !== "testdrive") {
    return { ok: false, error: "Jenis permintaan tidak valid." };
  }

  const errors = validateBookingForm({
    name: input.name,
    phone: input.phone,
    email: input.email,
    address: input.address,
    datetime: input.scheduleAt,
    notes: input.notes ?? "",
  });
  const firstError = Object.values(errors)[0];
  if (firstError) return { ok: false, error: firstError };

  try {
    const supabase = await createClient();
    const { error } = await supabase.rpc("create_booking", {
      p_car_id: input.carId,
      p_type: input.type,
      p_name: input.name.trim(),
      p_phone: normalizePhone(input.phone),
      p_email: input.email.trim().toLowerCase(),
      p_address: input.address.trim(),
      p_schedule: new Date(input.scheduleAt).toISOString(),
      p_notes: input.notes?.trim() || null,
    });

    if (error) {
      const key = Object.keys(RPC_ERRORS).find((k) =>
        error.message.includes(k),
      );
      console.error("createBooking:", error.message);
      return {
        ok: false,
        error: key
          ? RPC_ERRORS[key]
          : "Gagal menyimpan permintaan. Silakan coba lagi.",
      };
    }

    return { ok: true };
  } catch (err) {
    console.error("createBooking:", err);
    return { ok: false, error: "Terjadi kesalahan. Silakan coba lagi." };
  }
}

/* ------------------------------------------------------------------ */
/* ADMIN                                                               */
/* ------------------------------------------------------------------ */

async function requireAdmin(): Promise<ServerClient | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user ? supabase : null;
}

const SESSION_ERROR = "Sesi admin berakhir. Silakan login ulang.";

/**
 * Status mobil mengikuti booking:
 * ada booking (type=booking) yang DITERIMA -> mobil "booked",
 * tidak ada -> kembali "available". Mobil "sold" tidak pernah diubah.
 */
async function syncCarStatus(supabase: ServerClient, carId: string) {
  const { data: car } = await supabase
    .from("cars")
    .select("status")
    .eq("id", carId)
    .single();
  if (!car || String(car.status) === "sold") return;

  const { count } = await supabase
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .eq("car_id", carId)
    .eq("type", "booking")
    .eq("status", "accepted");

  const target = ((count ?? 0) > 0 ? "booked" : "available") as CarStatus;
  if (car.status !== target) {
    await supabase.from("cars").update({ status: target }).eq("id", carId);
  }
}

export async function updateBookingStatus(
  id: string,
  status: BookingStatus,
): Promise<ActionResult> {
  try {
    const supabase = await requireAdmin();
    if (!supabase) return { ok: false, error: SESSION_ERROR };

    const { data: booking, error: findError } = await supabase
      .from("bookings")
      .select("id, car_id, type")
      .eq("id", id)
      .single();
    if (findError || !booking) {
      return { ok: false, error: "Data booking tidak ditemukan." };
    }

    // Cegah dua booking diterima untuk unit yang sama
    if (status === "accepted" && booking.type === "booking" && booking.car_id) {
      const { count } = await supabase
        .from("bookings")
        .select("id", { count: "exact", head: true })
        .eq("car_id", booking.car_id)
        .eq("type", "booking")
        .eq("status", "accepted")
        .neq("id", id);
      if ((count ?? 0) > 0) {
        return {
          ok: false,
          error: "Unit ini sudah punya booking lain yang diterima.",
        };
      }
    }

    const { error } = await supabase
      .from("bookings")
      .update({ status })
      .eq("id", id);
    if (error) return { ok: false, error: "Gagal mengubah status." };

    if (booking.type === "booking" && booking.car_id) {
      await syncCarStatus(supabase, booking.car_id);
    }
    revalidatePath("/cars", "layout");
    return { ok: true };
  } catch (err) {
    console.error("updateBookingStatus:", err);
    return { ok: false, error: "Terjadi kesalahan pada server." };
  }
}

export async function deleteBooking(id: string): Promise<ActionResult> {
  try {
    const supabase = await requireAdmin();
    if (!supabase) return { ok: false, error: SESSION_ERROR };

    const { data: booking } = await supabase
      .from("bookings")
      .select("car_id, type")
      .eq("id", id)
      .single();

    const { error } = await supabase.from("bookings").delete().eq("id", id);
    if (error) return { ok: false, error: "Gagal menghapus data." };

    if (booking?.type === "booking" && booking.car_id) {
      await syncCarStatus(supabase, booking.car_id);
    }
    revalidatePath("/cars", "layout");
    return { ok: true };
  } catch (err) {
    console.error("deleteBooking:", err);
    return { ok: false, error: "Terjadi kesalahan pada server." };
  }
}

/** Hapus semua yang berstatus "Sudah Datang" sekaligus */
export async function clearCompletedBookings(): Promise<ActionResult> {
  try {
    const supabase = await requireAdmin();
    if (!supabase) return { ok: false, error: SESSION_ERROR };

    const { error } = await supabase
      .from("bookings")
      .delete()
      .eq("status", "completed");
    if (error) return { ok: false, error: "Gagal membersihkan data." };

    return { ok: true };
  } catch (err) {
    console.error("clearCompletedBookings:", err);
    return { ok: false, error: "Terjadi kesalahan pada server." };
  }
}
