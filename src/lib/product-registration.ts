import { z } from "zod";

const requiredText = (label: string, max = 120) => z.string().trim().min(1, `${label} wajib diisi`).max(max, `${label} terlalu panjang`);

export const registrationSchema = z.object({
  name: requiredText("Nama produk", 80),
  producer: requiredText("Nama produsen", 80),
  region: requiredText("Asal daerah produksi"),
  productionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal produksi wajib diisi").refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "Tanggal produksi tidak valid"),
  type: z.enum(["Gula Semut", "Gula Cetak", "Gula Cair"]),
  rawMaterial: requiredText("Jenis bahan baku"),
  color: requiredText("Warna gula kelapa", 80),
  aroma: requiredText("Aroma", 80),
  texture: requiredText("Tekstur", 80),
  method: requiredText("Metode pengolahan"),
});

export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const photoSchema = z.object({
  size: z.number().positive("Foto produk wajib diunggah").max(PHOTO_MAX_BYTES, "Ukuran foto maksimal 5 MB"),
  type: z.string().refine((type) => PHOTO_TYPES.includes(type), "Gunakan foto JPG, PNG, atau WebP"),
});

export const saveRegistrationSchema = registrationSchema.extend({ photo: photoSchema });

export type RegistrationInput = z.infer<typeof registrationSchema>;

export function makeBatchCode(productionDate: string, token: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(productionDate) || !/^[0-9A-F]{8}$/.test(token)) {
    throw new Error("Nomor batch tidak valid");
  }
  return `BT-${productionDate.replaceAll("-", "")}-${token}`;
}