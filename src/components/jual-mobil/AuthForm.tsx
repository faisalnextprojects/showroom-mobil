"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { faEye, faEyeSlash } from "@fortawesome/free-solid-svg-icons";
import FontAwesomeIcon from "@/components/common/FontAwesomeIcon";
import { createClient } from "@/lib/supabase/client";
import { LOGIN_PATH, getHomePath } from "@/lib/routes";
import { normalizePhone } from "@/lib/submissions";

type Mode = "login" | "register";

interface AuthFormProps {
  initialMode: Mode;
  /** Tujuan setelah berhasil masuk (sudah disanitasi di server), null = default sesuai role. */
  redirectTo: string | null;
}

const MIN_PASSWORD_LENGTH = 8;

const INPUT_CLASS =
  "w-full rounded-none border-0 border-b-4 border-secondary-dark bg-transparent py-3 text-lg text-neutral-900 placeholder-neutral-400 focus:outline-none";

const LABEL_CLASS = "block text-base font-semibold text-neutral-900";

const AUTH_ERRORS: Record<string, string> = {
  "Invalid login credentials": "Email atau password salah.",
  "Email not confirmed":
    "Email belum dikonfirmasi. Silakan cek kotak masuk Anda.",
  "User already registered": "Email sudah terdaftar. Silakan masuk.",
};

const translateAuthError = (message: string) =>
  AUTH_ERRORS[message] ??
  (message.startsWith("Password should be")
    ? `Password minimal ${MIN_PASSWORD_LENGTH} karakter.`
    : message);

interface TextFieldProps {
  id: string;
  label: string;
  type?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  autoComplete: string;
  inputMode?: "tel" | "email" | "text";
}

function TextField({
  id,
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  autoComplete,
  inputMode,
}: TextFieldProps) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className={LABEL_CLASS}>
        {label}
      </label>
      <input
        id={id}
        type={type}
        required
        value={value}
        inputMode={inputMode}
        autoComplete={autoComplete}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={INPUT_CLASS}
      />
    </div>
  );
}

export default function AuthForm({ initialMode, redirectTo }: AuthFormProps) {
  const router = useRouter();

  const [mode, setMode] = useState<Mode>(initialMode);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const isRegister = mode === "register";

  // Prefetch halaman tujuan selagi user mengisi form, supaya pindah halaman
  // setelah login terasa instan.
  useEffect(() => {
    const targets = redirectTo
      ? [redirectTo]
      : [getHomePath("admin"), getHomePath("seller")];

    new Set(targets).forEach((target) => router.prefetch(target));
  }, [redirectTo, router]);

  const switchMode = (next: Mode) => {
    setMode(next);
    setErrorMsg(null);
    setNotice(null);
    setShowPassword(false);
  };

  const goAfterAuth = async (userId: string) => {
    let target: string | null = redirectTo;

    // Role hanya dicari kalau tidak ada tujuan khusus.
    if (!target) {
      const supabase = createClient();

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .maybeSingle();

      target = getHomePath(profile?.role);
    }

    router.replace(target);
    router.refresh();
  };

  /** Mengembalikan true jika sedang berpindah halaman. */
  const handleLogin = async (): Promise<boolean> => {
    const supabase = createClient();

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user) {
      throw new Error(translateAuthError(error?.message ?? "Gagal masuk."));
    }

    await goAfterAuth(data.user.id);
    return true;
  };

  /** Mengembalikan true jika sedang berpindah halaman. */
  const handleRegister = async (): Promise<boolean> => {
    const name = fullName.replace(/\s+/g, " ").trim();
    const normalizedPhone = normalizePhone(phone);

    if (name.length < 3) throw new Error("Nama lengkap minimal 3 karakter.");
    if (!normalizedPhone) {
      throw new Error("Nomor WhatsApp tidak valid. Contoh: 0812 3456 7890.");
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      throw new Error(`Password minimal ${MIN_PASSWORD_LENGTH} karakter.`);
    }

    const supabase = createClient();

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name, phone: normalizedPhone },
        emailRedirectTo: `${window.location.origin}${LOGIN_PATH}`,
      },
    });

    if (error) throw new Error(translateAuthError(error.message));

    // Email sudah terdaftar: Supabase mengembalikan user tanpa identities.
    if (data.user && data.user.identities?.length === 0) {
      throw new Error("Email sudah terdaftar. Silakan masuk.");
    }

    // Konfirmasi email aktif: belum ada sesi, minta user cek email.
    if (!data.session || !data.user) {
      setMode("login");
      setPassword("");
      setShowPassword(false);
      setNotice(
        "Pendaftaran berhasil. Kami mengirim tautan konfirmasi ke email Anda. Setelah dikonfirmasi, silakan masuk.",
      );
      return false;
    }

    await goAfterAuth(data.user.id);
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg(null);
    setNotice(null);

    let isNavigating = false;

    try {
      isNavigating = await (isRegister ? handleRegister() : handleLogin());
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      // Saat berpindah halaman, tombol tetap "Memproses..." sampai halaman
      // berganti, jadi tidak terlihat seperti macet.
      if (!isNavigating) setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-white font-sans">
      <nav className="absolute right-6 top-6 z-30 sm:right-8 sm:top-8">
        <Link
          href="/cars"
          aria-label="Kembali ke halaman utama"
          className="inline-block p-2 text-neutral-900 transition-colors duration-300 hover:text-neutral-500"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.25}
            strokeLinecap="round"
            aria-hidden="true"
            className="h-14 w-14"
          >
            <path d="M5 5l14 14M19 5L5 19" />
          </svg>
        </Link>
      </nav>

      <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-8 py-16">
        <header className="mb-10 flex justify-center">
          <Image
            src="/images/logo.png"
            alt="Showroom Logo"
            width={200}
            height={64}
            priority
            className="h-auto max-h-16 w-auto object-contain"
          />
        </header>

        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-neutral-900">
            {isRegister ? "Daftar" : "Masuk"}
          </h1>
          <p className="mt-2 text-sm text-neutral-500">
            {isRegister
              ? "Buat akun untuk menjual mobil."
              : "Masuk untuk mengajukan penjualan mobil."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {notice && (
            <p
              role="status"
              className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-700"
            >
              {notice}
            </p>
          )}

          {errorMsg && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-600"
            >
              {errorMsg}
            </p>
          )}

          {isRegister && (
            <>
              <TextField
                id="fullName"
                label="Nama Lengkap"
                value={fullName}
                onChange={setFullName}
                placeholder="Nama Lengkap"
                autoComplete="name"
              />
              <TextField
                id="phone"
                label="No. WhatsApp"
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={setPhone}
                placeholder="Nomor Telpon atau Whatsapp"
                autoComplete="tel"
              />
            </>
          )}

          <TextField
            id="email"
            label="Email"
            type="email"
            inputMode="email"
            value={email}
            onChange={setEmail}
            placeholder="Alamat Email"
            autoComplete="email"
          />

          <div className="space-y-2">
            <label htmlFor="password" className={LABEL_CLASS}>
              Password
            </label>
            <div className="relative flex items-center">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                minLength={isRegister ? MIN_PASSWORD_LENGTH : undefined}
                autoComplete={isRegister ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={`${INPUT_CLASS} pr-12`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword ? "Sembunyikan password" : "Tampilkan password"
                }
                className="absolute right-1 p-2 text-neutral-500 transition-colors duration-300 hover:text-neutral-900 focus:outline-none"
              >
                <FontAwesomeIcon
                  icon={showPassword ? faEyeSlash : faEye}
                  className="h-6 w-6"
                />
              </button>
            </div>
            {isRegister && (
              <p className="text-xs text-neutral-500">
                Minimal {MIN_PASSWORD_LENGTH} karakter.
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full cursor-pointer rounded-xl bg-secondary-dark py-4 text-xl font-bold text-primary transition-all duration-300 hover:bg-secondary active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading
              ? "Memproses..."
              : isRegister
                ? "Daftar Sekarang"
                : "Masuk"}
          </button>
        </form>

        <p className="mt-8 text-center text-sm text-neutral-500">
          {isRegister ? "Sudah punya akun?" : "Belum punya akun?"}{" "}
          <button
            type="button"
            onClick={() => switchMode(isRegister ? "login" : "register")}
            className="cursor-pointer font-bold text-neutral-900 underline underline-offset-4 transition-colors hover:text-neutral-500"
          >
            {isRegister ? "Masuk" : "Daftar"}
          </button>
        </p>
      </main>
    </div>
  );
}
