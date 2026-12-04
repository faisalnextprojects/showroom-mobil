"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  motion,
  AnimatePresence,
  useDragControls,
  type PanInfo,
} from "framer-motion";
import FontAwesomeIcon from "@/components/common/FontAwesomeIcon";
import {
  faHouse,
  faCalendarCheck,
  faCar,
  faHeadset,
  faCircleCheck,
} from "@fortawesome/free-solid-svg-icons";
import type { Car } from "@/types/cars";
import type { BookingType } from "@/types/bookings";
import { useBookingForm, WHATSAPP_PHONE_NUMBER } from "@/hooks/useBookingForm";
import { getMinDateTime } from "@/lib/validations/booking";

interface MobileStickyBarProps {
  carTitle?: string;
  year?: number;
  car?: Car;
}

type ModalType = BookingType | null;

const inputClass = (hasError: boolean) =>
  `w-full rounded-lg border px-3 py-2.5 text-sm text-black bg-neutral-50 focus:outline-none focus:ring-1 ${
    hasError
      ? "border-red-500 focus:border-red-600 focus:ring-red-600"
      : "border-neutral-300 focus:border-black focus:ring-black"
  }`;

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-semibold text-neutral-700">
        {label}
        {error && (
          <span role="alert" className="ml-2 font-normal text-red-600">
            {error}
          </span>
        )}
      </label>
      {children}
    </div>
  );
}

export default function MobileStickyBar({
  carTitle,
  year,
  car,
}: MobileStickyBarProps) {
  const [activeModal, setActiveModal] = useState<ModalType>(null);
  const dragControls = useDragControls();

  const displayCarTitle = car?.title || carTitle || "Vehicle Unit";
  const displayCarPrice = car?.price
    ? `Rp ${car.price.toLocaleString("id-ID")}`
    : "N/A";

  const form = useBookingForm({
    carId: car?.id,
    carTitle: displayCarTitle,
    carPrice: car?.price,
    year,
  });
  const { reset, values, errors, setField } = form;

  const whatsappInquireMsg = encodeURIComponent(
    `Halo CS, saya butuh bantuan terkait ${displayCarTitle}${
      year ? ` (${year})` : ""
    }.`,
  );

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

  const handleDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    // Tutup jika ditarik ke bawah > 80px atau disentak dengan velositas > 300
    if (info.offset.y > 80 || info.velocity.y > 300) {
      closeModal();
    }
  };

  const navItem =
    "flex flex-col items-center justify-center h-full gap-1 text-black active:bg-neutral-100 transition-colors";
  const navLabel = "text-[11px] font-semibold tracking-tight text-black";

  return (
    <>
      {/* bottom navigation bar */}
      <aside
        aria-label="Mobile Bottom Navigation"
        className="block lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-neutral-200 pb-safe"
      >
        <div className="grid grid-cols-4 items-center w-full h-16">
          <Link
            href="/cars"
            aria-label="Kembali ke Beranda"
            className={`${navItem} border-r border-neutral-200`}
          >
            <FontAwesomeIcon icon={faHouse} className="h-5 w-5 text-black" />
            <span className={navLabel}>Home</span>
          </Link>

          <button
            type="button"
            onClick={() => setActiveModal("booking")}
            className={`${navItem} border-r border-neutral-200`}
          >
            <FontAwesomeIcon
              icon={faCalendarCheck}
              className="h-5 w-5 text-black"
            />
            <span className={navLabel}>Booking</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal("testdrive")}
            className={`${navItem} border-r border-neutral-200`}
          >
            <FontAwesomeIcon icon={faCar} className="h-5 w-5 text-black" />
            <span className={navLabel}>Test Drive</span>
          </button>

          <a
            href={`https://wa.me/${WHATSAPP_PHONE_NUMBER}?text=${whatsappInquireMsg}`}
            target="_blank"
            rel="noopener noreferrer"
            className={navItem}
          >
            <FontAwesomeIcon icon={faHeadset} className="h-5 w-5 text-black" />
            <span className={navLabel}>Support</span>
          </a>
        </div>
      </aside>

      {/* modal bottom sheet */}
      <AnimatePresence>
        {activeModal && (
          <div className="fixed inset-0 z-[100] flex items-end justify-center">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25, ease: "easeInOut" }}
              onClick={closeModal}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />

            {/* Bottom sheet: drag hanya dari handle supaya scroll & input tidak terganggu */}
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{
                type: "spring",
                damping: 32,
                stiffness: 350,
                mass: 0.8,
              }}
              drag="y"
              dragControls={dragControls}
              dragListener={false}
              dragConstraints={{ top: 0 }}
              dragElastic={{ top: 0, bottom: 0.5 }}
              dragSnapToOrigin
              onDragEnd={handleDragEnd}
              style={{ willChange: "transform" }}
              className="relative w-full sm:max-w-md rounded-t-3xl bg-white p-5 sm:p-6 border-t border-neutral-200 z-10 max-h-[90vh] overflow-y-auto"
            >
              {/* Handle */}
              <div
                onPointerDown={(e) => dragControls.start(e)}
                className="w-full flex justify-center pb-4 cursor-grab active:cursor-grabbing touch-none select-none"
              >
                <div className="w-12 h-1 rounded-full bg-neutral-300" />
              </div>

              {/* Header */}
              <div className="border-b border-neutral-200 pb-3">
                <h2 className="text-lg font-bold text-black flex items-center gap-2">
                  <FontAwesomeIcon
                    icon={activeModal === "booking" ? faCalendarCheck : faCar}
                    className="text-black"
                  />
                  {activeModal === "booking"
                    ? "Formulir Booking"
                    : "Formulir Test Drive"}
                </h2>
              </div>

              {/* Ringkasan unit */}
              <div className="my-3 p-3 bg-neutral-100 rounded-lg border border-neutral-200">
                <p className="text-[10px] text-neutral-500 uppercase font-bold tracking-wider">
                  Pilihan Unit
                </p>
                <p className="text-sm font-bold text-black">
                  {displayCarTitle} {year ? `(${year})` : ""}
                </p>
                {activeModal === "booking" && (
                  <p className="text-xs text-black font-semibold mt-0.5">
                    Harga: {displayCarPrice}
                  </p>
                )}
              </div>

              {form.isSuccess ? (
                <div className="flex flex-col items-center gap-3 py-6 text-center">
                  <FontAwesomeIcon
                    icon={faCircleCheck}
                    className="h-12 w-12 text-emerald-500"
                  />
                  <h3 className="text-base font-bold text-black">
                    Permintaan berhasil dikirim
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Tim kami akan segera menghubungi Anda lewat WhatsApp atau
                    email. Kirim detailnya ke WhatsApp showroom agar lebih cepat
                    diproses.
                  </p>
                  <div className="mt-2 flex w-full gap-2">
                    <button
                      type="button"
                      onClick={closeModal}
                      className="flex-1 rounded-xl border border-neutral-300 py-3 text-sm font-semibold text-black active:bg-neutral-100 transition-colors"
                    >
                      Tutup
                    </button>
                    <a
                      href={form.waUrl ?? "#"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 rounded-xl bg-secondary-dark py-3 text-center text-sm font-semibold text-white active:bg-neutral-800 transition-colors"
                    >
                      Ke WhatsApp
                    </a>
                  </div>
                </div>
              ) : (
                <form
                  noValidate
                  onSubmit={(e) => form.submit(e, activeModal)}
                  className="space-y-3.5 mt-2"
                >
                  <Field label="Nama Lengkap *" error={errors.name}>
                    <input
                      type="text"
                      name="name"
                      autoComplete="name"
                      placeholder="Nama Lengkap"
                      value={values.name}
                      onChange={(e) => setField("name", e.target.value)}
                      aria-invalid={!!errors.name}
                      className={inputClass(!!errors.name)}
                    />
                  </Field>

                  <Field
                    label="Nomor Telepon / WhatsApp *"
                    error={errors.phone}
                  >
                    <input
                      type="tel"
                      inputMode="tel"
                      name="phone"
                      autoComplete="tel"
                      placeholder="0812 3456 7890"
                      value={values.phone}
                      onChange={(e) => setField("phone", e.target.value)}
                      aria-invalid={!!errors.phone}
                      className={inputClass(!!errors.phone)}
                    />
                  </Field>

                  <Field label="Email *" error={errors.email}>
                    <input
                      type="email"
                      name="email"
                      autoComplete="email"
                      placeholder="nama@email.com"
                      value={values.email}
                      onChange={(e) => setField("email", e.target.value)}
                      aria-invalid={!!errors.email}
                      className={inputClass(!!errors.email)}
                    />
                  </Field>

                  <Field label="Alamat Lengkap *" error={errors.address}>
                    <textarea
                      rows={2}
                      name="address"
                      autoComplete="street-address"
                      placeholder="Jalan, nomor rumah, kelurahan, kecamatan, kota"
                      value={values.address}
                      onChange={(e) => setField("address", e.target.value)}
                      aria-invalid={!!errors.address}
                      className={inputClass(!!errors.address)}
                    />
                  </Field>

                  <Field
                    label={
                      activeModal === "booking"
                        ? "Tanggal & Waktu Kedatangan *"
                        : "Tanggal & Waktu Test Drive *"
                    }
                    error={errors.datetime}
                  >
                    <input
                      type="datetime-local"
                      min={getMinDateTime()}
                      value={values.datetime}
                      onChange={(e) => setField("datetime", e.target.value)}
                      aria-invalid={!!errors.datetime}
                      className={inputClass(!!errors.datetime)}
                    />
                  </Field>

                  <Field
                    label="Catatan Tambahan (Opsional)"
                    error={errors.notes}
                  >
                    <textarea
                      rows={2}
                      placeholder="Permintaan atau catatan opsional..."
                      value={values.notes}
                      onChange={(e) => setField("notes", e.target.value)}
                      className={inputClass(!!errors.notes)}
                    />
                  </Field>

                  {form.serverError && (
                    <p
                      role="alert"
                      className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
                    >
                      {form.serverError}
                    </p>
                  )}

                  <div className="pt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={closeModal}
                      disabled={form.isSubmitting}
                      className="flex-1 rounded-xl border border-neutral-300 py-3 text-sm font-semibold text-black active:bg-neutral-100 transition-colors disabled:opacity-50"
                    >
                      Batalkan
                    </button>
                    <button
                      type="submit"
                      disabled={form.isSubmitting}
                      className="flex-1 rounded-xl bg-secondary-dark py-3 text-sm font-semibold text-white active:bg-neutral-800 transition-colors disabled:opacity-50"
                    >
                      {form.isSubmitting ? "Memproses..." : "Kirim"}
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
