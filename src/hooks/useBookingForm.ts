"use client";

import { useCallback, useState, type FormEvent } from "react";
import { createBooking } from "@/lib/actions/booking";
import {
  INITIAL_BOOKING_VALUES,
  validateBookingForm,
  type BookingFormErrors,
  type BookingFormValues,
} from "@/lib/validations/booking";
import type { BookingType } from "@/types/bookings";

export const WHATSAPP_PHONE_NUMBER = "6283120996468";

interface UseBookingFormOptions {
  carId?: string;
  carTitle: string;
  carPrice?: number | null;
  year?: number;
}

function formatSchedule(value: string) {
  return new Date(value).toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function buildWhatsAppUrl(
  type: BookingType,
  v: BookingFormValues,
  { carTitle, carPrice, year }: UseBookingFormOptions,
) {
  const unit = `${carTitle}${year ? ` (${year})` : ""}`;
  const schedule = formatSchedule(v.datetime);
  const price = carPrice ? `Rp ${carPrice.toLocaleString("id-ID")}` : "-";

  const message =
    type === "booking"
      ? `*PERMINTAAN BOOKING KENDARAAN*\n\n` +
        `*Detail Kendaraan:*\n` +
        `- Unit: ${unit}\n` +
        `- Harga: ${price}\n\n` +
        `*Informasi Pelanggan:*\n` +
        `- Nama: ${v.name.trim()}\n` +
        `- No. HP / WhatsApp: ${v.phone.trim()}\n` +
        `- Email: ${v.email.trim()}\n` +
        `- Alamat: ${v.address.trim()}\n` +
        `- Perkiraan Kedatangan: ${schedule}\n` +
        `- Catatan: ${v.notes.trim() || "-"}`
      : `*PERMINTAAN TEST DRIVE*\n\n` +
        `*Detail Kendaraan:*\n` +
        `- Unit: ${unit}\n\n` +
        `*Informasi Pemohon:*\n` +
        `- Nama: ${v.name.trim()}\n` +
        `- No. HP / WhatsApp: ${v.phone.trim()}\n` +
        `- Email: ${v.email.trim()}\n` +
        `- Alamat: ${v.address.trim()}\n` +
        `- Jadwal: ${schedule}\n` +
        `- Catatan: ${v.notes.trim() || "-"}`;

  return `https://wa.me/${WHATSAPP_PHONE_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function useBookingForm(options: UseBookingFormOptions) {
  const { carId, carTitle, carPrice, year } = options;

  const [values, setValues] = useState<BookingFormValues>(
    INITIAL_BOOKING_VALUES,
  );
  const [errors, setErrors] = useState<BookingFormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [waUrl, setWaUrl] = useState<string | null>(null);

  const setField = useCallback(
    <K extends keyof BookingFormValues>(key: K, value: string) => {
      setValues((prev) => ({ ...prev, [key]: value }));
      setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
    },
    [],
  );

  const reset = useCallback(() => {
    setValues(INITIAL_BOOKING_VALUES);
    setErrors({});
    setServerError(null);
    setIsSubmitting(false);
    setWaUrl(null);
  }, []);

  const submit = useCallback(
    async (e: FormEvent, type: BookingType) => {
      e.preventDefault();
      if (isSubmitting) return;

      if (!carId) {
        setServerError("Data unit tidak ditemukan.");
        return;
      }

      const found = validateBookingForm(values);
      setErrors(found);
      if (Object.keys(found).length > 0) return;

      setIsSubmitting(true);
      setServerError(null);

      try {
        const result = await createBooking({
          carId,
          type,
          name: values.name,
          phone: values.phone,
          email: values.email,
          address: values.address,
          scheduleAt: new Date(values.datetime).toISOString(),
          notes: values.notes,
        });

        if (!result.ok) {
          setServerError(result.error);
          return;
        }

        setWaUrl(buildWhatsAppUrl(type, values, { carTitle, carPrice, year }));
      } catch (err) {
        console.error("Booking submit failed:", err);
        setServerError("Gagal mengirim permintaan. Periksa koneksi Anda.");
      } finally {
        setIsSubmitting(false);
      }
    },
    [carId, carPrice, carTitle, isSubmitting, values, year],
  );

  return {
    values,
    errors,
    serverError,
    isSubmitting,
    isSuccess: waUrl !== null,
    waUrl,
    setField,
    submit,
    reset,
  };
}
