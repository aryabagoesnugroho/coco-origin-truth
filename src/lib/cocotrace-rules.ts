// Business rules for CocoTrace. Kept pure so they can be tested.

export type ProductStatus = "terverifikasi" | "menunggu" | "ditolak";
export type VoteDecision = "setuju" | "tolak";

/** Approvals from community members needed to mark a product verified. */
export const APPROVALS_REQUIRED = 3;
/** Rejections from community members that mark a product rejected. */
export const REJECTIONS_TO_REJECT = 2;

export function resolveStatus(votes: { decision: VoteDecision }[]): ProductStatus {
  const approvals = votes.filter((v) => v.decision === "setuju").length;
  const rejections = votes.filter((v) => v.decision === "tolak").length;
  if (rejections >= REJECTIONS_TO_REJECT) return "ditolak";
  if (approvals >= APPROVALS_REQUIRED) return "terverifikasi";
  return "menunggu";
}

// ---------- Simulated AI authenticity analysis ----------

export type Color = "coklat-keemasan" | "coklat-tua" | "coklat-pucat" | "kehitaman";
export type Aroma = "karamel-nira" | "manis-datar" | "asam" | "gosong";
export type Texture = "padat-rapuh" | "lengket" | "keras-berkristal";
export type Laru = "alami" | "kimia" | "tidak-diketahui";
export type Fuel = "kayu-bakar" | "gas" | "tidak-diketahui";

export type AnalysisInput = {
  moisture: number; // kadar air, %
  sucrose: number; // kadar sukrosa, %
  color: Color;
  aroma: Aroma;
  texture: Texture;
  laru: Laru;
  fuel: Fuel;
  addedSugar: boolean; // indikasi campuran gula pasir
};

export type Factor = { key: string; label: string; score: number; max: number; note: string };
export type Verdict = "asli" | "perlu-pemeriksaan" | "terindikasi-campuran";
export type AnalysisResult = { score: number; verdict: Verdict; factors: Factor[]; flags: string[] };

export const AUTHENTIC_MIN_SCORE = 80;
export const REVIEW_MIN_SCORE = 60;

export function verdictFor(score: number): Verdict {
  if (score >= AUTHENTIC_MIN_SCORE) return "asli";
  if (score >= REVIEW_MIN_SCORE) return "perlu-pemeriksaan";
  return "terindikasi-campuran";
}

export const verdictLabel: Record<Verdict, string> = {
  asli: "Asli — Gula Kelapa Murni",
  "perlu-pemeriksaan": "Perlu Pemeriksaan Lanjutan",
  "terindikasi-campuran": "Terindikasi Campuran / Palsu",
};

export function analyzeAuthenticity(input: AnalysisInput): AnalysisResult {
  const flags: string[] = [];
  const factors: Factor[] = [];

  // Kadar air (SNI gula palma: maks. 10%)
  let moisture = 0;
  if (input.moisture <= 10) moisture = 20;
  else if (input.moisture <= 12) moisture = 10;
  else flags.push("Kadar air di atas 12% — rawan jamur dan indikasi pemasakan kurang matang.");
  factors.push({
    key: "moisture",
    label: "Kadar air",
    score: moisture,
    max: 20,
    note: `${input.moisture}% (standar ≤ 10%)`,
  });

  // Kadar sukrosa (min. 77%); terlalu tinggi = indikasi gula pasir
  let sucrose = 0;
  if (input.sucrose > 88) {
    sucrose = 5;
    flags.push("Kadar sukrosa > 88% — pola khas campuran gula pasir.");
  } else if (input.sucrose >= 77) sucrose = 20;
  else if (input.sucrose >= 70) sucrose = 10;
  factors.push({
    key: "sucrose",
    label: "Kadar sukrosa",
    score: sucrose,
    max: 20,
    note: `${input.sucrose}% (standar 77–88%)`,
  });

  const colorScore: Record<Color, number> = {
    "coklat-keemasan": 15,
    "coklat-tua": 12,
    "coklat-pucat": 5,
    kehitaman: 3,
  };
  if (input.color === "coklat-pucat") flags.push("Warna pucat sering muncul pada gula kelapa oplosan.");
  factors.push({ key: "color", label: "Warna", score: colorScore[input.color], max: 15, note: input.color.replace("-", " ") });

  const aromaScore: Record<Aroma, number> = { "karamel-nira": 15, gosong: 6, "manis-datar": 5, asam: 3 };
  if (input.aroma === "asam") flags.push("Aroma asam menandakan nira sudah terfermentasi sebelum dimasak.");
  factors.push({ key: "aroma", label: "Aroma", score: aromaScore[input.aroma], max: 15, note: input.aroma.replace("-", " ") });

  const textureScore: Record<Texture, number> = { "padat-rapuh": 10, lengket: 5, "keras-berkristal": 4 };
  factors.push({ key: "texture", label: "Tekstur", score: textureScore[input.texture], max: 10, note: input.texture.replace("-", " ") });

  // Pengetahuan lokal: laru alami & bahan bakar tradisional
  const laruScore: Record<Laru, number> = { alami: 10, "tidak-diketahui": 5, kimia: 0 };
  if (input.laru === "kimia") flags.push("Pengawet nira kimia (natrium metabisulfit) tidak sesuai praktik lokal.");
  factors.push({ key: "laru", label: "Laru (pengawet nira)", score: laruScore[input.laru], max: 10, note: input.laru.replace("-", " ") });

  const fuelScore: Record<Fuel, number> = { "kayu-bakar": 5, gas: 4, "tidak-diketahui": 2 };
  factors.push({ key: "fuel", label: "Metode pemasakan", score: fuelScore[input.fuel], max: 5, note: input.fuel.replace("-", " ") });

  const base = 5;
  let score = base + factors.reduce((s, f) => s + f.score, 0);
  if (input.addedSugar) {
    score -= 25;
    flags.push("Uji lapangan menemukan indikasi tambahan gula pasir.");
  }
  score = Math.max(0, Math.min(100, score));

  return { score, verdict: verdictFor(score), factors, flags };
}
