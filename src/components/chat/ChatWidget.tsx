"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faClock,
  faCommentDots,
  faEnvelope,
  faLocationDot,
  faPaperPlane,
  faPhone,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";

import { incrementCarViews } from "@/lib/actions/car";
import { CONDITION_LABELS, type Car } from "@/types/cars";
import {
  QUICK_REPLIES,
  SHOWROOM,
  buildWhatsAppUrl,
} from "@/lib/chatbot/config";
import {
  detectIntent,
  mergeCriteria,
  parseCriteria,
  summarizeCriteria,
  type ChatVocab,
  type SearchCriteria,
} from "@/lib/chatbot/parser";
import {
  buildInventoryLink,
  findCars,
  loadCatalog,
} from "@/lib/chatbot/search";

/* ------------------------------ Tipe ------------------------------ */

type ChatAction =
  | { type: "link"; label: string; href: string; external?: boolean }
  | { type: "prompt"; label: string; prompt: string };

interface ChatMessage {
  id: number;
  role: "user" | "bot";
  text: string;
  cars?: Car[];
  contact?: boolean;
  actions?: ChatAction[];
}

/* ------------------------------ Konstanta ------------------------------ */

const MAX_INPUT_LENGTH = 200;
const REPLY_DELAY_MS = 700;

const ICON_STYLE = { width: "1rem", height: "1rem" } as const;

const quickActions: ChatAction[] = QUICK_REPLIES.map((prompt) => ({
  type: "prompt",
  label: prompt,
  prompt,
}));

const GREETING_MESSAGE: ChatMessage = {
  id: 0,
  role: "bot",
  text: `Halo! Saya asisten virtual ${SHOWROOM.name}. Saya bisa membantu mencarikan mobil, mengecek stok dan harga, atau memberikan kontak showroom. Mau cari mobil apa?`,
  actions: quickActions,
};

const delay = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

/* ------------------------------ Helper tampilan ------------------------------ */

const formatIdr = (value: number) => `IDR ${value.toLocaleString("id-ID")}`;

function getFinalPrice(price: number, discount: number) {
  if (discount <= 0 || price <= 0) return price;
  const amount =
    discount <= 100 ? Math.round((price * discount) / 100) : discount;
  return Math.max(0, price - amount);
}

function formatTransmission(transmission?: string | null) {
  if (!transmission) return null;
  const normalized = transmission.toLowerCase();
  if (normalized.includes("manual")) return "MT";
  if (normalized.includes("automatic") || normalized.includes("otomatis")) {
    return "AT";
  }
  return transmission;
}

function formatMileage(mileage: Car["mileage"]) {
  if (typeof mileage === "number")
    return `${mileage.toLocaleString("id-ID")} km`;
  return mileage || null;
}

const CHIP_CLASS =
  "inline-flex cursor-pointer items-center border border-secondary bg-primary px-3 py-1.5 text-left text-[11px] font-bold uppercase tracking-wide text-secondary transition-colors hover:bg-secondary hover:text-primary";

/* ------------------------------ Sub-komponen ------------------------------ */

function TypingDots() {
  return (
    <div
      role="status"
      aria-label="Asisten sedang mengetik"
      className="flex w-fit items-center gap-1 border border-line bg-primary px-3 py-2.5"
    >
      {[0, 1, 2].map((index) => (
        <span
          key={index}
          className="h-1.5 w-1.5 animate-bounce bg-secondary"
          style={{ animationDelay: `${index * 150}ms` }}
        />
      ))}
    </div>
  );
}

function ChatCarCard({
  car,
  onNavigate,
}: {
  car: Car;
  onNavigate: () => void;
}) {
  const imageSrc = car.images?.[0] || car.image_url || null;
  const finalPrice = getFinalPrice(car.price || 0, car.discount_price || 0);
  const hasDiscount = finalPrice < (car.price || 0);

  const meta = [
    CONDITION_LABELS[car.condition],
    formatMileage(car.mileage),
    formatTransmission(car.transmission),
  ]
    .filter(Boolean)
    .join(" · ");

  const title = car.title || `${car.brand} ${car.model}`.trim();

  const handleClick = () => {
    if (car.id) incrementCarViews(car.id).catch(() => {});
    onNavigate();
  };

  return (
    <Link
      href={`/cars/${car.slug || car.id}`}
      onClick={handleClick}
      className="flex w-full gap-2.5 border border-line bg-primary p-2 transition-colors hover:border-secondary"
    >
      <div className="relative h-16 w-24 shrink-0 overflow-hidden bg-surface">
        {imageSrc && (
          <Image
            src={imageSrc}
            alt={title}
            fill
            sizes="96px"
            className="object-cover"
          />
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div className="min-w-0">
          <p className="text-[10px] font-medium uppercase italic leading-tight text-muted">
            {car.year} {car.brand}
          </p>
          <h4 className="truncate text-xs font-bold uppercase leading-tight tracking-tight text-secondary">
            {title}
          </h4>
          {meta && (
            <p className="mt-0.5 truncate text-[10px] uppercase text-muted">
              {meta}
            </p>
          )}
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-x-2">
          <span className="bg-secondary px-1.5 py-0.5 text-[11px] font-semibold leading-none text-primary">
            {formatIdr(finalPrice)}
          </span>
          {hasDiscount && (
            <del className="text-[10px] text-muted">{formatIdr(car.price)}</del>
          )}
        </div>
      </div>
    </Link>
  );
}

function ContactCard() {
  const rows: { icon: typeof faPhone; label: string; href?: string }[] = [
    { icon: faPhone, label: SHOWROOM.phoneDisplay },
  ];

  if (SHOWROOM.address) {
    rows.push({
      icon: faLocationDot,
      label: SHOWROOM.address,
      href: SHOWROOM.mapsUrl || undefined,
    });
  }
  if (SHOWROOM.openingHours) {
    rows.push({ icon: faClock, label: SHOWROOM.openingHours });
  }
  if (SHOWROOM.email) {
    rows.push({
      icon: faEnvelope,
      label: SHOWROOM.email,
      href: `mailto:${SHOWROOM.email}`,
    });
  }

  return (
    <div className="w-full border border-line bg-primary p-3">
      <p className="text-xs font-extrabold uppercase italic tracking-wide text-secondary">
        {SHOWROOM.name}
      </p>

      <ul className="mt-2 space-y-1.5">
        {rows.map((row) => (
          <li
            key={row.label}
            className="flex items-start gap-2 text-[12px] text-ink"
          >
            <FontAwesomeIcon
              icon={row.icon}
              className="mt-0.5 h-3 w-3 shrink-0 text-secondary"
              style={{ width: "0.75rem", height: "0.75rem" }}
            />
            {row.href ? (
              <a
                href={row.href}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2"
              >
                {row.label}
              </a>
            ) : (
              <span>{row.label}</span>
            )}
          </li>
        ))}
      </ul>

      <a
        href={buildWhatsAppUrl(
          "Halo, saya ingin bertanya tentang mobil di showroom.",
        )}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 flex h-10 items-center justify-center bg-accent text-[11px] font-extrabold uppercase italic tracking-wider text-secondary transition-colors hover:bg-accent-dark"
      >
        Chat via WhatsApp
      </a>
    </div>
  );
}

/* ------------------------------ Komponen utama ------------------------------ */

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING_MESSAGE]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  const idRef = useRef(0);
  const busyRef = useRef(false);
  const vocabRef = useRef<ChatVocab | null>(null);
  const lastCriteriaRef = useRef<SearchCriteria | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const closePanel = () => setIsOpen(false);

  const addBot = (message: Omit<ChatMessage, "id" | "role">) => {
    const id = ++idRef.current;
    setMessages((prev) => [...prev, { ...message, id, role: "bot" }]);
  };

  const addUser = (text: string) => {
    const id = ++idRef.current;
    setMessages((prev) => [...prev, { id, role: "user", text }]);
  };

  const ensureVocab = async () => {
    if (!vocabRef.current) vocabRef.current = await loadCatalog();
    return vocabRef.current;
  };

  // Muat daftar merek/model saat panel pertama dibuka.
  useEffect(() => {
    if (!isOpen || vocabRef.current) return;
    loadCatalog().then((vocab) => {
      vocabRef.current = vocab;
    });
  }, [isOpen]);

  // Tutup dengan tombol Escape.
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  // Fokus ke kolom ketik hanya di layar lebar (hindari keyboard muncul di HP).
  useEffect(() => {
    if (!isOpen) return;
    if (!window.matchMedia("(min-width: 640px)").matches) return;

    const timer = setTimeout(() => inputRef.current?.focus(), 150);
    return () => clearTimeout(timer);
  }, [isOpen]);

  // Gulir otomatis ke pesan terbaru.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    list.scrollTo({ top: list.scrollHeight, behavior: "smooth" });
  }, [messages, isTyping, isOpen]);

  /* ------------------------------ Balasan ------------------------------ */

  const respondSearch = async (content: string, vocab: ChatVocab) => {
    const parsed = parseCriteria(content, vocab);
    const criteria = mergeCriteria(parsed, lastCriteriaRef.current, content);
    const label = summarizeCriteria(criteria);

    addBot({
      text: label
        ? `Baik, tunggu sebentar ya, saya carikan ${label}...`
        : "Baik, tunggu sebentar ya, saya cek unit yang tersedia...",
    });

    const [result] = await Promise.all([
      findCars(criteria),
      delay(REPLY_DELAY_MS),
    ]);

    const whatsappAction = (text: string): ChatAction => ({
      type: "link",
      label: "Tanya via WhatsApp",
      href: buildWhatsAppUrl(text),
      external: true,
    });

    if (!result) {
      addBot({
        text: "Maaf, sepertinya sedang ada kendala saat mengambil data unit. Coba lagi sebentar lagi, atau hubungi tim kami langsung.",
        actions: [whatsappAction("Halo, saya ingin menanyakan stok mobil.")],
      });
      return;
    }

    lastCriteriaRef.current = criteria;

    const usedLabel = summarizeCriteria(result.used);
    const inquiry = `Halo, saya tertarik dengan ${usedLabel || "unit yang tersedia"} di ${SHOWROOM.name}. Apakah masih tersedia?`;

    if (result.total === 0) {
      addBot({
        text: `Maaf, saya belum menemukan unit ${label || "yang sesuai"} yang tersedia saat ini. Coba ubah kriterianya (misalnya tahun atau budget), atau tanyakan langsung ke tim kami, mungkin ada unit yang bisa dicarikan.`,
        actions: [
          {
            type: "link",
            label: "Lihat semua inventaris",
            href: buildInventoryLink({ keywords: [] }),
          },
          whatsappAction(
            `Halo, saya mencari ${label || "mobil"}. Apakah bisa dicarikan?`,
          ),
        ],
      });
      return;
    }

    let text: string;

    if (result.relaxed) {
      const dropped: string[] = [];
      if (criteria.year && !result.used.year) {
        dropped.push(
          criteria.yearMode === "min"
            ? `tahun ${criteria.year} ke atas`
            : `tahun ${criteria.year}`,
        );
      }
      if (
        (criteria.maxPrice || criteria.minPrice) &&
        !result.used.maxPrice &&
        !result.used.minPrice
      ) {
        dropped.push("budget");
      }
      if (criteria.maxKm && !result.used.maxKm) dropped.push("jarak tempuh");

      text = `Unit ${label} dengan ${dropped.join(" dan ") || "kriteria"} tersebut belum tersedia. Tapi ada ${result.total} unit ${usedLabel} yang mungkin cocok:`;
    } else {
      const intro = label
        ? `Ketemu ${result.total} unit ${label}.`
        : `Ada ${result.total} unit yang tersedia.`;
      const tail =
        result.total > result.cars.length
          ? `Ini ${result.cars.length} yang paling sesuai:`
          : "Ini daftarnya:";

      text = `${intro} ${tail}`;
    }

    const actions: ChatAction[] = [];
    if (result.total > result.cars.length) {
      actions.push({
        type: "link",
        label: "Lihat semua hasil",
        href: buildInventoryLink(result.used),
      });
    }
    actions.push(whatsappAction(inquiry));

    addBot({ text, cars: result.cars, actions });
  };

  const respond = async (content: string) => {
    const vocab = await ensureVocab();
    const intent = detectIntent(
      content,
      vocab,
      lastCriteriaRef.current !== null,
    );

    if (intent === "search") {
      await respondSearch(content, vocab);
      return;
    }

    await delay(450);

    switch (intent) {
      case "greeting":
        addBot({
          text: "Halo! Ada yang bisa saya bantu? Saya bisa mencarikan mobil, mengecek stok dan harga, atau memberikan kontak showroom.",
          actions: quickActions,
        });
        break;

      case "thanks":
        addBot({
          text: "Sama-sama! Kalau masih ada mobil yang ingin dicari, tinggal tanya saja ya.",
        });
        break;

      case "bye":
        addBot({
          text: "Terima kasih sudah berkunjung. Sampai jumpa!",
        });
        break;

      case "help":
        addBot({
          text: 'Saya bisa membantu:\n• Mencari mobil (merek, model, tahun, kondisi, transmisi, budget)\n• Memberi kontak, alamat, dan jam operasional showroom\n• Info jual mobil dan kredit\n\nContoh: "carikan Toyota Avanza 2025" atau "mobil bekas matic di bawah 300 juta".',
          actions: quickActions,
        });
        break;

      case "contact":
        addBot({
          text: "Ini kontak showroom kami. Silakan hubungi kapan saja:",
          contact: true,
        });
        break;

      case "location":
        addBot({
          text:
            SHOWROOM.address || SHOWROOM.mapsUrl
              ? "Berikut lokasi showroom kami:"
              : "Untuk alamat lengkap showroom, silakan hubungi tim kami lewat WhatsApp ya:",
          contact: true,
        });
        break;

      case "hours":
        addBot({
          text: SHOWROOM.openingHours
            ? "Berikut jam operasional showroom kami:"
            : "Untuk jam operasional terbaru, silakan hubungi tim kami lewat WhatsApp ya:",
          contact: true,
        });
        break;

      case "sell":
        addBot({
          text: "Tentu, kami menerima penjualan mobil Anda. Kirimkan data mobilnya (merek, tipe, tahun, kilometer, dan foto) lewat WhatsApp, tim kami akan membantu proses penawarannya.",
          actions: [
            {
              type: "link",
              label: "Jual mobil via WhatsApp",
              href: buildWhatsAppUrl("Halo, saya ingin menjual mobil saya."),
              external: true,
            },
          ],
        });
        break;

      case "financing":
        addBot({
          text: "Untuk simulasi kredit, DP, dan cicilan, tim kami yang akan membantu langsung lewat WhatsApp supaya hitungannya sesuai unit yang Anda pilih.",
          actions: [
            {
              type: "link",
              label: "Tanya kredit via WhatsApp",
              href: buildWhatsAppUrl(
                "Halo, saya ingin menanyakan simulasi kredit mobil.",
              ),
              external: true,
            },
          ],
        });
        break;

      default:
        addBot({
          text: "Maaf, saya hanya bisa membantu seputar mobil dan layanan showroom ini, seperti mencari unit, harga, stok, kontak, atau jual mobil. Untuk pertanyaan di luar itu saya belum bisa membantu.",
          actions: quickActions,
        });
    }
  };

  const send = async (raw: string) => {
    const content = raw.trim().slice(0, MAX_INPUT_LENGTH);
    if (!content || busyRef.current) return;

    busyRef.current = true;
    setInput("");
    addUser(content);
    setIsTyping(true);

    try {
      await respond(content);
    } catch (error) {
      console.error("Chat error:", error);
      addBot({
        text: "Maaf, terjadi kendala. Silakan coba lagi sebentar lagi.",
      });
    } finally {
      setIsTyping(false);
      busyRef.current = false;
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    send(input);
  };

  /* ------------------------------ Render ------------------------------ */

  const renderAction = (action: ChatAction, index: number) => {
    if (action.type === "prompt") {
      return (
        <button
          key={`${action.label}-${index}`}
          type="button"
          disabled={isTyping}
          onClick={() => send(action.prompt)}
          className={`${CHIP_CLASS} disabled:cursor-not-allowed disabled:opacity-60`}
        >
          {action.label}
        </button>
      );
    }

    if (action.external) {
      return (
        <a
          key={`${action.label}-${index}`}
          href={action.href}
          target="_blank"
          rel="noopener noreferrer"
          className={CHIP_CLASS}
        >
          {action.label}
        </a>
      );
    }

    return (
      <Link
        key={`${action.label}-${index}`}
        href={action.href}
        onClick={closePanel}
        className={CHIP_CLASS}
      >
        {action.label}
      </Link>
    );
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.section
            role="dialog"
            aria-label="Asisten virtual showroom"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-[5.5rem] right-4 z-[45] flex h-[min(70vh,600px)] w-[calc(100vw-2rem)] flex-col overflow-hidden border border-line bg-surface shadow-2xl sm:bottom-[6.5rem] sm:right-6 sm:w-[24rem]"
          >
            <header className="flex items-center justify-between gap-3 border-b-4 border-accent bg-secondary px-4 py-3 text-primary">
              <div className="min-w-0">
                <h2 className="truncate text-sm font-extrabold uppercase italic tracking-[0.15em] text-accent">
                  Asisten ai
                </h2>
                <p className="truncate text-[11px] text-primary/80">
                  Cari mobil, harga, dan kontak showroom
                </p>
              </div>

              <button
                type="button"
                onClick={closePanel}
                aria-label="Tutup chat"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center text-primary transition-colors hover:text-accent"
              >
                <FontAwesomeIcon icon={faXmark} style={ICON_STYLE} />
              </button>
            </header>

            <div
              ref={listRef}
              role="log"
              aria-live="polite"
              className="custom-scrollbar flex-1 space-y-3 overflow-y-auto p-3"
            >
              {messages.map((message) =>
                message.role === "user" ? (
                  <div key={message.id} className="flex justify-end">
                    <p className="max-w-[85%] whitespace-pre-line break-words bg-secondary px-3 py-2 text-[13px] leading-relaxed text-primary">
                      {message.text}
                    </p>
                  </div>
                ) : (
                  <div
                    key={message.id}
                    className="flex flex-col items-start gap-2"
                  >
                    <p className="max-w-[90%] whitespace-pre-line break-words border border-line bg-primary px-3 py-2 text-[13px] leading-relaxed text-ink">
                      {message.text}
                    </p>

                    {message.cars && message.cars.length > 0 && (
                      <div className="flex w-full flex-col gap-2">
                        {message.cars.map((car) => (
                          <ChatCarCard
                            key={car.id}
                            car={car}
                            onNavigate={closePanel}
                          />
                        ))}
                      </div>
                    )}

                    {message.contact && <ContactCard />}

                    {message.actions && message.actions.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {message.actions.map(renderAction)}
                      </div>
                    )}
                  </div>
                ),
              )}

              {isTyping && <TypingDots />}
            </div>

            <form
              onSubmit={handleSubmit}
              className="border-t border-line bg-primary p-2"
            >
              <div className="flex gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  maxLength={MAX_INPUT_LENGTH}
                  placeholder="Ketik pesan, mis. carikan Avanza 2025"
                  aria-label="Pesan"
                  className="h-11 min-w-0 flex-1 border border-line px-3 text-[16px] text-ink outline-none transition-colors placeholder:text-muted focus:border-secondary sm:text-sm"
                />

                <button
                  type="submit"
                  disabled={isTyping || !input.trim()}
                  aria-label="Kirim pesan"
                  className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center bg-accent text-secondary transition-colors hover:bg-accent-dark disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <FontAwesomeIcon icon={faPaperPlane} style={ICON_STYLE} />
                </button>
              </div>

              <p className="mt-1.5 text-center text-[10px] text-muted">
                Asisten otomatis, hanya menjawab seputar mobil di showroom ini.
              </p>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? "Tutup chat" : "Buka chat asisten mobil"}
        className="fixed bottom-4 right-4 z-[45] flex h-14 cursor-pointer items-center justify-center gap-2 bg-accent px-4 text-secondary shadow-lg transition-colors hover:bg-accent-dark focus:outline-none focus:ring-2 focus:ring-secondary focus:ring-offset-2 sm:bottom-6 sm:right-6"
      >
        <FontAwesomeIcon
          icon={isOpen ? faXmark : faCommentDots}
          style={{ width: "1.25rem", height: "1.25rem" }}
        />
        <span className="hidden text-xs font-extrabold uppercase italic tracking-wider sm:inline">
          {isOpen ? "Tutup" : "Tanya AI"}
        </span>
      </button>
    </>
  );
}
