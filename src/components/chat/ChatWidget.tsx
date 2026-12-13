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
  faRotateRight,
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
  analyzeMessage,
  describeYear,
  detectDetailTopics,
  detectIntent,
  mergeCriteria,
  pickIndex,
  summarizeCriteria,
  type ChatVocab,
  type DetailTopic,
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

/** Pencarian terakhir, dipakai untuk "tampilkan lagi". */
interface LastSearch {
  used: SearchCriteria;
  offset: number;
  total: number;
}

/** Yang disimpan di browser supaya percakapan tidak hilang saat chat ditutup/halaman berpindah. */
interface StoredChat {
  version: 1;
  savedAt: number;
  messages: ChatMessage[];
  lastCriteria: SearchCriteria | null;
  lastSearch: LastSearch | null;
  lastCars: Car[];
  focusCar: Car | null;
}

/* ------------------------------ Konstanta ------------------------------ */

const MAX_INPUT_LENGTH = 200;
const REPLY_DELAY_MS = 700;

const STORAGE_KEY = "chatbot:showroom:v1";
const STORAGE_TTL_MS = 24 * 60 * 60 * 1000; // percakapan disimpan 24 jam
const MAX_STORED_MESSAGES = 40;

const ORDINAL_WORDS = ["pertama", "kedua", "ketiga", "keempat"];

const ICON_STYLE = { width: "1rem", height: "1rem" } as const;

const quickActions: ChatAction[] = QUICK_REPLIES.map((prompt) => ({
  type: "prompt",
  label: prompt,
  prompt,
}));

const GREETING_MESSAGE: ChatMessage = {
  id: 0,
  role: "bot",
  text: `Halo! Saya asisten virtual Anda, nama Saya ${SHOWROOM.name}. Saya bisa membantu mencarikan mobil, mengecek stok dan harga, atau memberikan kontak showroom. Mau cari mobil apa?`,
  actions: quickActions,
};

const delay = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

/* ------------------------------ Penyimpanan percakapan ------------------------------ */

const CAR_FIELDS = [
  "id",
  "slug",
  "title",
  "brand",
  "model",
  "year",
  "condition",
  "mileage",
  "transmission",
  "price",
  "discount_price",
  "image_url",
] as const;

/** Simpan hanya data yang dipakai kartu mobil, supaya penyimpanan tetap kecil. */
function slimCar(car: Car): Car {
  const source = car as unknown as Record<string, unknown>;
  const slim: Record<string, unknown> = {};

  for (const key of CAR_FIELDS) {
    if (source[key] !== undefined) slim[key] = source[key];
  }
  if (Array.isArray(car.images)) slim.images = car.images.slice(0, 1);

  return slim as unknown as Car;
}

function loadChat(): StoredChat | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const data = JSON.parse(raw) as Partial<StoredChat>;

    if (
      data.version !== 1 ||
      typeof data.savedAt !== "number" ||
      Date.now() - data.savedAt > STORAGE_TTL_MS ||
      !Array.isArray(data.messages) ||
      data.messages.length === 0 ||
      !data.messages.every(
        (message) =>
          message &&
          typeof message.id === "number" &&
          typeof message.text === "string" &&
          (message.role === "user" || message.role === "bot"),
      )
    ) {
      window.localStorage.removeItem(STORAGE_KEY);
      return null;
    }

    return {
      version: 1,
      savedAt: data.savedAt,
      messages: data.messages,
      lastCriteria: data.lastCriteria ?? null,
      lastSearch: data.lastSearch ?? null,
      lastCars: Array.isArray(data.lastCars) ? data.lastCars : [],
      focusCar: data.focusCar ?? null,
    };
  } catch {
    return null;
  }
}

function saveChat(state: Omit<StoredChat, "version" | "savedAt">) {
  try {
    const payload: StoredChat = {
      version: 1,
      savedAt: Date.now(),
      ...state,
      messages: state.messages
        .slice(-MAX_STORED_MESSAGES)
        .map((message) =>
          message.cars
            ? { ...message, cars: message.cars.map(slimCar) }
            : message,
        ),
      lastCars: state.lastCars.map(slimCar),
      focusCar: state.focusCar ? slimCar(state.focusCar) : null,
    };

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Penyimpanan penuh atau diblokir: percakapan tetap jalan tanpa disimpan.
  }
}

function clearStoredChat() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // abaikan
  }
}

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

const carTitle = (car: Car) => car.title || `${car.brand} ${car.model}`.trim();

const truncate = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max - 1)}…` : text;

const whatsappAction = (
  text: string,
  label = "Tanya via WhatsApp",
): ChatAction => ({
  type: "link",
  label,
  href: buildWhatsAppUrl(text),
  external: true,
});

const carInquiry = (car: Car, extra = "Apakah masih tersedia?") =>
  `Halo, saya tertarik dengan ${carTitle(car)} (${car.year}) di ${SHOWROOM.name}. ${extra}`;

/** Jawaban singkat tentang satu unit, dari data yang memang ada. */
function buildDetailText(car: Car, topics: DetailTopic[]) {
  const price = car.price || 0;
  const finalPrice = getFinalPrice(price, car.discount_price || 0);
  const hasDiscount = finalPrice < price;

  const asked: DetailTopic[] =
    topics.length > 0
      ? topics
      : ["price", "mileage", "transmission", "year", "condition"];

  const lines: string[] = [];
  let needsTeam = false;

  for (const topic of asked) {
    switch (topic) {
      case "price":
        lines.push(
          price > 0
            ? `• Harga: ${formatIdr(finalPrice)}${hasDiscount ? ` (harga normal ${formatIdr(price)})` : ""}`
            : "• Harga: silakan hubungi tim kami",
        );
        break;

      case "mileage": {
        const mileage = formatMileage(car.mileage);
        if (mileage) lines.push(`• Kilometer: ${mileage}`);
        else {
          lines.push("• Kilometer: belum tercatat di data saya");
          needsTeam = true;
        }
        break;
      }

      case "transmission": {
        const transmission = formatTransmission(car.transmission);
        const label =
          transmission === "AT"
            ? "Matic (AT)"
            : transmission === "MT"
              ? "Manual (MT)"
              : transmission;
        if (label) lines.push(`• Transmisi: ${label}`);
        else {
          lines.push("• Transmisi: belum tercatat di data saya");
          needsTeam = true;
        }
        break;
      }

      case "year":
        lines.push(`• Tahun: ${car.year}`);
        break;

      case "condition":
        lines.push(`• Kondisi: ${CONDITION_LABELS[car.condition]}`);
        break;

      default:
        needsTeam = true;
    }
  }

  if (needsTeam) {
    lines.push(
      "Untuk info lainnya (warna, surat-surat, riwayat servis, dan sebagainya), tim kami bisa menjawabnya lewat WhatsApp.",
    );
  }

  return [`Untuk ${carTitle(car)}:`, ...lines].join("\n");
}

/** Kriteria yang dilonggarkan, supaya pengguna tahu kenapa hasilnya sedikit berbeda. */
function describeDropped(wanted: SearchCriteria, used: SearchCriteria) {
  const dropped: string[] = [];

  if (wanted.year && !used.year) dropped.push(`tahun ${describeYear(wanted)}`);
  if (
    (wanted.minPrice || wanted.maxPrice) &&
    !used.minPrice &&
    !used.maxPrice
  ) {
    dropped.push("budget");
  }
  if (wanted.maxKm && !used.maxKm) dropped.push("jarak tempuh");
  if (wanted.condition && !used.condition) {
    dropped.push(`kondisi ${CONDITION_LABELS[wanted.condition].toLowerCase()}`);
  }
  if (wanted.transmission && !used.transmission) {
    dropped.push(
      `transmisi ${wanted.transmission === "automatic" ? "matic" : "manual"}`,
    );
  }
  if (wanted.fuel && !used.fuel) dropped.push("jenis bahan bakar");

  return dropped;
}

const joinList = (items: string[]) =>
  items.length > 1
    ? `${items.slice(0, -1).join(", ")} dan ${items[items.length - 1]}`
    : (items[0] ?? "");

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

  const title = carTitle(car);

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
  const [hydrated, setHydrated] = useState(false);

  const idRef = useRef(0);
  const busyRef = useRef(false);
  const vocabRef = useRef<ChatVocab | null>(null);

  // Konteks percakapan: apa yang terakhir dicari, ditampilkan, dan dibahas.
  const lastCriteriaRef = useRef<SearchCriteria | null>(null);
  const lastSearchRef = useRef<LastSearch | null>(null);
  const lastCarsRef = useRef<Car[]>([]);
  const focusCarRef = useRef<Car | null>(null);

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

  const resetChat = (note?: string) => {
    idRef.current = 0;
    lastCriteriaRef.current = null;
    lastSearchRef.current = null;
    lastCarsRef.current = [];
    focusCarRef.current = null;

    clearStoredChat();
    setInput("");
    setMessages([
      note
        ? { ...GREETING_MESSAGE, text: `${note} ${GREETING_MESSAGE.text}` }
        : GREETING_MESSAGE,
    ]);
  };

  // Pulihkan percakapan yang tersimpan (tetap ada walau chat ditutup atau halaman berpindah).
  // Dipanggil dari event handler saat chat pertama kali dibuka, bukan dari effect.
  const restoreChat = () => {
    if (hydrated) return;

    const stored = loadChat();

    if (stored) {
      idRef.current = stored.messages.reduce(
        (max, message) => Math.max(max, message.id),
        0,
      );
      lastCriteriaRef.current = stored.lastCriteria;
      lastSearchRef.current = stored.lastSearch;
      lastCarsRef.current = stored.lastCars;
      focusCarRef.current = stored.focusCar;
      setMessages(stored.messages);
    }

    setHydrated(true);
  };

  const toggleOpen = () => {
    restoreChat();
    setIsOpen((prev) => !prev);
  };

  // Simpan setiap ada pesan baru (setelah pemulihan selesai, supaya tidak menimpa data lama).
  useEffect(() => {
    if (!hydrated) return;

    if (messages.length <= 1) {
      clearStoredChat();
      return;
    }

    saveChat({
      messages,
      lastCriteria: lastCriteriaRef.current,
      lastSearch: lastSearchRef.current,
      lastCars: lastCarsRef.current,
      focusCar: focusCarRef.current,
    });
  }, [messages, hydrated]);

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

  // Saat dibuka kembali, langsung tampilkan pesan terbaru tanpa animasi.
  useEffect(() => {
    if (!isOpen) return;

    const frame = requestAnimationFrame(() => {
      const list = listRef.current;
      if (list) list.scrollTop = list.scrollHeight;
    });

    return () => cancelAnimationFrame(frame);
  }, [isOpen]);

  // Gulir otomatis ke pesan terbaru.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    list.scrollTo({ top: list.scrollHeight, behavior: "smooth" });
  }, [messages, isTyping, isOpen]);

  /* ------------------------------ Balasan ------------------------------ */

  const respondSearch = async (content: string, vocab: ChatVocab) => {
    const analysis = analyzeMessage(content, vocab);
    const criteria = mergeCriteria(
      analysis.criteria,
      lastCriteriaRef.current,
      content,
      vocab,
    );
    const label = summarizeCriteria(criteria);

    // Ada typo yang diperbaiki: beri tahu supaya pengguna bisa mengoreksi kalau salah tebak.
    const fixNote =
      analysis.fixes.length > 0
        ? `Saya kira maksud Anda ${joinList(analysis.fixes)}. `
        : "";

    addBot({
      text: label
        ? `${fixNote}Baik, tunggu sebentar ya, saya carikan ${label}...`
        : `${fixNote}Baik, tunggu sebentar ya, saya cek unit yang tersedia...`,
    });

    const [result] = await Promise.all([
      findCars(criteria),
      delay(REPLY_DELAY_MS),
    ]);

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
      lastCarsRef.current = [];
      lastSearchRef.current = null;
      focusCarRef.current = null;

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

    lastCarsRef.current = result.cars;
    lastSearchRef.current = {
      used: result.used,
      offset: result.cars.length,
      total: result.total,
    };
    // Hanya satu unit: pertanyaan berikutnya ("harganya berapa?") pasti tentang unit itu.
    focusCarRef.current = result.cars.length === 1 ? result.cars[0] : null;

    let text: string;

    if (result.relaxed) {
      const dropped = describeDropped(criteria, result.used);

      text = `Unit ${label} dengan ${joinList(dropped) || "kriteria"} tersebut belum tersedia. Tapi ada ${result.total} unit ${usedLabel} yang mungkin cocok:`;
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
        type: "prompt",
        label: "Tampilkan lagi",
        prompt: "Tampilkan lagi",
      });
      actions.push({
        type: "link",
        label: "Lihat semua hasil",
        href: buildInventoryLink(result.used),
      });
    }
    actions.push(whatsappAction(inquiry));

    addBot({ text, cars: result.cars, actions });
  };

  /** "Tampilkan lagi" / "ada yang lain?": halaman berikutnya dari pencarian terakhir. */
  const respondMore = async (content: string, vocab: ChatVocab) => {
    const last = lastSearchRef.current;

    if (!last) {
      await respondSearch(content, vocab);
      return;
    }

    if (last.offset >= last.total) {
      addBot({
        text: "Itu semua unit yang sesuai dengan kriteria tadi. Coba ubah kriterianya (misalnya budget atau tahun), atau tanyakan ke tim kami kalau ada unit yang ingin dicarikan.",
        actions: [
          {
            type: "link",
            label: "Lihat semua inventaris",
            href: buildInventoryLink({ keywords: [] }),
          },
          whatsappAction("Halo, saya ingin menanyakan stok mobil."),
        ],
      });
      return;
    }

    addBot({ text: "Baik, saya carikan unit lainnya..." });

    const [result] = await Promise.all([
      findCars(last.used, last.offset),
      delay(REPLY_DELAY_MS),
    ]);

    if (!result || result.cars.length === 0) {
      addBot({
        text: "Maaf, sepertinya sedang ada kendala saat mengambil data unit. Coba lagi sebentar lagi, atau hubungi tim kami langsung.",
        actions: [whatsappAction("Halo, saya ingin menanyakan stok mobil.")],
      });
      return;
    }

    const nextOffset = last.offset + result.cars.length;
    const remaining = Math.max(0, result.total - nextOffset);

    lastCarsRef.current = result.cars;
    lastSearchRef.current = {
      used: last.used,
      offset: nextOffset,
      total: result.total,
    };
    focusCarRef.current = result.cars.length === 1 ? result.cars[0] : null;

    const actions: ChatAction[] = [];
    if (remaining > 0) {
      actions.push({
        type: "prompt",
        label: "Tampilkan lagi",
        prompt: "Tampilkan lagi",
      });
    }
    actions.push({
      type: "link",
      label: "Lihat semua hasil",
      href: buildInventoryLink(last.used),
    });

    addBot({
      text:
        remaining > 0
          ? `Ini ${result.cars.length} unit lainnya, masih ada ${remaining} unit lagi.`
          : `Ini ${result.cars.length} unit terakhir yang sesuai.`,
      cars: result.cars,
      actions,
    });
  };

  const respond = async (content: string) => {
    const vocab = await ensureVocab();
    const intent = detectIntent(content, vocab, {
      hasCriteria: lastCriteriaRef.current !== null,
      shownCount: lastCarsRef.current.length,
      hasFocus: focusCarRef.current !== null,
    });

    if (intent === "search") {
      await respondSearch(content, vocab);
      return;
    }

    if (intent === "more") {
      await respondMore(content, vocab);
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

      case "ack":
        addBot({
          text: "Siap! Kalau mau cari mobil lain, tinggal ketik merek, budget, atau tahunnya ya.",
          actions: quickActions,
        });
        break;

      case "help":
        addBot({
          text: 'Saya bisa membantu:\n• Mencari mobil (merek, model, tahun, kondisi, transmisi, budget, jenis seperti MPV/SUV)\n• Melanjutkan pencarian, mis. "yang matic", "yang lebih murah", "kalau Honda?"\n• Menjawab soal unit yang ditampilkan, mis. "yang kedua" atau "kilometernya berapa?"\n• Memberi kontak, alamat, dan jam operasional showroom\n• Info jual mobil, kredit, dan nego\n\nContoh: "carikan Toyota Avanza 2025" atau "mobil bekas matic di bawah 300 juta". Salah ketik sedikit tidak masalah.',
          actions: quickActions,
        });
        break;

      case "clear":
        resetChat("Percakapan sudah dihapus.");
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

      case "financing": {
        const car = focusCarRef.current;

        addBot({
          text: car
            ? `Untuk simulasi kredit, DP, dan cicilan ${carTitle(car)}, tim kami yang akan membantu langsung lewat WhatsApp supaya hitungannya pas.`
            : "Untuk simulasi kredit, DP, dan cicilan, tim kami yang akan membantu langsung lewat WhatsApp supaya hitungannya sesuai unit yang Anda pilih.",
          actions: [
            whatsappAction(
              car
                ? carInquiry(
                    car,
                    "Saya ingin menanyakan simulasi kredit unit ini.",
                  )
                : "Halo, saya ingin menanyakan simulasi kredit mobil.",
              "Tanya kredit via WhatsApp",
            ),
          ],
        });
        break;
      }

      case "negotiate": {
        const car = focusCarRef.current;
        const criteria = lastCriteriaRef.current;
        const subject = car
          ? carTitle(car)
          : criteria
            ? summarizeCriteria(criteria)
            : "";

        addBot({
          text: subject
            ? `Untuk nego harga, test drive, atau survey ${subject}, tim kami siap membantu lewat WhatsApp ya.`
            : "Untuk nego harga, test drive, atau survey langsung ke showroom, tim kami siap membantu lewat WhatsApp ya.",
          contact: true,
          actions: [
            whatsappAction(
              car
                ? carInquiry(
                    car,
                    "Saya ingin nego harga / test drive unit ini.",
                  )
                : `Halo, saya ingin nego harga / test drive${subject ? ` ${subject}` : ""} di ${SHOWROOM.name}.`,
              "Nego via WhatsApp",
            ),
          ],
        });
        break;
      }

      case "pick": {
        const shown = lastCarsRef.current;
        const index = pickIndex(content, vocab, shown.length);
        const car = typeof index === "number" ? shown[index] : undefined;

        if (!car) {
          addBot({
            text:
              shown.length > 0
                ? "Unit yang mana ya? Pilih salah satu dari daftar tadi:"
                : "Unit yang mana ya? Sebutkan merek atau modelnya, nanti saya carikan.",
            actions: shown.slice(0, ORDINAL_WORDS.length).map((item, i) => ({
              type: "prompt" as const,
              label: `${i + 1}. ${truncate(carTitle(item), 26)}`,
              prompt: `yang ${ORDINAL_WORDS[i]}`,
            })),
          });
          break;
        }

        focusCarRef.current = car;

        addBot({
          text: `Baik, ini ${carTitle(car)}. Mau tanya soal apa? Harga, kilometer, nego, atau survey langsung.`,
          cars: [car],
          actions: [
            {
              type: "prompt",
              label: "Harganya berapa?",
              prompt: "Harganya berapa?",
            },
            {
              type: "prompt",
              label: "Kilometernya berapa?",
              prompt: "Kilometernya berapa?",
            },
            { type: "prompt", label: "Bisa nego?", prompt: "Bisa nego?" },
            whatsappAction(carInquiry(car)),
          ],
        });
        break;
      }

      case "detail": {
        const car = focusCarRef.current;

        if (!car) {
          addBot({
            text: "Unit yang mana ya? Sebutkan merek atau modelnya, nanti saya carikan.",
            actions: quickActions,
          });
          break;
        }

        const topics = detectDetailTopics(analyzeMessage(content, vocab).text);

        addBot({
          text: buildDetailText(car, topics),
          actions: [
            {
              type: "link",
              label: "Lihat detail unit",
              href: `/cars/${car.slug || car.id}`,
            },
            whatsappAction(carInquiry(car, `Saya ingin bertanya: ${content}`)),
          ],
        });
        break;
      }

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

  const lastMessageId = messages[messages.length - 1]?.id;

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
            className="fixed inset-x-3 bottom-24 top-20 z-[45] mt-auto flex max-h-[600px] flex-col overflow-hidden border border-line bg-surface shadow-2xl sm:bottom-[6.5rem] sm:left-auto sm:right-6 sm:top-auto sm:h-[min(600px,calc(100dvh-12rem))] sm:w-[24rem]"
          >
            <header className="flex shrink-0 items-center justify-between gap-3 border-b-4 border-accent bg-secondary px-4 py-3 text-primary">
              <div className="min-w-0">
                <h2 className="truncate text-sm font-extrabold uppercase italic tracking-[0.15em] text-accent">
                  Tanya Mobi
                </h2>
                <p className="truncate text-[11px] text-primary/80">
                  Cari mobil, harga, dan kontak showroom
                </p>
              </div>

              <div className="flex shrink-0 items-center">
                <button
                  type="button"
                  onClick={() => resetChat()}
                  disabled={isTyping || messages.length <= 1}
                  aria-label="Mulai percakapan baru"
                  title="Mulai percakapan baru"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center text-primary transition-colors hover:text-accent disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-primary"
                >
                  <FontAwesomeIcon icon={faRotateRight} style={ICON_STYLE} />
                </button>

                <button
                  type="button"
                  onClick={closePanel}
                  aria-label="Tutup chat"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center text-primary transition-colors hover:text-accent"
                >
                  <FontAwesomeIcon icon={faXmark} style={ICON_STYLE} />
                </button>
              </div>
            </header>

            <div
              ref={listRef}
              role="log"
              aria-live="polite"
              className="custom-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-3"
            >
              {messages.map((message) => {
                if (message.role === "user") {
                  return (
                    <div key={message.id} className="flex justify-end">
                      <p className="max-w-[85%] whitespace-pre-line break-words bg-secondary px-3 py-2 text-[13px] leading-relaxed text-primary">
                        {message.text}
                      </p>
                    </div>
                  );
                }

                const actions = message.actions?.filter(
                  (action) =>
                    action.type !== "prompt" || message.id === lastMessageId,
                );

                return (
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

                    {actions && actions.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {actions.map(renderAction)}
                      </div>
                    )}
                  </div>
                );
              })}

              {isTyping && <TypingDots />}
            </div>

            <form
              onSubmit={handleSubmit}
              className="shrink-0 border-t border-line bg-primary p-2"
            >
              <div className="flex gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  maxLength={MAX_INPUT_LENGTH}
                  placeholder="Ketik pesan"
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
        onClick={toggleOpen}
        aria-expanded={isOpen}
        aria-label={isOpen ? "Tutup chat" : "Buka chat asisten mobil"}
        className={`fixed bottom-24 right-4 z-[45] flex h-14 cursor-pointer items-center justify-center gap-2 bg-accent px-4 text-secondary shadow-lg transition-colors hover:bg-accent-dark focus:outline-none focus:ring-2 focus:ring-secondary focus:ring-offset-2 sm:bottom-6 sm:right-6 ${
          isOpen ? "max-sm:hidden" : ""
        }`}
      >
        <FontAwesomeIcon
          icon={isOpen ? faXmark : faCommentDots}
          style={{ width: "1.25rem", height: "1.25rem" }}
        />
        <span className="hidden text-xs font-extrabold uppercase italic tracking-wider sm:inline">
          {isOpen ? "Tutup" : "Tanya Mobi"}
        </span>
      </button>
    </>
  );
}
