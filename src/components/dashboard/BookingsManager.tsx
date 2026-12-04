"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Image from "next/image";
import FontAwesomeIcon from "@/components/common/FontAwesomeIcon";
import {
  faCalendarCheck,
  faCar,
  faCheck,
  faCheckDouble,
  faCommentDots,
  faTrash,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { createClient } from "@/lib/supabase/client";
import {
  clearCompletedBookings,
  deleteBooking,
  updateBookingStatus,
} from "@/lib/actions/booking";
import { normalizePhone } from "@/lib/validations/booking";
import {
  BOOKING_STATUS_LABEL,
  BOOKING_TYPE_LABEL,
  type Booking,
  type BookingStatus,
  type BookingType,
} from "@/types/bookings";

type StatusFilter = "all" | BookingStatus;
type TypeFilter = "all" | BookingType;
type Connection = "connecting" | "live" | "offline";
type ToastKind = "info" | "success" | "error";

interface Toast {
  id: number;
  kind: ToastKind;
  text: string;
}

const BULK_CONFIRM_ID = "bulk-completed";

const STATUS_BADGE: Record<BookingStatus, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  accepted: "bg-emerald-50 text-emerald-700 border-emerald-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
  completed: "bg-neutral-100 text-neutral-600 border-neutral-200",
};

const TOAST_STYLE: Record<ToastKind, string> = {
  info: "border-blue-200 bg-blue-50 text-blue-800",
  success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  error: "border-red-200 bg-red-50 text-red-800",
};

/* ----------------------------- helpers ----------------------------- */

const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  });

const formatRupiah = (value: number | null) =>
  value ? `Rp ${Number(value).toLocaleString("id-ID")}` : "-";

function timeAgo(iso: string, now: number) {
  const minutes = Math.max(
    0,
    Math.floor((now - new Date(iso).getTime()) / 60000),
  );
  if (minutes < 1) return "Baru saja";
  if (minutes < 60) return `${minutes} menit lalu`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;
  return `${Math.floor(hours / 24)} hari lalu`;
}

function buildReplyUrl(b: Booking) {
  const type = BOOKING_TYPE_LABEL[b.type].toLowerCase();
  const when = formatDateTime(b.schedule_at);
  let text: string;

  if (b.status === "accepted") {
    text = `Halo ${b.customer_name}, ${type} untuk ${b.car_title} pada ${when} sudah kami konfirmasi. Kami tunggu kedatangannya di showroom.`;
  } else if (b.status === "rejected") {
    text = `Halo ${b.customer_name}, mohon maaf, permintaan ${type} untuk ${b.car_title} pada ${when} tidak dapat kami proses karena stok unit tersebut sedang habis. Silakan hubungi kami jika Anda ingin melihat unit lain yang tersedia.`;
  } else {
    text = `Halo ${b.customer_name}, kami menerima permintaan ${type} untuk ${b.car_title} pada ${when}. Mohon konfirmasi apakah jadwal tersebut sudah sesuai.`;
  }

  return `https://wa.me/${normalizePhone(b.customer_phone)}?text=${encodeURIComponent(text)}`;
}

function playBeep() {
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
    osc.onended = () => void ctx.close();
  } catch {
    // browser memblokir audio sebelum ada interaksi; abaikan
  }
}

/* ------------------- preferensi suara (localStorage) ------------------- */

const SOUND_KEY = "bookings:sound";
const SOUND_EVENT = "bookings:sound-change";

function subscribeSound(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(SOUND_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(SOUND_EVENT, onChange);
  };
}

function getSoundSnapshot() {
  try {
    return localStorage.getItem(SOUND_KEY) !== "0";
  } catch {
    return true;
  }
}

const getSoundServerSnapshot = () => true;

function saveSoundPreference(next: boolean) {
  try {
    localStorage.setItem(SOUND_KEY, next ? "1" : "0");
  } catch {
    // localStorage tidak tersedia
  }
  window.dispatchEvent(new Event(SOUND_EVENT));
}

/* ----------------------------- component ----------------------------- */

interface BookingsManagerProps {
  initialBookings: Booking[];
}

export default function BookingsManager({
  initialBookings,
}: BookingsManagerProps) {
  const [bookings, setBookings] = useState<Booking[]>(initialBookings);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [search, setSearch] = useState("");
  const [connection, setConnection] = useState<Connection>("connecting");
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const soundOn = useSyncExternalStore(
    subscribeSound,
    getSoundSnapshot,
    getSoundServerSnapshot,
  );
  const [now, setNow] = useState(() => Date.now());

  const soundRef = useRef(soundOn);
  const wasOfflineRef = useRef(false);

  /* ---- util ---- */

  const showToast = useCallback((kind: ToastKind, text: string) => {
    setToast({ id: Date.now(), kind, text });
  }, []);

  const setBusy = useCallback((id: string, on: boolean) => {
    setBusyIds((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  const refetch = useCallback(async () => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("bookings")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(300);
    if (!error && data) setBookings(data as Booking[]);
  }, []);

  /* ---- preferensi suara ---- */

  useEffect(() => {
    soundRef.current = soundOn;
  }, [soundOn]);

  const toggleSound = () => saveSoundPreference(!soundOn);

  /* ---- timer: "x menit lalu" ---- */

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  /* ---- toast auto-hide & konfirmasi hapus auto-reset ---- */

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!confirmId) return;
    const t = setTimeout(() => setConfirmId(null), 3500);
    return () => clearTimeout(t);
  }, [confirmId]);

  /* ---- REALTIME ---- */

  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel("bookings-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "bookings" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const row = payload.new as Booking;
            setBookings((prev) =>
              prev.some((b) => b.id === row.id) ? prev : [row, ...prev],
            );
            showToast(
              "info",
              `${BOOKING_TYPE_LABEL[row.type]} baru dari ${row.customer_name}`,
            );
            if (soundRef.current) playBeep();
          } else if (payload.eventType === "UPDATE") {
            const row = payload.new as Booking;
            setBookings((prev) => prev.map((b) => (b.id === row.id ? row : b)));
          } else if (payload.eventType === "DELETE") {
            const oldId = (payload.old as { id?: string }).id;
            if (oldId)
              setBookings((prev) => prev.filter((b) => b.id !== oldId));
          }
        },
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          setConnection("live");
          // sinkron ulang jika sempat terputus (event yang terlewat)
          if (wasOfflineRef.current) {
            wasOfflineRef.current = false;
            void refetch();
          }
        } else if (
          status === "CHANNEL_ERROR" ||
          status === "TIMED_OUT" ||
          status === "CLOSED"
        ) {
          wasOfflineRef.current = true;
          setConnection("offline");
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [refetch, showToast]);

  /* ---- aksi admin ---- */

  const handleStatus = useCallback(
    async (booking: Booking, status: BookingStatus) => {
      setBusy(booking.id, true);
      setBookings((prev) =>
        prev.map((b) => (b.id === booking.id ? { ...b, status } : b)),
      );

      try {
        const result = await updateBookingStatus(booking.id, status);
        if (!result.ok) {
          setBookings((prev) =>
            prev.map((b) => (b.id === booking.id ? booking : b)),
          );
          showToast("error", result.error);
        } else {
          showToast("success", `Status: ${BOOKING_STATUS_LABEL[status]}`);
        }
      } catch {
        setBookings((prev) =>
          prev.map((b) => (b.id === booking.id ? booking : b)),
        );
        showToast("error", "Gagal mengubah status. Periksa koneksi.");
      } finally {
        setBusy(booking.id, false);
      }
    },
    [setBusy, showToast],
  );

  const handleDelete = useCallback(
    async (id: string) => {
      setConfirmId(null);
      setBusy(id, true);
      setBookings((prev) => prev.filter((b) => b.id !== id));

      try {
        const result = await deleteBooking(id);
        if (!result.ok) {
          showToast("error", result.error);
          await refetch();
        } else {
          showToast("success", "Data booking dihapus.");
        }
      } catch {
        showToast("error", "Gagal menghapus. Periksa koneksi.");
        await refetch();
      } finally {
        setBusy(id, false);
      }
    },
    [refetch, setBusy, showToast],
  );

  const requestDelete = (id: string) => {
    if (confirmId === id) void handleDelete(id);
    else setConfirmId(id);
  };

  const handleClearCompleted = async () => {
    if (confirmId !== BULK_CONFIRM_ID) {
      setConfirmId(BULK_CONFIRM_ID);
      return;
    }
    setConfirmId(null);
    setBookings((prev) => prev.filter((b) => b.status !== "completed"));
    try {
      const result = await clearCompletedBookings();
      if (!result.ok) {
        showToast("error", result.error);
        await refetch();
      } else {
        showToast("success", "Data yang sudah datang dibersihkan.");
      }
    } catch {
      showToast("error", "Gagal membersihkan data.");
      await refetch();
    }
  };

  /* ---- data turunan ---- */

  const counts = useMemo(() => {
    const c: Record<StatusFilter, number> = {
      all: bookings.length,
      pending: 0,
      accepted: 0,
      rejected: 0,
      completed: 0,
    };
    bookings.forEach((b) => {
      c[b.status] += 1;
    });
    return c;
  }, [bookings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter(
      (b) =>
        (statusFilter === "all" || b.status === statusFilter) &&
        (typeFilter === "all" || b.type === typeFilter) &&
        (!q ||
          [
            b.customer_name,
            b.customer_phone,
            b.customer_email,
            b.car_title,
          ].some((v) => v.toLowerCase().includes(q))),
    );
  }, [bookings, statusFilter, typeFilter, search]);

  const tabs: { key: StatusFilter; label: string }[] = [
    { key: "all", label: "Semua" },
    { key: "pending", label: BOOKING_STATUS_LABEL.pending },
    { key: "accepted", label: BOOKING_STATUS_LABEL.accepted },
    { key: "completed", label: BOOKING_STATUS_LABEL.completed },
    { key: "rejected", label: BOOKING_STATUS_LABEL.rejected },
  ];

  const typeChips: { key: TypeFilter; label: string }[] = [
    { key: "all", label: "Semua jenis" },
    { key: "booking", label: "Booking" },
    { key: "testdrive", label: "Test Drive" },
  ];

  const connectionUi: Record<Connection, { dot: string; text: string }> = {
    connecting: { dot: "bg-amber-400", text: "Menyambung..." },
    live: { dot: "bg-emerald-500", text: "Realtime aktif" },
    offline: { dot: "bg-red-500", text: "Terputus, mencoba lagi" },
  };

  /* ---- render ---- */

  return (
    <div className="space-y-6">
      {/* header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-neutral-900 tracking-tight">
            Kelola Booking &amp; Test Drive
          </h1>
          <p className="mt-1 text-xs text-neutral-500">
            Permintaan pelanggan untuk booking dan test drive.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="flex items-center gap-2 rounded-md border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-600">
            <span
              className={`h-2 w-2 rounded-md ${connectionUi[connection].dot} ${
                connection === "live" ? "animate-pulse" : ""
              }`}
            />
            {connectionUi[connection].text}
          </span>
          <button
            type="button"
            onClick={toggleSound}
            className="rounded-md border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-600 transition-colors hover:bg-neutral-50"
          >
            Suara: {soundOn ? "Nyala" : "Mati"}
          </button>
        </div>
      </div>

      {/* tab status */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const active = statusFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors ${
                active
                  ? "border-neutral-900 bg-neutral-900 text-white"
                  : "border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
              }`}
            >
              {tab.label}
              <span
                className={`ml-2 rounded-md px-1.5 py-0.5 text-[10px] ${
                  active
                    ? "bg-white/20 text-white"
                    : tab.key === "pending" && counts.pending > 0
                      ? "bg-amber-100 text-amber-700"
                      : "bg-neutral-100 text-neutral-500"
                }`}
              >
                {counts[tab.key]}
              </span>
            </button>
          );
        })}
      </div>

      {/* filter jenis + pencarian + bersihkan */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-1 rounded-md border border-neutral-200 bg-white p-1">
          {typeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => setTypeFilter(chip.key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                typeFilter === chip.key
                  ? "bg-neutral-100 text-neutral-900"
                  : "text-neutral-500 hover:text-neutral-800"
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama, telepon, email, atau unit..."
          className="min-w-[220px] flex-1 rounded-md border border-neutral-200 bg-white px-3.5 py-2 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
        />

        {counts.completed > 0 && (
          <button
            type="button"
            onClick={handleClearCompleted}
            className={`rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors ${
              confirmId === BULK_CONFIRM_ID
                ? "border-red-600 bg-red-600 text-white"
                : "border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
            }`}
          >
            {confirmId === BULK_CONFIRM_ID
              ? `Yakin hapus ${counts.completed} data?`
              : `Bersihkan yang sudah datang (${counts.completed})`}
          </button>
        )}
      </div>

      {/* daftar */}
      {filtered.length === 0 ? (
        <div className="rounded-md border border-neutral-200 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-neutral-700">
            {bookings.length === 0
              ? "Belum ada permintaan masuk"
              : "Tidak ada data yang cocok"}
          </p>
          <p className="mt-1 text-xs text-neutral-500">
            {bookings.length === 0
              ? "Booking dan test drive dari pelanggan akan muncul di sini secara otomatis."
              : "Coba ubah filter atau kata kunci pencarian."}
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {filtered.map((b) => (
            <BookingCard
              key={b.id}
              booking={b}
              now={now}
              busy={busyIds.has(b.id)}
              confirming={confirmId === b.id}
              onStatus={handleStatus}
              onDelete={requestDelete}
            />
          ))}
        </ul>
      )}

      {/* toast */}
      {toast && (
        <button
          key={toast.id}
          type="button"
          onClick={() => setToast(null)}
          role="status"
          className={`fixed right-4 top-4 z-50 max-w-xs rounded-md border px-4 py-3 text-left text-xs font-semibold shadow-lg ${TOAST_STYLE[toast.kind]}`}
        >
          {toast.text}
        </button>
      )}
    </div>
  );
}

/* ----------------------------- kartu booking ----------------------------- */

interface BookingCardProps {
  booking: Booking;
  now: number;
  busy: boolean;
  confirming: boolean;
  onStatus: (booking: Booking, status: BookingStatus) => void;
  onDelete: (id: string) => void;
}

function BookingCard({
  booking: b,
  now,
  busy,
  confirming,
  onStatus,
  onDelete,
}: BookingCardProps) {
  const isOverdue =
    b.status === "pending" && new Date(b.schedule_at).getTime() < now;

  const actionBtn =
    "flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-50";

  return (
    <li
      className={`rounded-md border bg-white p-4 sm:p-5 ${
        b.status === "pending" ? "border-amber-200" : "border-neutral-200"
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row">
        {/* foto unit */}
        <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-md bg-neutral-100 sm:h-24 sm:w-36">
          {b.car_image ? (
            <Image
              src={b.car_image}
              alt={b.car_title}
              fill
              sizes="(min-width: 640px) 144px, 100vw"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-neutral-300">
              <FontAwesomeIcon icon={faCar} className="h-8 w-8" />
            </div>
          )}
        </div>

        {/* detail */}
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 rounded-md bg-neutral-900 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
              <FontAwesomeIcon
                icon={b.type === "booking" ? faCalendarCheck : faCar}
                className="h-3 w-3"
              />
              {BOOKING_TYPE_LABEL[b.type]}
            </span>
            <span
              className={`rounded-md border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${STATUS_BADGE[b.status]}`}
            >
              {BOOKING_STATUS_LABEL[b.status]}
            </span>
            {isOverdue && (
              <span className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-red-700">
                Jadwal terlewat
              </span>
            )}
            <span
              suppressHydrationWarning
              className="ml-auto text-[11px] text-neutral-400"
            >
              {timeAgo(b.created_at, now)}
            </span>
          </div>

          <div>
            <h3 className="truncate text-sm font-bold text-neutral-900">
              {b.car_title}
            </h3>
            <p className="text-xs text-neutral-500">
              {formatRupiah(b.car_price)}
            </p>
          </div>

          <dl className="grid gap-x-6 gap-y-1.5 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-neutral-400">Nama</dt>
              <dd className="font-semibold text-neutral-800">
                {b.customer_name}
              </dd>
            </div>
            <div>
              <dt className="text-neutral-400">Jadwal</dt>
              <dd className="font-semibold text-neutral-800">
                {formatDateTime(b.schedule_at)}
              </dd>
            </div>
            <div>
              <dt className="text-neutral-400">Telepon / WhatsApp</dt>
              <dd>
                <a
                  href={`tel:+${normalizePhone(b.customer_phone)}`}
                  className="font-semibold text-neutral-800 hover:underline"
                >
                  +{normalizePhone(b.customer_phone)}
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-neutral-400">Email</dt>
              <dd className="truncate">
                <a
                  href={`mailto:${b.customer_email}`}
                  className="font-semibold text-neutral-800 hover:underline"
                >
                  {b.customer_email}
                </a>
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-neutral-400">Alamat</dt>
              <dd className="font-medium text-neutral-800">
                {b.customer_address}
              </dd>
            </div>
            {b.notes && (
              <div className="sm:col-span-2">
                <dt className="text-neutral-400">Catatan</dt>
                <dd className="font-medium text-neutral-800">{b.notes}</dd>
              </div>
            )}
          </dl>

          {/* aksi */}
          <div className="flex flex-wrap items-center gap-2 border-t border-neutral-100 pt-3">
            {(b.status === "pending" || b.status === "rejected") && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onStatus(b, "accepted")}
                className={`${actionBtn} bg-emerald-600 text-white hover:bg-emerald-700`}
              >
                <FontAwesomeIcon icon={faCheck} className="h-3 w-3" />
                Terima
              </button>
            )}

            {b.status === "accepted" && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onStatus(b, "completed")}
                className={`${actionBtn} bg-neutral-900 text-white hover:bg-neutral-700`}
              >
                <FontAwesomeIcon icon={faCheckDouble} className="h-3 w-3" />
                Sudah Datang
              </button>
            )}

            {(b.status === "pending" || b.status === "accepted") && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onStatus(b, "rejected")}
                className={`${actionBtn} border border-neutral-200 text-neutral-700 hover:bg-neutral-50`}
              >
                <FontAwesomeIcon icon={faXmark} className="h-3 w-3" />
                {b.status === "pending" ? "Tolak" : "Batalkan"}
              </button>
            )}

            <a
              href={buildReplyUrl(b)}
              target="_blank"
              rel="noopener noreferrer"
              className={`${actionBtn} border border-neutral-200 text-neutral-700 hover:bg-neutral-50`}
            >
              <FontAwesomeIcon icon={faCommentDots} className="h-3 w-3" />
              Chat WhatsApp
            </a>

            <button
              type="button"
              disabled={busy}
              onClick={() => onDelete(b.id)}
              className={`${actionBtn} ml-auto ${
                confirming
                  ? "bg-red-600 text-white hover:bg-red-700"
                  : "text-red-600 hover:bg-red-50"
              }`}
            >
              <FontAwesomeIcon icon={faTrash} className="h-3 w-3" />
              {confirming ? "Yakin hapus?" : "Hapus"}
            </button>
          </div>
        </div>
      </div>
    </li>
  );
}
