import type { Database } from "./database";

export type UserRole = "admin" | "seller";

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
