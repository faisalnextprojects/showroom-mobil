"use client";

import {
  useCallback,
  useEffect,
  useState,
  type ReactNode,
  type SVGProps,
} from "react";
import Link from "next/link";
import {
  motion,
  AnimatePresence,
  useDragControls,
  type PanInfo,
} from "framer-motion";
import FontAwesomeIcon from "@/components/common/FontAwesomeIcon";
import { faCircleCheck } from "@fortawesome/free-solid-svg-icons";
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

type IconProps = SVGProps<SVGSVGElement> & { active?: boolean };

/* ---------------------------------------------------------------------------
 * Ikon SVG (hitam). Home: aktif = fill, tidak aktif = outline.
 * Booking, Test Drive, Support: selalu fill.
 * ------------------------------------------------------------------------- */

function HomeIcon({ active, ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <g transform="translate(1.2 0.75) scale(0.9)">
        {active ? (
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            fill="#000"
            d="M14.469 2.16334C13.0553 0.926673 10.9447 0.926672 9.53099 2.16334L2.87259 7.98786C1.84148 8.88984 1.25 10.1931 1.25 11.563L1.25 20C1.25 22.0711 2.92893 23.75 5 23.75L19 23.75C21.0711 23.75 22.75 22.0711 22.75 20L22.75 11.563C22.75 10.1931 22.1585 8.88984 21.1274 7.98786L14.469 2.16334ZM11.25 19C11.25 19.4142 11.5858 19.75 12 19.75C12.4142 19.75 12.75 19.4142 12.75 19L12.75 16C12.75 15.5858 12.4142 15.25 12 15.25C11.5858 15.25 11.25 15.5858 11.25 16L11.25 19Z"
          />
        ) : (
          <path
            fill="none"
            stroke="#000"
            strokeWidth="1.67"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M14.469 2.16334C13.0553 0.926673 10.9447 0.926672 9.53099 2.16334L2.87259 7.98786C1.84148 8.88984 1.25 10.1931 1.25 11.563L1.25 20C1.25 22.0711 2.92893 23.75 5 23.75L19 23.75C21.0711 23.75 22.75 22.0711 22.75 20L22.75 11.563C22.75 10.1931 22.1585 8.88984 21.1274 7.98786L14.469 2.16334ZM12 19V16"
          />
        )}
      </g>
    </svg>
  );
}

function BookingIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M8 2.5V6M16 2.5V6"
        stroke="#000"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <rect x="3" y="4" width="18" height="18" rx="3.75" fill="#000" />
      <path
        d="M8.75 14.25l2.4 2.4 4.25-4.4"
        stroke="#fff"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function TestDriveIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        fillRule="evenodd"
        fill="#000"
        d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z"
      />
    </svg>
  );
}

function SupportIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        fill="#000"
        d="M12,2a8,8,0,0,0-8,8v1.9A2.92,2.92,0,0,0,3,14a2.88,2.88,0,0,0,1.94,2.61C6.24,19.72,8.85,22,12,22h3V20H12c-2.26,0-4.31-1.7-5.34-4.39l-.21-.55L5.86,15A1,1,0,0,1,5,14a1,1,0,0,1,.5-.86l.5-.29V11a1,1,0,0,1,1-1H17a1,1,0,0,1,1,1v5H13.91a1.5,1.5,0,1,0-1.52,2H20a2,2,0,0,0,2-2V14a2,2,0,0,0-2-2V10A8,8,0,0,0,12,2Z"
      />
    </svg>
  );
}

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
    "flex h-full items-center justify-center text-black transition-opacity active:opacity-50";
  const navIcon = "h-7 w-7";

  const isHomeActive = activeModal === null;
  const isBookingActive = activeModal === "booking";
  const isTestDriveActive = activeModal === "testdrive";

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
            aria-current={isHomeActive ? "page" : undefined}
            className={navItem}
          >
            <HomeIcon active={isHomeActive} className={navIcon} />
          </Link>

          <button
            type="button"
            aria-label="Booking"
            aria-pressed={isBookingActive}
            onClick={() => setActiveModal("booking")}
            className={navItem}
          >
            <BookingIcon className={navIcon} />
          </button>

          <button
            type="button"
            aria-label="Test Drive"
            aria-pressed={isTestDriveActive}
            onClick={() => setActiveModal("testdrive")}
            className={navItem}
          >
            <TestDriveIcon className={navIcon} />
          </button>

          <a
            href={`https://wa.me/${WHATSAPP_PHONE_NUMBER}?text=${whatsappInquireMsg}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Support"
            className={navItem}
          >
            <SupportIcon className={navIcon} />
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
                  {activeModal === "booking" ? (
                    <BookingIcon className="h-6 w-6" />
                  ) : (
                    <TestDriveIcon className="h-6 w-6" />
                  )}
                  {activeModal === "booking"
                    ? "Booking"
                    : "Test Drive"}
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
