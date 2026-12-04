// Dipakai di client (hook form) DAN server (server action). Jangan import modul server-only di sini.

export interface BookingFormValues {
  name: string;
  phone: string;
  email: string;
  address: string;
  datetime: string;
  notes: string;
}

export type BookingFormErrors = Partial<
  Record<keyof BookingFormValues, string>
>;

export const INITIAL_BOOKING_VALUES: BookingFormValues = {
  name: "",
  phone: "",
  email: "",
  address: "",
  datetime: "",
  notes: "",
};

/** 0812-3456-7890 / +62 812... / 812... -> 628123456789 */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("62")) return digits;
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

/** Nilai `min` untuk <input type="datetime-local"> (waktu lokal browser) */
export function getMinDateTime(): string {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

export function validateBookingForm(v: BookingFormValues): BookingFormErrors {
  const e: BookingFormErrors = {};

  const name = v.name.trim();
  if (name.length < 2) e.name = "Nama minimal 2 karakter.";
  else if (name.length > 100) e.name = "Nama maksimal 100 karakter.";

  const phone = normalizePhone(v.phone);
  if (phone.length < 9 || phone.length > 15) {
    e.phone = "Nomor telepon tidak valid.";
  }

  const email = v.email.trim();
  if (!isValidEmail(email)) e.email = "Format email tidak valid.";
  else if (email.length > 120) e.email = "Email terlalu panjang.";

  const address = v.address.trim();
  if (address.length < 10) e.address = "Alamat minimal 10 karakter.";
  else if (address.length > 500) e.address = "Alamat maksimal 500 karakter.";

  const time = new Date(v.datetime).getTime();
  if (!v.datetime || Number.isNaN(time)) {
    e.datetime = "Pilih tanggal dan waktu.";
  } else if (time < Date.now() - 60_000) {
    e.datetime = "Jadwal tidak boleh di masa lalu.";
  }

  if (v.notes.length > 500) e.notes = "Catatan maksimal 500 karakter.";

  return e;
}
