"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { INVENTORY_PATH } from "@/lib/inventory";

const SHOWROOM_NAME = "ZN AutoCar";

type FaqLink = {
  label: string;
  href: string;
};

type FaqEntry = {
  id: string;
  question: string;
  answer: string;
  link?: FaqLink;
};

const FAQS: FaqEntry[] = [
  {
    id: "lokasi",
    question: "Di mana lokasi showroom ZN Auto Car?",
    answer: `Showroom ${SHOWROOM_NAME} berlokasi di Jalan Raya Rangkasbitung–Pandeglang Km. 8, Warunggunung, Kabupaten Lebak. Anda bisa langsung datang ke lokasi untuk melihat unit secara langsung, atau cek titik peta di bagian bawah halaman ini.`,
  },
  {
    id: "jam-operasional",
    question: "Kapan saja jam operasional showroom?",
    answer: `Kami buka dan melayani kunjungan setiap hari. Agar lebih nyaman dan unit yang Anda incar dipastikan tersedia stoknya, silakan booking test drive melalui kanal website atau hubungi kami terlebih dahulu sebelum datang.`,
  },
  {
    id: "pembayaran",
    question: "Metode pembayaran apa saja yang tersedia?",
    answer: `Saat ini ${SHOWROOM_NAME} melayani transaksi pembelian secara tunai (cash) atau transfer di tempat maupun tukar tambah dengan mobil lama Anda. Seluruh proses transaksi dilakukan secara transparan dan aman di lokasi.`,
  },
  {
    id: "kondisi-unit",
    question: "Bagaimana kondisi mobil dan kelengkapan suratnya?",
    answer:
      "Setiap unit yang masuk sudah melalui pengecekan menyeluruh pada bagian mesin, kelistrikan, serta kaki-kaki. Kami juga menjamin kelengkapan surat-surat kendaraan (STNK & BPKB) asli dan aman sebelum transaksi dilakukan.",
  },
  {
    id: "test-drive",
    question: "Apakah bisa melakukan test drive sebelum membeli?",
    answer:
      "Tentu saja. Anda bisa langsung datang ke showroom untuk mencoba unit pilihan Anda, atau menjadwalkan sesi test drive lebih dulu melalui website ini. Cek daftar mobil yang tersedia di halaman",
    link: { label: "inventaris", href: INVENTORY_PATH },
  },
  {
    id: "tukar-tambah",
    question: "Apakah ZN Auto Car menerima tukar tambah?",
    answer:
      "Ya, kami menerima tukar tambah mobil lama Anda dengan unit yang ada di showroom kami. Harga taksiran akan disesuaikan secara wajar setelah tim kami mengecek kondisi fisik, mesin, tahun, dan kelengkapan surat mobil Anda.",
  },
  {
    id: "jual-mobil",
    question: "Apakah saya bisa menjual mobil saya ke ZN Auto Car?",
    answer: `Bisa. Jika Anda berencana menjual mobil, bawa unit Anda ke showroom kami untuk kami cek kondisinya terlebih dahulu atau Anda bisa mengajukan penayangan iklan penjualan unit Anda di kanal website ZN Auto Car.`,
  },
  {
    id: "pengiriman",
    question: "Apakah melayani pengiriman unit ke luar kota?",
    answer:
      "Bisa. Untuk pembeli dari luar area Lebak dan sekitarnya, kami dapat membantu mengatur pengiriman unit menggunakan jasa towing atau car carrier dengan biaya menyesuaikan jarak tujuan.",
  },
];


function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`size-5 shrink-0 transition-transform duration-700 ease-in-out ${
        open ? "rotate-180" : ""
      }`}
    >
      <path d="M4 7l6 6 6-6" />
    </svg>
  );
}

type FaqItemProps = {
  entry: FaqEntry;
  baseId: string;
  isOpen: boolean;
  onToggle: () => void;
};

function FaqItem({ entry, baseId, isOpen, onToggle }: FaqItemProps) {
  const buttonId = `${baseId}-${entry.id}-button`;
  const panelId = `${baseId}-${entry.id}-panel`;

  return (
    <li className="min-w-0">
      <h3>
        <button
          type="button"
          id={buttonId}
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={onToggle}
          className={`flex min-h-14 w-full items-center justify-between gap-4 px-4 py-3 text-left text-sm font-extrabold uppercase tracking-tight transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary sm:px-[18px] ${
            isOpen
              ? "bg-accent text-secondary"
              : "bg-secondary text-primary hover:bg-accent hover:text-secondary"
          }`}
        >
          <span>{entry.question}</span>
          <Chevron open={isOpen} />
        </button>
      </h3>

      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        inert={!isOpen}
        className={`grid transition-[grid-template-rows] duration-700 ease-in-out ${
          isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          <p className="border border-t-0 border-accent bg-surface p-4 text-base leading-relaxed text-secondary">
            {entry.answer}
            {entry.link && (
              <>
                {" "}
                <Link
                  href={entry.link.href}
                  className="font-bold underline underline-offset-2 hover:no-underline"
                >
                  {entry.link.label}
                </Link>
                .
              </>
            )}
          </p>
        </div>
      </div>
    </li>
  );
}

export default function Faq() {
  const baseId = useId();
  const [openId, setOpenId] = useState<string | null>(FAQS[0].id);

  return (
    <section
      aria-labelledby="faq-heading"
      className="border-y border-neutral-300 bg-surface py-16 sm:py-20"
    >
      <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-8 lg:px-12">
        <h2
          id="faq-heading"
          className="mb-10 text-center text-2xl font-extrabold uppercase tracking-tight text-secondary sm:mb-14 sm:text-3xl"
        >
          Pertanyaan yang sering diajukan
        </h2>

        <ul className="grid list-none items-start gap-3 md:grid-cols-2 md:gap-6">
          {FAQS.map((entry) => (
            <FaqItem
              key={entry.id}
              entry={entry}
              baseId={baseId}
              isOpen={openId === entry.id}
              onToggle={() =>
                setOpenId((current) => (current === entry.id ? null : entry.id))
              }
            />
          ))}
        </ul>
      </div>
    </section>
  );
}
