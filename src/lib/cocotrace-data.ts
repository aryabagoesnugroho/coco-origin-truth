// Sample (dummy) data for CocoTrace. Replace with real data later.
import type { ProductStatus, VoteDecision } from "./cocotrace-rules";

export type ProductType = "Gula Semut" | "Gula Cetak" | "Gula Cair";

export type Vote = {
  memberId: string;
  decision: VoteDecision;
  note: string;
  date: string; // YYYY-MM-DD
};

export type Product = {
  id: string;
  name: string;
  type: ProductType;
  producer: string;
  village: string;
  region: string;
  batchCode: string;
  batchCount: number;
  productionDate: string;
  registeredAt: string;
  weightKg: number;
  treeCount: number;
  method: string;
  localKnowledge: string[];
  aiScore: number | null;
  status: ProductStatus;
  votes: Vote[];
  rawMaterial?: string;
  color?: string;
  aroma?: string;
  texture?: string;
  photoUrl?: string;
  persisted?: boolean;
};

export type Member = {
  id: string;
  name: string;
  role: string;
  village: string;
  experience: string;
  reputation: number; // 0-100
};

export const PRODUCT_TYPES: ProductType[] = ["Gula Semut", "Gula Cetak", "Gula Cair"];

export const LOCAL_PRACTICES = [
  "Penyadapan nira pagi & sore hari",
  "Laru alami (kulit manggis / kapur sirih)",
  "Pemasakan dengan kayu bakar di tungku tanah",
  "Penyaringan nira dengan kain bersih",
  "Pengadukan manual hingga mengental (ngaru)",
  "Pencetakan dengan cetakan bambu / batok",
  "Pengayakan manual untuk gula semut",
  "Tanpa campuran gula pasir",
];

export const REGIONS = [
  "Banyumas, Jawa Tengah",
  "Purbalingga, Jawa Tengah",
  "Cilacap, Jawa Tengah",
  "Kebumen, Jawa Tengah",
  "Kulon Progo, DI Yogyakarta",
  "Pangandaran, Jawa Barat",
  "Blitar, Jawa Timur",
  "Trenggalek, Jawa Timur",
];

export const MEMBERS: Member[] = [
  { id: "m1", name: "Mbah Karto", role: "Penderes Senior", village: "Cilongok", experience: "35 tahun menderes", reputation: 98 },
  { id: "m2", name: "Bu Wartini", role: "Ketua Kelompok Wanita Tani", village: "Pekuncen", experience: "20 tahun mengolah gula", reputation: 94 },
  { id: "m3", name: "Pak Slamet", role: "Pengepul Gula Kelapa", village: "Kemranjen", experience: "15 tahun", reputation: 88 },
  { id: "m4", name: "Dimas Prasetyo", role: "Penyuluh Pertanian", village: "Purwokerto", experience: "8 tahun", reputation: 91 },
  { id: "m5", name: "Pak Rasno", role: "Tokoh Adat Desa", village: "Karanglewas", experience: "Sesepuh desa", reputation: 95 },
];

const v = (memberId: string, decision: VoteDecision, note: string, date: string): Vote => ({
  memberId,
  decision,
  note,
  date,
});

export const SEED_PRODUCTS: Product[] = [
  {
    id: "GK-2026-0001", name: "Gula Semut Organik Manggar", type: "Gula Semut", producer: "KTH Manggar Sari",
    village: "Cilongok", region: "Banyumas, Jawa Tengah", batchCode: "BT-0601", batchCount: 3,
    productionDate: "2026-06-03", registeredAt: "2026-06-05", weightKg: 250, treeCount: 120,
    method: "Tradisional, tungku kayu bakar", localKnowledge: [LOCAL_PRACTICES[0]!, LOCAL_PRACTICES[1]!, LOCAL_PRACTICES[2]!, LOCAL_PRACTICES[6]!, LOCAL_PRACTICES[7]!],
    aiScore: 94, status: "terverifikasi",
    votes: [v("m1", "setuju", "Aroma nira khas Cilongok.", "2026-06-07"), v("m2", "setuju", "Butiran rata, kering.", "2026-06-07"), v("m4", "setuju", "Sesuai SNI.", "2026-06-08")],
  },
  {
    id: "GK-2026-0002", name: "Gula Cetak Batok Premium", type: "Gula Cetak", producer: "Pak Darsono",
    village: "Pekuncen", region: "Banyumas, Jawa Tengah", batchCode: "BT-0602", batchCount: 2,
    productionDate: "2026-06-12", registeredAt: "2026-06-14", weightKg: 180, treeCount: 60,
    method: "Tradisional, cetakan batok", localKnowledge: [LOCAL_PRACTICES[0]!, LOCAL_PRACTICES[2]!, LOCAL_PRACTICES[5]!, LOCAL_PRACTICES[7]!],
    aiScore: 89, status: "terverifikasi",
    votes: [v("m2", "setuju", "Warna coklat keemasan.", "2026-06-16"), v("m3", "setuju", "Kualitas ekspor.", "2026-06-16"), v("m5", "setuju", "Penderes dikenal jujur.", "2026-06-17")],
  },
  {
    id: "GK-2026-0003", name: "Gula Semut Rasa Jahe", type: "Gula Semut", producer: "KWT Sekar Arum",
    village: "Karangreja", region: "Purbalingga, Jawa Tengah", batchCode: "BT-0701", batchCount: 2,
    productionDate: "2026-07-02", registeredAt: "2026-07-04", weightKg: 120, treeCount: 75,
    method: "Tradisional + campuran jahe merah", localKnowledge: [LOCAL_PRACTICES[0]!, LOCAL_PRACTICES[1]!, LOCAL_PRACTICES[6]!],
    aiScore: 86, status: "terverifikasi",
    votes: [v("m1", "setuju", "Nira murni.", "2026-07-06"), v("m4", "setuju", "Kadar air 2,8%.", "2026-07-06"), v("m2", "setuju", "Proses higienis.", "2026-07-07")],
  },
  {
    id: "GK-2026-0004", name: "Gula Cetak Pasar Lokal", type: "Gula Cetak", producer: "UD Sumber Manis",
    village: "Kroya", region: "Cilacap, Jawa Tengah", batchCode: "BT-0702", batchCount: 1,
    productionDate: "2026-07-15", registeredAt: "2026-07-17", weightKg: 400, treeCount: 0,
    method: "Pemasakan gas, cetakan plastik", localKnowledge: [],
    aiScore: 52, status: "ditolak",
    votes: [v("m3", "tolak", "Teksturnya berkristal, mirip gula pasir.", "2026-07-19"), v("m1", "tolak", "Tidak ada data pohon sadap.", "2026-07-19")],
  },
  {
    id: "GK-2026-0005", name: "Gula Semut Kulon Progo", type: "Gula Semut", producer: "Koperasi Nira Menoreh",
    village: "Kokap", region: "Kulon Progo, DI Yogyakarta", batchCode: "BT-0801", batchCount: 4,
    productionDate: "2026-08-01", registeredAt: "2026-08-03", weightKg: 520, treeCount: 300,
    method: "Tradisional, tungku kayu bakar", localKnowledge: [LOCAL_PRACTICES[0]!, LOCAL_PRACTICES[1]!, LOCAL_PRACTICES[2]!, LOCAL_PRACTICES[3]!, LOCAL_PRACTICES[6]!, LOCAL_PRACTICES[7]!],
    aiScore: 96, status: "terverifikasi",
    votes: [v("m1", "setuju", "Terbaik bulan ini.", "2026-08-05"), v("m2", "setuju", "Butiran halus.", "2026-08-05"), v("m4", "setuju", "Lolos uji lab.", "2026-08-06"), v("m5", "setuju", "Disaksikan langsung.", "2026-08-06")],
  },
  {
    id: "GK-2026-0006", name: "Gula Cair Nira Kental", type: "Gula Cair", producer: "Bu Sumiyati",
    village: "Karanglewas", region: "Banyumas, Jawa Tengah", batchCode: "BT-0802", batchCount: 1,
    productionDate: "2026-08-18", registeredAt: "2026-08-20", weightKg: 60, treeCount: 30,
    method: "Pemasakan suhu rendah", localKnowledge: [LOCAL_PRACTICES[0]!, LOCAL_PRACTICES[3]!, LOCAL_PRACTICES[7]!],
    aiScore: 82, status: "terverifikasi",
    votes: [v("m2", "setuju", "Kental dan harum.", "2026-08-22"), v("m5", "setuju", "Asli dari kebun sendiri.", "2026-08-22"), v("m3", "setuju", "Diminati pembeli.", "2026-08-23")],
  },
  {
    id: "GK-2026-0007", name: "Gula Cetak Pangandaran", type: "Gula Cetak", producer: "KUB Kelapa Pesisir",
    village: "Cijulang", region: "Pangandaran, Jawa Barat", batchCode: "BT-0901", batchCount: 2,
    productionDate: "2026-09-04", registeredAt: "2026-09-06", weightKg: 300, treeCount: 140,
    method: "Tradisional, cetakan bambu", localKnowledge: [LOCAL_PRACTICES[0]!, LOCAL_PRACTICES[2]!, LOCAL_PRACTICES[5]!],
    aiScore: 84, status: "terverifikasi",
    votes: [v("m3", "setuju", "Sesuai sampel.", "2026-09-08"), v("m4", "setuju", "Kadar air 8%.", "2026-09-08"), v("m1", "setuju", "Aroma karamel kuat.", "2026-09-09")],
  },
  {
    id: "GK-2026-0008", name: "Gula Semut Blitar Super", type: "Gula Semut", producer: "Kelompok Tani Nira Lestari",
    village: "Wonotirto", region: "Blitar, Jawa Timur", batchCode: "BT-0902", batchCount: 3,
    productionDate: "2026-09-20", registeredAt: "2026-09-22", weightKg: 410, treeCount: 210,
    method: "Tradisional, tungku kayu bakar", localKnowledge: [LOCAL_PRACTICES[0]!, LOCAL_PRACTICES[1]!, LOCAL_PRACTICES[2]!, LOCAL_PRACTICES[6]!],
    aiScore: 91, status: "terverifikasi",
    votes: [v("m1", "setuju", "Nira bagus.", "2026-09-24"), v("m2", "setuju", "Rapi.", "2026-09-24"), v("m5", "setuju", "Disetujui.", "2026-09-25")],
  },
  {
    id: "GK-2026-0009", name: "Gula Cetak Oplos Murah", type: "Gula Cetak", producer: "CV Manis Jaya",
    village: "Gombong", region: "Kebumen, Jawa Tengah", batchCode: "BT-1001", batchCount: 1,
    productionDate: "2026-10-03", registeredAt: "2026-10-05", weightKg: 800, treeCount: 0,
    method: "Pabrikan, pemasakan gas", localKnowledge: [],
    aiScore: 38, status: "ditolak",
    votes: [v("m4", "tolak", "Sukrosa 93%, indikasi gula pasir.", "2026-10-07"), v("m3", "tolak", "Harga tidak wajar.", "2026-10-07")],
  },
  {
    id: "GK-2026-0010", name: "Gula Semut Trenggalek", type: "Gula Semut", producer: "Pak Mujiono",
    village: "Watulimo", region: "Trenggalek, Jawa Timur", batchCode: "BT-1002", batchCount: 2,
    productionDate: "2026-10-14", registeredAt: "2026-10-16", weightKg: 150, treeCount: 80,
    method: "Tradisional, tungku kayu bakar", localKnowledge: [LOCAL_PRACTICES[0]!, LOCAL_PRACTICES[2]!, LOCAL_PRACTICES[6]!, LOCAL_PRACTICES[7]!],
    aiScore: 88, status: "terverifikasi",
    votes: [v("m1", "setuju", "Baik.", "2026-10-18"), v("m2", "setuju", "Baik.", "2026-10-18"), v("m4", "setuju", "Lolos uji.", "2026-10-19")],
  },
  {
    id: "GK-2026-0011", name: "Gula Cetak Kemranjen", type: "Gula Cetak", producer: "Bu Ratmi",
    village: "Kemranjen", region: "Banyumas, Jawa Tengah", batchCode: "BT-1003", batchCount: 1,
    productionDate: "2026-10-28", registeredAt: "2026-10-30", weightKg: 90, treeCount: 40,
    method: "Tradisional, cetakan batok", localKnowledge: [LOCAL_PRACTICES[0]!, LOCAL_PRACTICES[1]!, LOCAL_PRACTICES[5]!],
    aiScore: 79, status: "menunggu",
    votes: [v("m3", "setuju", "Sesuai sampel.", "2026-11-01")],
  },
  {
    id: "GK-2026-0012", name: "Gula Semut Organik Ekspor", type: "Gula Semut", producer: "KTH Manggar Sari",
    village: "Cilongok", region: "Banyumas, Jawa Tengah", batchCode: "BT-1101", batchCount: 2,
    productionDate: "2026-11-02", registeredAt: "2026-11-04", weightKg: 600, treeCount: 260,
    method: "Tradisional, tungku kayu bakar", localKnowledge: [LOCAL_PRACTICES[0]!, LOCAL_PRACTICES[1]!, LOCAL_PRACTICES[2]!, LOCAL_PRACTICES[3]!, LOCAL_PRACTICES[6]!, LOCAL_PRACTICES[7]!],
    aiScore: 92, status: "menunggu",
    votes: [v("m1", "setuju", "Nira pilihan.", "2026-11-05"), v("m4", "setuju", "Kadar air 2,5%.", "2026-11-06")],
  },
  {
    id: "GK-2026-0013", name: "Gula Cair Purbalingga", type: "Gula Cair", producer: "KWT Sekar Arum",
    village: "Karangreja", region: "Purbalingga, Jawa Tengah", batchCode: "BT-1102", batchCount: 1,
    productionDate: "2026-11-06", registeredAt: "2026-11-08", weightKg: 45, treeCount: 25,
    method: "Pemasakan suhu rendah", localKnowledge: [LOCAL_PRACTICES[0]!, LOCAL_PRACTICES[3]!],
    aiScore: null, status: "menunggu", votes: [],
  },
  {
    id: "GK-2026-0014", name: "Gula Cetak Kokap", type: "Gula Cetak", producer: "Koperasi Nira Menoreh",
    village: "Kokap", region: "Kulon Progo, DI Yogyakarta", batchCode: "BT-1103", batchCount: 2,
    productionDate: "2026-11-07", registeredAt: "2026-11-09", weightKg: 220, treeCount: 110,
    method: "Tradisional, cetakan bambu", localKnowledge: [LOCAL_PRACTICES[0]!, LOCAL_PRACTICES[2]!, LOCAL_PRACTICES[5]!, LOCAL_PRACTICES[7]!],
    aiScore: null, status: "menunggu", votes: [],
  },
];
