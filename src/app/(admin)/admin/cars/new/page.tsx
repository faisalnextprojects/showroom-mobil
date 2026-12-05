import type { Metadata } from "next";
import CarForm from "@/components/admin/CarForm";

export const metadata: Metadata = {
  title: "Tambah Mobil Baru",
};

export default function NewCarPage() {
  return (
    <main className="mx-auto max-w-6xl space-y-6 pb-16">
      <header className="border-b border-line pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-black">
          Tambah Mobil Baru
        </h1>
        <p className="mt-1 text-xs text-muted">
          Lengkapi formulir di bawah ini untuk menambahkan unit mobil ke
          inventaris.
        </p>
      </header>

      <CarForm />
    </main>
  );
}
