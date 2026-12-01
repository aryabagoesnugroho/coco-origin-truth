import type { Product } from "./cocotrace-data";
import { photoSchema, registrationSchema } from "./product-registration";

type StoredProduct = { id: string; product: Product; photo: Blob };

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("cocotrace-products", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("products", { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error("Penyimpanan perangkat tidak tersedia. Izinkan penyimpanan situs lalu coba lagi."));
    request.onblocked = () => reject(new Error("Tutup tab CocoTrace lainnya lalu coba lagi."));
  });
}

export async function validateProductPhoto(photo: Blob) {
  photoSchema.parse({ size: photo.size, type: photo.type });
  const bytes = new Uint8Array(await photo.slice(0, 12).arrayBuffer());
  const png = bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71 && bytes[4] === 13 && bytes[5] === 10 && bytes[6] === 26 && bytes[7] === 10;
  const jpg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const webp = String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  if (!((photo.type === "image/png" && png) || (photo.type === "image/jpeg" && jpg) || (photo.type === "image/webp" && webp))) {
    throw new Error("Isi file bukan foto JPG, PNG, atau WebP yang valid.");
  }
}

export async function persistProduct(product: Product, photo: Blob) {
  registrationSchema.parse(product);
  await validateProductPhoto(photo);
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction("products", "readwrite");
      const { photoUrl: _url, ...data } = product;
      transaction.objectStore("products").add({ id: product.id, product: data, photo });
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(new Error("Produk gagal disimpan. Penyimpanan mungkin penuh; coba lagi."));
      transaction.onerror = () => reject(new Error("Produk gagal disimpan ke perangkat ini."));
    });
  } finally { db.close(); }
}

export async function loadStoredProducts(): Promise<Product[]> {
  const db = await openDatabase();
  try {
    const records = await new Promise<StoredProduct[]>((resolve, reject) => {
      const transaction = db.transaction("products", "readonly");
      const request = transaction.objectStore("products").getAll();
      transaction.oncomplete = () => resolve(request.result as StoredProduct[]);
      transaction.onabort = () => reject(new Error("Produk tersimpan gagal dibaca."));
      transaction.onerror = () => reject(new Error("Produk tersimpan gagal dibaca."));
    });
    return records.map(({ product, photo }) => ({ ...product, photoUrl: URL.createObjectURL(photo) }));
  } finally { db.close(); }
}