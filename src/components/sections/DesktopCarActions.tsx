"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarCheck,
  faCar,
  faCircleCheck,
} from "@fortawesome/free-solid-svg-icons";
import type { Car } from "@/types/cars";
import type { BookingType } from "@/types/bookings";
import { useBookingForm } from "@/hooks/useBookingForm";
import { getMinDateTime } from "@/lib/validations/booking";

interface DesktopCarActionsProps {
  car: Car;
  /** Tidak dipakai lagi (pesan WhatsApp dibuat otomatis setelah data tersimpan) */
  whatsappInquireMsg?: string;
}

type ModalType = BookingType | null;

const ACTION_BUTTON_CLASS =
  "flex cursor-pointer items-center justify-center gap-2.5 bg-accent px-5 py-3.5 text-sm font-bold uppercase tracking-wide text-secondary transition-colors duration-200 hover:bg-accent-dark active:scale-[0.98] focus:outline-none focus-visible:ring-4 focus-visible:ring-accent/40 focus-visible:ring-offset-2 disabled:opacity-50";

/** Ukuran icon tombol aksi. Ubah di sini (1.5rem = 24px, sebelumnya 16px). */
const ACTION_ICON_STYLE = { width: "1.5rem", height: "1.5rem" };

const fieldClass = (hasError: boolean) =>
  `w-full border-b bg-transparent py-2 text-sm text-neutral-900 placeholder:text-neutral-300 transition-colors focus:outline-none ${
    hasError
      ? "border-red-500 focus:border-red-600"
      : "border-neutral-300 focus:border-black"
  }`;

function Field({
  id,
  label,
  required,
  error,
  className,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <label
        htmlFor={id}
        className="mb-1 block text-sm font-medium text-neutral-500"
      >
        {label}
        {required && <span className="text-red-500"> *</span>}
      </label>
      {children}
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1 text-xs text-red-600"
        >
          {error}
        </p>
      )}
    </div>
  );
}

export default function DesktopCarActions({ car }: DesktopCarActionsProps) {
  const [activeModal, setActiveModal] = useState<ModalType>(null);

  const carTitleDisplay = car.title || `${car.brand} ${car.model}`.trim();
  const mainImageUrl =
    car.image_url || car.images?.[0] || "/images/car-placeholder.jpg";

  const form = useBookingForm({
    carId: car.id,
    carTitle: carTitleDisplay,
    carPrice: car.price,
    year: car.year,
  });
  const { reset } = form;

  const closeModal = useCallback(() => {
    setActiveModal(null);
    reset();
  }, [reset]);

  // scroll lock
  useEffect(() => {
    document.body.style.overflow = activeModal ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [activeModal]);

  // tutup dengan Escape
  useEffect(() => {
    if (!activeModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeModal, closeModal]);

  const { values, errors, setField } = form;

  return (
    <>
      <div className="hidden grid-cols-2 gap-4 pt-2 lg:grid">
        <button
          type="button"
          onClick={() => setActiveModal("booking")}
          className={ACTION_BUTTON_CLASS}
        >
          <FontAwesomeIcon
            icon={faCalendarCheck}
            aria-hidden="true"
            style={ACTION_ICON_STYLE}
          />
          <span>Booking Sekarang</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveModal("testdrive")}
          className={ACTION_BUTTON_CLASS}
        >
          <FontAwesomeIcon
            icon={faCar}
            aria-hidden="true"
            style={ACTION_ICON_STYLE}
          />
          <span>Test Drive</span>
        </button>
      </div>

      {activeModal && (
        <dialog
          open
          aria-modal="true"
          aria-labelledby="modal-title"
          className="fixed inset-0 z-[100] m-0 flex h-full max-h-none w-full max-w-none overflow-y-auto border-0 bg-black/60 p-4 backdrop-blur-xs"
        >
          <div className="relative m-auto w-full max-w-3xl overflow-hidden border border-neutral-200 bg-white text-neutral-800 shadow-2xl">
            <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-6 py-4">
              <h2
                id="modal-title"
                className="text-xl font-semibold tracking-tight text-neutral-800 sm:text-2xl"
              >
                {activeModal === "booking"
                  ? "Booking Kendaraan"
                  : "Jadwalkan Test Drive"}
              </h2>

              <button
                type="button"
                onClick={closeModal}
                aria-label="Tutup modal"
                className="-my-4 -mr-6 ml-auto flex cursor-pointer items-center justify-center border-l border-neutral-200 p-4 text-neutral-800"
              >
                <svg
                  aria-hidden="true"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-8 w-8"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </header>

            <article className="flex flex-col items-center gap-6 border-b border-neutral-200 bg-[#f4f4f5] p-6 sm:flex-row">
              <figure className="relative m-0 h-40 w-full shrink-0 overflow-hidden rounded-sm bg-neutral-200 sm:w-64">
                <Image
                  src={mainImageUrl}
                  alt={carTitleDisplay}
                  fill
                  priority
                  className="object-cover"
                />
              </figure>

              <div className="w-full flex-1 text-left">
                <h3 className="text-xl font-bold leading-tight text-neutral-900 sm:text-2xl">
                  {carTitleDisplay}
                </h3>
                <p className="mt-1 font-mono text-xs uppercase text-neutral-500">
                  ID / VIN: {car.id ? car.id.slice(0, 18) : "N/A"}
                </p>
                {car.price && (
                  <p className="mt-3 text-lg font-bold text-neutral-800">
                    Rp {car.price.toLocaleString("id-ID")}
                  </p>
                )}
              </div>
            </article>

            {form.isSuccess ? (
              <div className="flex flex-col items-center gap-4 bg-white px-6 py-12 text-center sm:px-8">
                <FontAwesomeIcon
                  icon={faCircleCheck}
                  aria-hidden="true"
                  className="text-emerald-500"
                  style={{ width: "3.5rem", height: "3.5rem" }}
                />
                <h3 className="text-xl font-bold text-neutral-900">
                  Permintaan berhasil dikirim
                </h3>
                <p className="max-w-md text-sm text-neutral-500">
                  Tim kami akan segera menghubungi Anda melalui WhatsApp atau
                  email untuk konfirmasi. Anda juga bisa langsung mengirim
                  detailnya ke WhatsApp showroom agar lebih cepat diproses.
                </p>
                <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
                  <a
                    href={form.waUrl ?? "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cursor-pointer rounded-sm bg-[#0073e6] px-8 py-3 text-sm font-bold uppercase tracking-wide text-white shadow-sm transition-colors hover:bg-[#005bb5]"
                  >
                    Lanjut ke WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={closeModal}
                    className="cursor-pointer rounded-sm border border-neutral-300 px-8 py-3 text-sm font-bold uppercase tracking-wide text-neutral-700 transition-colors hover:bg-neutral-100"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            ) : (
              <form
                noValidate
                onSubmit={(e) => form.submit(e, activeModal)}
                className="space-y-6 bg-white p-6 sm:p-8"
              >
                <div className="grid gap-6 sm:grid-cols-2">
                  <Field
                    id="fullName"
                    label="Nama Lengkap"
                    required
                    error={errors.name}
                  >
                    <input
                      id="fullName"
                      type="text"
                      name="name"
                      autoComplete="name"
                      placeholder="Masukkan nama lengkap Anda"
                      value={values.name}
                      onChange={(e) => setField("name", e.target.value)}
                      aria-invalid={!!errors.name}
                      aria-describedby={
                        errors.name ? "fullName-error" : undefined
                      }
                      className={fieldClass(!!errors.name)}
                    />
                  </Field>

                  <Field
                    id="phoneNumber"
                    label="No. Telepon / WhatsApp"
                    required
                    error={errors.phone}
                  >
                    <input
                      id="phoneNumber"
                      type="tel"
                      inputMode="tel"
                      name="phone"
                      autoComplete="tel"
                      placeholder="+62 812 3456 7890"
                      value={values.phone}
                      onChange={(e) => setField("phone", e.target.value)}
                      aria-invalid={!!errors.phone}
                      aria-describedby={
                        errors.phone ? "phoneNumber-error" : undefined
                      }
                      className={fieldClass(!!errors.phone)}
                    />
                  </Field>

                  <Field
                    id="emailAddress"
                    label="Email"
                    required
                    error={errors.email}
                  >
                    <input
                      id="emailAddress"
                      type="email"
                      name="email"
                      autoComplete="email"
                      placeholder="nama@email.com"
                      value={values.email}
                      onChange={(e) => setField("email", e.target.value)}
                      aria-invalid={!!errors.email}
                      aria-describedby={
                        errors.email ? "emailAddress-error" : undefined
                      }
                      className={fieldClass(!!errors.email)}
                    />
                  </Field>

                  <Field
                    id="scheduleDateTime"
                    label={
                      activeModal === "booking"
                        ? "Jadwal Kedatangan"
                        : "Jadwal Test Drive"
                    }
                    required
                    error={errors.datetime}
                  >
                    <input
                      id="scheduleDateTime"
                      type="datetime-local"
                      min={getMinDateTime()}
                      value={values.datetime}
                      onChange={(e) => setField("datetime", e.target.value)}
                      aria-invalid={!!errors.datetime}
                      aria-describedby={
                        errors.datetime ? "scheduleDateTime-error" : undefined
                      }
                      className={`${fieldClass(!!errors.datetime)} text-neutral-700`}
                    />
                  </Field>
                </div>

                <Field
                  id="addressText"
                  label="Alamat Lengkap"
                  required
                  error={errors.address}
                >
                  <textarea
                    id="addressText"
                    rows={2}
                    name="address"
                    autoComplete="street-address"
                    placeholder="Jalan, nomor rumah, kelurahan, kecamatan, kota"
                    value={values.address}
                    onChange={(e) => setField("address", e.target.value)}
                    aria-invalid={!!errors.address}
                    aria-describedby={
                      errors.address ? "addressText-error" : undefined
                    }
                    className={`${fieldClass(!!errors.address)} resize-none`}
                  />
                </Field>

                <Field
                  id="notesText"
                  label="Pesan / Catatan"
                  error={errors.notes}
                >
                  <textarea
                    id="notesText"
                    rows={2}
                    placeholder="Tambahkan catatan opsional atau permintaan khusus..."
                    value={values.notes}
                    onChange={(e) => setField("notes", e.target.value)}
                    className={`${fieldClass(!!errors.notes)} resize-none`}
                  />
                </Field>

                {form.serverError && (
                  <p
                    role="alert"
                    className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                  >
                    {form.serverError}
                  </p>
                )}

                <footer className="flex items-center justify-end border-t border-neutral-100 pt-4">
                  <button
                    type="submit"
                    disabled={form.isSubmitting}
                    className="cursor-pointer rounded-sm bg-[#0073e6] px-8 py-3 text-sm font-bold uppercase tracking-wide text-white shadow-sm transition-all duration-200 hover:bg-[#005bb5] active:scale-[0.98] focus:outline-none focus:ring-4 focus:ring-[#0073e6]/40 focus:ring-offset-2 disabled:opacity-50"
                  >
                    {form.isSubmitting ? "Memproses..." : "Kirim"}
                  </button>
                </footer>
              </form>
            )}
          </div>
        </dialog>
      )}
    </>
  );
}
