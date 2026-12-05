import { CarStatus, ConditionType, FuelType, TransmissionType } from "./cars";
import type { BookingStatus, BookingType } from "./bookings";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      cars: {
        Row: {
          id: string;
          slug: string;
          title: string;
          brand: string;
          model: string;
          variant: string;
          year: number;
          condition: ConditionType;
          mileage: number | null;
          transmission: TransmissionType;
          fuel_type: FuelType;
          owner_count: number | null;
          plate_code: string | null;
          city: string | null;
          seats: number | null;
          engine_cc: number | null;
          price: number;
          discount_price: number | null;
          image_url: string | null;
          images: string[] | null;
          exterior_images: string[] | null;
          interior_images: string[] | null;
          description: string | null;
          features: string[] | null;
          documents: string[];
          status: CarStatus;
          views: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          title: string;
          brand: string;
          model: string;
          variant?: string;
          year: number;
          condition?: ConditionType;
          mileage?: number | null;
          transmission: TransmissionType;
          fuel_type: FuelType;
          owner_count?: number | null;
          plate_code?: string | null;
          city?: string | null;
          seats?: number | null;
          engine_cc?: number | null;
          price: number;
          discount_price?: number | null;
          image_url?: string | null;
          images?: string[] | null;
          exterior_images?: string[] | null;
          interior_images?: string[] | null;
          description?: string | null;
          features?: string[] | null;
          documents?: string[];
          status?: CarStatus;
          views?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          title?: string;
          brand?: string;
          model?: string;
          variant?: string;
          year?: number;
          condition?: ConditionType;
          mileage?: number | null;
          transmission?: TransmissionType;
          fuel_type?: FuelType;
          owner_count?: number | null;
          plate_code?: string | null;
          city?: string | null;
          seats?: number | null;
          engine_cc?: number | null;
          price?: number;
          discount_price?: number | null;
          image_url?: string | null;
          images?: string[] | null;
          exterior_images?: string[] | null;
          interior_images?: string[] | null;
          description?: string | null;
          features?: string[] | null;
          documents?: string[];
          status?: CarStatus;
          views?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      bookings: {
        Row: {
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
        };
        Insert: {
          id?: string;
          car_id?: string | null;
          car_title: string;
          car_price?: number | null;
          car_image?: string | null;
          type: BookingType;
          status?: BookingStatus;
          customer_name: string;
          customer_phone: string;
          customer_email: string;
          customer_address: string;
          schedule_at: string;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          car_id?: string | null;
          car_title?: string;
          car_price?: number | null;
          car_image?: string | null;
          type?: BookingType;
          status?: BookingStatus;
          customer_name?: string;
          customer_phone?: string;
          customer_email?: string;
          customer_address?: string;
          schedule_at?: string;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bookings_car_id_fkey";
            columns: ["car_id"];
            isOneToOne: false;
            referencedRelation: "cars";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      increment_car_views: {
        Args: {
          car_id: string;
        };
        Returns: void;
      };
      update_car_details: {
        Args: {
          p_car_id: string;
          p_owner_count?: number | null;
          p_plate_code?: string | null;
          p_city?: string | null;
          p_seats?: number | null;
          p_engine_cc?: number | null;
          p_features?: string[];
        };
        Returns: Database["public"]["Tables"]["cars"]["Row"];
      };
      create_booking: {
        Args: {
          p_car_id: string;
          p_type: BookingType;
          p_name: string;
          p_phone: string;
          p_email: string;
          p_address: string;
          p_schedule: string;
          p_notes?: string | null;
        };
        Returns: string;
      };
    };
    Enums: {
      booking_type: BookingType;
      booking_status: BookingStatus;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}
