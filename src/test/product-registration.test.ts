import { describe, expect, it } from "vitest";
import { makeBatchCode, photoSchema, registrationSchema, saveRegistrationSchema } from "@/lib/product-registration";

const valid = { name: "Gula Semut Kelapa", producer: "KTH Manggar Sari", region: "Banyumas", productionDate: "2026-12-01", type: "Gula Semut", rawMaterial: "Nira kelapa murni", color: "Cokelat keemasan", aroma: "Karamel alami", texture: "Butiran halus", method: "Tungku kayu bakar" };

describe("Registrasi gula kelapa", () => {
  for (const key of Object.keys(valid)) {
    it(`${key} wajib diisi`, () => {
      expect(registrationSchema.safeParse({ ...valid, [key]: " " }).success).toBe(false);
    });
  }
  it("menerima contoh gula kelapa lengkap", () => expect(registrationSchema.safeParse(valid).success).toBe(true));
  it("menolak tanggal yang tidak ada", () => expect(registrationSchema.safeParse({ ...valid, productionDate: "2026-02-30" }).success).toBe(false));
  it("foto wajib sebelum disimpan", () => expect(saveRegistrationSchema.safeParse(valid).success).toBe(false));
  it("menolak foto kosong", () => expect(photoSchema.safeParse({ size: 0, type: "image/jpeg" }).success).toBe(false));
  it("menolak file bukan foto", () => expect(photoSchema.safeParse({ size: 100, type: "text/html" }).success).toBe(false));
  it("menolak foto lebih dari 5 MB", () => expect(photoSchema.safeParse({ size: 5242881, type: "image/png" }).success).toBe(false));
  it("membuat nomor batch otomatis dari tanggal produksi", () => {
    expect(makeBatchCode("2026-12-01", "A1B2C3D4")).toBe("BT-20261201-A1B2C3D4");
    expect(makeBatchCode("2026-12-02", "A1B2C3D4")).toBe("BT-20261202-A1B2C3D4");
  });
});