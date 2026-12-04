import { Suspense } from "react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import ChatWidget from "@/components/chat/ChatWidget";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      {/* Header Navigation */}
      <Suspense fallback={null}>
        <Navbar />
      </Suspense>

      {/* Konten Halaman */}
      <div className="flex-1">{children}</div>

      {/* Footer */}
      <Suspense fallback={null}>
        <Footer />
      </Suspense>

      {/* Chat asisten melayang */}
      <ChatWidget />
    </div>
  );
}
