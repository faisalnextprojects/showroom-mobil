export type BookingType = "booking" | "testdrive";
export type BookingStatus = "pending" | "accepted" | "rejected" | "completed";

export interface Booking {
  id: string;
  car_id: string | null;
  car_title: string;
  car_price: number | null;
  car_image: string | null;
  type: BookingType;
  status: BookingStatus;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  customer_address: string;
  schedule_at: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export const BOOKING_STATUS_LABEL: Record<BookingStatus, string> = {
  pending: "Menunggu",
  accepted: "Diterima",
  rejected: "Ditolak",
  completed: "Sudah Datang",
};

export const BOOKING_TYPE_LABEL: Record<BookingType, string> = {
  booking: "Booking",
  testdrive: "Test Drive",
};
