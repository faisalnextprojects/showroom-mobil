import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

import { config } from "@fortawesome/fontawesome-svg-core";
import "@fortawesome/fontawesome-svg-core/styles.css";

config.autoAddCss = false;

const tofino = localFont({
  src: [
    {
      path: "../../public/assets/fonts/TofinoLight.otf",
      weight: "300",
      style: "normal",
    },
    {
      path: "../../public/assets/fonts/TofinoRegular.otf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/assets/fonts/TofinoMedium.otf",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../public/assets/fonts/TofinoBold.otf",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-tofino",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
};

export const metadata: Metadata = {
  title: {
    default: "ZN AUTOCAR | SHOWROOM",
    template: "%s | AutoHigh",
  },
  description:
    "Temukan mobil pilihan terbaik dengan penawaran harga OTR transparan dan jaminan kondisi unit terawat.",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "AutoHigh",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${tofino.variable} h-full bg-neutral-950`}>
      <body className="min-h-full bg-neutral-950 font-sans text-neutral-100 antialiased selection:bg-neutral-800 selection:text-white">
        {children}
      </body>
    </html>
  );
}
