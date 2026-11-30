import { z } from "zod";

const PHOTO_DATA_URL_REGEX = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_PHOTO_BYTES = 260 * 1024; // ~250 KB decoded limit per photo

export function estimateBase64Bytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx === -1) return dataUrl.length;
  const base64 = dataUrl.slice(commaIdx + 1);
  return Math.floor((base64.length * 3) / 4);
}

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter")
    .max(100, "Nama maksimal 100 karakter"),
  email: z
    .string()
    .trim()
    .email("Format email tidak valid")
    .max(150, "Email terlalu panjang")
    .transform((v) => v.toLowerCase()),
  password: z
    .string()
    .min(8, "Kata sandi minimal 8 karakter")
    .max(72, "Kata sandi maksimal 72 karakter")
    .refine((value) => new TextEncoder().encode(value).length <= 72, "Kata sandi maksimal 72 byte UTF-8"),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Format email tidak valid")
    .transform((v) => v.toLowerCase()),
  password: z
    .string()
    .min(1, "Kata sandi wajib diisi")
    .max(72, "Kata sandi maksimal 72 karakter")
    .refine((value) => new TextEncoder().encode(value).length <= 72, "Kata sandi maksimal 72 byte UTF-8"),
});

export const createReportSchema = z.object({
  rth_id: z.string().uuid("RTH yang dipilih tidak valid"),
  category: z.enum([
    "Fasilitas Rusak",
    "Sampah",
    "Pohon Tumbang",
    "Lampu Mati",
    "Vandalisme",
    "Lainnya",
  ]),
  description: z
    .string()
    .trim()
    .min(10, "Deskripsi laporan minimal 10 karakter")
    .max(2000, "Deskripsi laporan maksimal 2000 karakter"),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  is_anonymous: z.boolean().default(false),
  photos: z
    .array(
      z
        .string()
        .refine(
          (val) => PHOTO_DATA_URL_REGEX.test(val),
          "Format foto harus JPEG, PNG, atau WebP"
        )
        .refine(
          (val) => estimateBase64Bytes(val) <= MAX_PHOTO_BYTES,
          "Ukuran setiap foto maksimal 250 KB setelah kompresi"
        )
    )
    .max(2, "Maksimal 2 foto per laporan")
    .default([]),
});

export const updateReportStatusSchema = z
  .object({
    action: z.enum(["verifikasi", "tolak", "proses", "selesai"]),
    note: z.string().trim().max(500, "Catatan maksimal 500 karakter").optional(),
  })
  .refine(
    (data) =>
      data.action !== "tolak" || (data.note !== undefined && data.note.length >= 3),
    {
      message: "Alasan penolakan wajib diisi minimal 3 karakter",
      path: ["note"],
    }
  );

export const upsertRthSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(3, "Nama RTH minimal 3 karakter").max(150),
  category: z.string().trim().min(2, "Kategori wajib diisi").max(60),
  district_id: z.number().int().min(1).max(100),
  address: z.string().trim().min(5, "Alamat minimal 5 karakter").max(300),
  area_m2: z.number().nonnegative("Luas tidak boleh negatif").max(100000000),
  facilities: z.array(z.string().trim().min(1)).max(30).default([]),
  condition: z.enum(["baik", "sedang", "rusak"]),
  description: z.string().trim().max(2000).default(""),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  hours: z.string().trim().min(2).max(100).default("06.00 - 18.00 WIB"),
});

export const setUserRoleSchema = z.object({
  role: z.enum(["warga", "admin"]),
});

