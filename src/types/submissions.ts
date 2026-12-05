import type { Database } from "./database";
import type { FuelType, TransmissionType } from "./cars";

export type SubmissionStatus = "pending" | "approved" | "rejected";

export const SUBMISSION_STATUSES: readonly SubmissionStatus[] = [
  "pending",
  "approved",
  "rejected",
];

export const SUBMISSION_STATUS_LABELS: Record<SubmissionStatus, string> = {
  pending: "Menunggu Persetujuan",
  approved: "Disetujui",
  rejected: "Ditolak",
};

export type CarSubmission =
  Database["public"]["Tables"]["car_submissions"]["Row"];

/** Pengajuan beserta slug unit di katalog (terisi setelah disetujui). */
export type CarSubmissionWithCar = CarSubmission & {
  car: { slug: string } | null;
};

/** Data yang dikirim penjual dari form "Jual Mobil". */
export interface SubmitCarInput {
  seller_name: string;
  seller_phone: string;

  brand: string;
  model: string;
  variant: string;
  year: number;
  mileage: number;
  transmission: TransmissionType;
  fuel_type: FuelType;
  owner_count: number | null;
  plate_code: string | null;
  city: string | null;
  seats: number | null;
  engine_cc: number | null;

  price: number;
  description: string;
  features: string[];
  documents: string[];

  images: string[];
  exterior_images: string[];
  interior_images: string[];
}
