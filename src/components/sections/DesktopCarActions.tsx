"use client";

import { useState, useEffect, FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import FontAwesomeIcon from "@/components/common/FontAwesomeIcon";
import { faCalendarCheck, faCar } from "@fortawesome/free-solid-svg-icons";
import type { Car } from "@/types/cars";
import { updateCarStatus } from "@/lib/actions/car";

interface DesktopCarActionsProps {
  car: Car;
  whatsappInquireMsg: string;
}

type ModalType = "booking" | "testdrive" | null;

const WHATSAPP_PHONE_NUMBER = "6283120996468";

export default function DesktopCarActions({
  car,
  whatsappInquireMsg,
}: DesktopCarActionsProps) {
  const router = useRouter();
  const [activeModal, setActiveModal] = useState<ModalType>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [datetime, setDatetime] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    document.body.style.overflow = activeModal ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [activeModal]);

  const closeModal = () => {
    setActiveModal(null);
    setName("");
    setPhone("");
    setDatetime("");
    setNotes("");
  };

  const formatDateTime = (dtStr: string) => {
    if (!dtStr) return "-";
    const dt = new Date(dtStr);
    return dt.toLocaleString("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (activeModal === "booking") {
        await updateCarStatus(car.id, "booked");
        router.refresh();
      }

      const carName = car.title || `${car.brand} ${car.model}`.trim();
      const carPrice = car.price
        ? `Rp ${car.price.toLocaleString("id-ID")}`
        : "N/A";
      const formattedSchedule = formatDateTime(datetime);

      let message = "";

      if (activeModal === "booking") {
        message =
          `*PERMINTAAN BOOKING KENDARAAN*\n\n` +
          `*Detail Kendaraan:*\n` +
          `- Unit: ${carName}\n` +
          `- Harga: ${carPrice}\n\n` +
          `*Informasi Pelanggan:*\n` +
          `- Nama: ${name}\n` +
          `- No. HP / WhatsApp: ${phone}\n` +
          `- Perkiraan Kedatangan: ${formattedSchedule}\n` +
          `- Catatan: ${notes || "-"}`;
      } else if (activeModal === "testdrive") {
        message =
          `*PERMINTAAN TEST DRIVE*\n\n` +
          `*Detail Kendaraan:*\n` +
          `- Unit: ${carName}\n\n` +
          `*Informasi Pemohon:*\n` +
          `- Nama: ${name}\n` +
          `- No. HP / WhatsApp: ${phone}\n` +
          `- Jadwal: ${formattedSchedule}\n` +
          `- Catatan: ${notes || "-"}`;
      }

      const waUrl = `https://wa.me/${WHATSAPP_PHONE_NUMBER}?text=${encodeURIComponent(
        message || whatsappInquireMsg,
      )}`;
      window.open(waUrl, "_blank", "noopener,noreferrer");

      closeModal();
    } catch (err) {
      console.error("Failed to update status:", err);
      alert("Gagal mengirim permintaan. Silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const mainImageUrl =
    car.image_url || car.images?.[0] || "/images/car-placeholder.jpg";
  const carTitleDisplay = car.title || `${car.brand} ${car.model}`.trim();

  return (
    <>
      <div className="hidden grid-cols-2 gap-3 pt-2 lg:grid">
        <button
          type="button"
          onClick={() => setActiveModal("booking")}
          className="flex cursor-pointer items-center justify-center gap-2.5 rounded-sm bg-[#0073e6] px-5 py-3 text-[16px] font-medium text-white transition-all duration-200 hover:bg-[#005bb5] active:scale-[0.98] focus:outline-none focus:ring-4 focus:ring-[#0073e6]/40 focus:ring-offset-2 disabled:opacity-50"
        >
          <FontAwesomeIcon
            icon={faCalendarCheck}
            aria-hidden="true"
            className="h-4 w-4"
          />
          <span>Pesan Sekarang</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveModal("testdrive")}
          className="flex cursor-pointer items-center justify-center gap-2.5 rounded-sm bg-[#0073e6] px-5 py-3 text-[16px] font-medium text-white transition-all duration-200 hover:bg-[#005bb5] active:scale-[0.98] focus:outline-none focus:ring-4 focus:ring-[#0073e6]/40 focus:ring-offset-2 disabled:opacity-50"
        >
          <FontAwesomeIcon
            icon={faCar}
            aria-hidden="true"
            className="h-4 w-4"
          />
          <span>Test Drive</span>
        </button>
      </div>

      {activeModal && (
        <dialog
          open
          aria-modal="true"
          aria-labelledby="modal-title"
          className="fixed inset-0 z-[100] m-0 flex h-full max-h-none w-full max-w-none items-center justify-center overflow-y-auto border-0 bg-black/60 p-4 backdrop-blur-xs"
        >
          <div className="relative w-full max-w-3xl overflow-hidden border border-neutral-200 bg-white text-neutral-800 shadow-2xl">
            <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-6 py-4">
              <h2
                id="modal-title"
                className="text-xl font-light tracking-tight text-neutral-800 sm:text-2xl"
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

            <form
              onSubmit={handleSubmit}
              className="space-y-6 bg-white p-6 sm:p-8"
            >
              <div>
                <label
                  htmlFor="fullName"
                  className="mb-1 block text-sm font-medium text-neutral-500"
                >
                  Nama Lengkap <span className="text-red-500">*</span>
                </label>
                <input
                  id="fullName"
                  type="text"
                  required
                  name="name"
                  autoComplete="name"
                  placeholder="Masukkan nama lengkap Anda"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full border-b border-neutral-300 bg-transparent py-2 text-sm text-neutral-900 placeholder:text-neutral-300 transition-colors focus:border-black focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="phoneNumber"
                  className="mb-1 block text-sm font-medium text-neutral-500"
                >
                  No. Telepon / WhatsApp <span className="text-red-500">*</span>
                </label>
                <input
                  id="phoneNumber"
                  type="tel"
                  required
                  name="phone"
                  autoComplete="tel"
                  placeholder="+62 812 3456 7890"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full border-b border-neutral-300 bg-transparent py-2 text-sm text-neutral-900 placeholder:text-neutral-300 transition-colors focus:border-black focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="scheduleDateTime"
                  className="mb-1 block text-sm font-medium text-neutral-500"
                >
                  {activeModal === "booking"
                    ? "Jadwal Kedatangan"
                    : "Jadwal Test Drive"}{" "}
                  <span className="text-red-500">*</span>
                </label>
                <input
                  id="scheduleDateTime"
                  type="datetime-local"
                  required
                  value={datetime}
                  onChange={(e) => setDatetime(e.target.value)}
                  className="w-full border-b border-neutral-300 bg-transparent py-2 text-sm text-neutral-700 transition-colors focus:border-black focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="notesText"
                  className="mb-1 block text-sm font-medium text-neutral-500"
                >
                  Pesan / Catatan
                </label>
                <textarea
                  id="notesText"
                  rows={2}
                  placeholder="Tambahkan catatan opsional atau permintaan khusus..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full resize-none border-b border-neutral-300 bg-transparent py-2 text-sm text-neutral-900 placeholder:text-neutral-300 transition-colors focus:border-black focus:outline-none"
                />
              </div>

              <footer className="flex items-center justify-end border-t border-neutral-100 pt-4">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="cursor-pointer rounded-sm bg-[#0073e6] px-8 py-3 text-sm font-bold uppercase tracking-wide text-white shadow-sm transition-all duration-200 hover:bg-[#005bb5] active:scale-[0.98] focus:outline-none focus:ring-4 focus:ring-[#0073e6]/40 focus:ring-offset-2 disabled:opacity-50"
                >
                  {isSubmitting ? "Memproses..." : "Kirim"}
                </button>
              </footer>
            </form>
          </div>
        </dialog>
      )}
    </>
  );
}
