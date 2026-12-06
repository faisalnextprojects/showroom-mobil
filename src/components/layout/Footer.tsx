"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";

const NEWSLETTER_EMAIL = "adm.autohigh@gmail.com";

interface SocialLink {
  name: string;
  href: string;
  iconPath: string;
}

interface LegalLink {
  label: string;
  href: string;
}

const SOCIAL_LINKS: SocialLink[] = [
  {
    name: "Facebook",
    href: "https://facebook.com",
    iconPath:
      "M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5Z",
  },
  {
    name: "Twitter",
    href: "https://twitter.com",
    iconPath:
      "M22.162 5.656a8.384 8.384 0 0 1-2.402.658A4.196 4.196 0 0 0 21.6 4c-.82.488-1.719.83-2.656 1.015a4.182 4.182 0 0 0-7.126 3.814 11.874 11.874 0 0 1-8.62-4.37 4.168 4.168 0 0 0-.566 2.103c0 1.45.738 2.731 1.86 3.481a4.168 4.168 0 0 1-1.894-.523v.052a4.185 4.185 0 0 0 3.355 4.101 4.21 4.21 0 0 1-1.89.072A4.185 4.185 0 0 0 7.97 16.65a8.394 8.394 0 0 1-6.191 1.732 11.83 11.83 0 0 0 6.41 1.88c7.693 0 11.9-6.373 11.9-11.9 0-.18-.005-.362-.013-.54a8.496 8.496 0 0 0 2.087-2.165Z",
  },
  {
    name: "Instagram",
    href: "https://instagram.com",
    iconPath:
      "M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069Zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073Zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324ZM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881Z",
  },
  {
    name: "YouTube",
    href: "https://youtube.com",
    iconPath:
      "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814ZM9.545 15.568V8.432L15.818 12l-6.273 3.568Z",
  },
  {
    name: "Google Plus",
    href: "https://google.com",
    iconPath:
      "M7.635 10.909v2.619h4.335c-.173 1.125-1.31 3.295-4.335 3.295-2.609 0-4.735-2.16-4.735-4.823 0-2.662 2.126-4.822 4.735-4.822 1.485 0 2.479.633 3.045 1.178l2.073-1.994c-1.33-1.245-3.056-1.995-5.118-1.995C3.412 4.367 0 7.78 0 12s3.412 7.633 7.635 7.633c4.41 0 7.332-3.098 7.332-7.461 0-.501-.054-.885-.12-1.263H7.635Zm16.365 0h-2.183V8.726h-2.182v2.183h-2.182v2.181h2.182v2.184h2.182V13.09H24v-2.181Z",
  },
  {
    name: "Moto",
    href: "https://autohigh.id",
    iconPath:
      "M4 5.5 12 9l8-3.5V18.5l-3.5-1.5v-6.2L12 12.8l-4.5-2v6.2L4 18.5V5.5Z",
  },
];

const LEGAL_LINKS: LegalLink[] = [
  { label: "PRIVACY POLICY", href: "/privacy-policy" },
  { label: "TERMS AND CONDITIONS", href: "/terms" },
  { label: "COOKIES SETTINGS", href: "/cookies" },
];

function SocialIcon({ path }: { path: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className="h-5 w-5"
    >
      <path d={path} />
    </svg>
  );
}

export default function Footer() {
  const [email, setEmail] = useState("");

  const handleSubscribe = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedEmail = email.trim();
    const subject = encodeURIComponent("Newsletter Subscription - AutoHigh");
    const body = encodeURIComponent(
      trimmedEmail
        ? `Halo AutoHigh, saya ingin berlangganan newsletter dengan email: ${trimmedEmail}`
        : "Halo AutoHigh, saya ingin berlangganan newsletter.",
    );

    window.location.href = `mailto:${NEWSLETTER_EMAIL}?subject=${subject}&body=${body}`;
  };

  return (
    <footer className="bg-white text-[#004684]">
      <div className="mx-auto max-w-7xl px-4 pb-8 pt-12 sm:px-6 lg:px-8">
        <section
          aria-labelledby="newsletter-heading"
          className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center"
        >
          <header>
            <h2
              id="newsletter-heading"
              className="text-lg font-extrabold uppercase tracking-wide sm:text-xl"
            >
              DAFTAR UNTUK{" "}
              <Link
                href="http://localhost:3000/masuk?next=%2Fjual-mobil"
                className="text-accent-dark underline"
              >
                MENJUAL
              </Link>{" "}
              MOBIL
            </h2>
            <p className="mt-0.5 text-sm font-medium">
              Komisi dan harga sesuai dengan kesepakatan bersama.
            </p>
          </header>

          <form
            onSubmit={handleSubscribe}
            aria-label="Newsletter subscription"
            className="flex w-full max-w-xl flex-col gap-2 sm:flex-row sm:gap-0"
          >
            <label htmlFor="newsletter-email" className="sr-only">
              Enter E-mail
            </label>
            <input
              id="newsletter-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="kritik & saran"
              className="h-11 w-full min-w-0 border border-neutral-400 bg-white px-4 text-center text-xs font-bold uppercase tracking-wider text-neutral-700 placeholder:text-neutral-500 focus:border-[#004684] focus:outline-none sm:h-12 sm:flex-1 sm:border-r-0"
            />
            <button
              type="submit"
              className="h-11 w-full cursor-pointer bg-[#EBC634] px-10 text-xs font-extrabold uppercase tracking-wider text-[#004684] transition-colors duration-200 hover:bg-[#dfb820] focus:outline-none focus:ring-2 focus:ring-[#004684] focus:ring-offset-2 focus:ring-offset-white sm:h-12 sm:w-auto sm:shrink-0"
            >
              EMAIL
            </button>
          </form>
        </section>

        <div className="mt-12 flex flex-col justify-between gap-8 pb-8 md:flex-row md:items-center">
          <div className="flex flex-wrap items-center gap-5 sm:gap-6">
            <Link href="/" className="inline-block shrink-0">
              <Image
                src="/images/logo.png"
                alt="Showroom Logo"
                width={220}
                height={64}
                className="h-12 w-auto object-contain sm:h-14"
                priority
              />
            </Link>

            <div className="h-10 w-px bg-neutral-300" aria-hidden="true" />

            <p className="text-xs font-extrabold uppercase leading-snug tracking-wide sm:text-sm">
              <a
                href="https://share.google/da44dfG4F1XEyUFjj"
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-accent-dark hover:underline"
              >
                Warunggunung, Kabupaten Lebak
              </a>
              <br />
              Banten 42352
            </p>
          </div>

          <ul
            aria-label="Social Media"
            className="flex flex-wrap items-center gap-3"
          >
            {SOCIAL_LINKS.map(({ name, href, iconPath }) => (
              <li key={name} className="group relative">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-1 scale-95 rounded-full opacity-0 ring-2 ring-accent transition-[transform,opacity] delay-150 duration-150 ease-out group-focus-within:scale-100 group-focus-within:opacity-100 group-focus-within:duration-700 group-hover:scale-100 group-hover:opacity-100 group-hover:duration-700"
                />
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={name}
                  className="relative inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#EBC634] text-[#004684] transition-colors duration-300 focus:outline-none"
                >
                  <SocialIcon path={iconPath} />
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-neutral-300 pt-6 text-xs font-bold uppercase tracking-wide">
          <p>
            COPYRIGHT &copy; {new Date().getFullYear()} ZN AUTOCAR. ALL RIGHTS
            RESERVED.
          </p>
          <Link
            href="/disclaimer"
            className="transition-opacity hover:opacity-75"
          >
            DISCLAIMER
          </Link>
        </div>
      </div>

      <div className="border-t border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 pb-28 pt-5 sm:flex-row sm:items-center sm:px-6 sm:py-5 lg:px-8">
          <nav aria-label="Legal">
            <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] font-extrabold uppercase tracking-wider text-neutral-900">
              {LEGAL_LINKS.map(({ label, href }) => (
                <li key={label}>
                  <Link
                    href={href}
                    className="transition-colors hover:text-[#004684]"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <p className="text-[15px] font-extrabold uppercase tracking-wider text-neutral-900">
            DIBUAT OLEH{" "}
            <span className="font-black italic tracking-tight">FAISAL</span>{" "}
            <span className="font-black italic tracking-tight text-neutral-400">
              ADRIANSYAH
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}
