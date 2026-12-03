"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import FontAwesomeIcon from "@/components/common/FontAwesomeIcon";
import { faEye, faEyeSlash } from "@fortawesome/free-solid-svg-icons";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg(null);

    const supabase = createClient();

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setErrorMsg(error.message);
      setIsLoading(false);
      return;
    }

    router.push("/admin/dashboard");
    router.refresh();
  };

  return (
    <div className="relative min-h-screen w-full bg-white font-sans">
      <nav className="absolute right-6 top-6 z-30 sm:right-8 sm:top-8">
        <Link
          href="/cars"
          aria-label="Kembali ke halaman utama"
          className="inline-block p-2 text-neutral-900 transition-colors duration-300 hover:text-[#f8c933]"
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
        <header className="mb-14 flex justify-center">
          <Image
            src="/images/logo.png"
            alt="Showroom Logo"
            width={200}
            height={64}
            priority
            className="h-auto max-h-16 w-auto object-contain"
          />
        </header>

        <form onSubmit={handleSubmit} className="space-y-10">
          {errorMsg && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-600"
            >
              {errorMsg}
            </p>
          )}

          <div className="space-y-2">
            <label
              htmlFor="email"
              className="block text-base font-semibold text-neutral-900"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              className="w-full rounded-none border-0 border-b-4 border-[#f8c933] bg-transparent py-3 text-lg text-neutral-900 placeholder-neutral-400 focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="password"
              className="block text-base font-semibold text-neutral-900"
            >
              Password
            </label>
            <div className="relative flex items-center">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-none border-0 border-b-4 border-[#f8c933] bg-transparent py-3 pr-12 text-lg text-neutral-900 placeholder-neutral-400 focus:outline-none"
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
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full cursor-pointer rounded-xl bg-[#f8c933] py-4 text-xl font-bold text-neutral-900 transition-all duration-300 hover:brightness-95 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? "Logging in..." : "Login"}
          </button>
        </form>
      </main>
    </div>
  );
}
