export const BRANDS = [
  "Toyota",
  "Daihatsu",
  "Honda",
  "Mitsubishi",
  "Suzuki",
  "Wuling",
  "Hyundai",
  "Isuzu",
  "Nissan",
  "Mazda",
  "Kia",
  "BYD",
  "Chery",
  "BAIC",
  "Lexus",
  "BMW",
  "Mercedes-Benz",
] as const;

export type Brand = (typeof BRANDS)[number];

export const getBrandSlug = (brand: Brand) =>
  brand.toLowerCase().replace(/\s+/g, "-");