import { describe, expect, it } from "vitest";

import { mineBlock, validateChain, type Block } from "@/lib/blockchain";
import { analyzeAuthenticity, resolveStatus, verdictFor } from "@/lib/cocotrace-rules";
import { sha256 } from "@/lib/sha256";

describe("sha256", () => {
  it("matches the standard test vector", () => {
    expect(sha256("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
});

describe("community verification", () => {
  it("verifies after 3 approvals", () => {
    expect(resolveStatus([{ decision: "setuju" }, { decision: "setuju" }])).toBe("menunggu");
    expect(resolveStatus([{ decision: "setuju" }, { decision: "setuju" }, { decision: "setuju" }])).toBe("terverifikasi");
  });
  it("rejects after 2 rejections", () => {
    expect(resolveStatus([{ decision: "tolak" }, { decision: "setuju" }])).toBe("menunggu");
    expect(resolveStatus([{ decision: "tolak" }, { decision: "tolak" }, { decision: "setuju" }])).toBe("ditolak");
  });
});

describe("AI authenticity score", () => {
  it("scores ideal coconut sugar 100 and adulterated sugar below 60", () => {
    const ideal = analyzeAuthenticity({
      moisture: 6, sucrose: 82, color: "coklat-keemasan", aroma: "karamel-nira",
      texture: "padat-rapuh", laru: "alami", fuel: "kayu-bakar", addedSugar: false,
    });
    expect(ideal.score).toBe(100);
    expect(ideal.verdict).toBe("asli");
    const fake = analyzeAuthenticity({
      moisture: 9, sucrose: 92, color: "coklat-pucat", aroma: "manis-datar",
      texture: "keras-berkristal", laru: "kimia", fuel: "gas", addedSugar: true,
    });
    expect(fake.score).toBeLessThan(60);
    expect(fake.verdict).toBe("terindikasi-campuran");
  });
  it("uses 80 and 60 as verdict thresholds", () => {
    expect(verdictFor(80)).toBe("asli");
    expect(verdictFor(79)).toBe("perlu-pemeriksaan");
    expect(verdictFor(60)).toBe("perlu-pemeriksaan");
    expect(verdictFor(59)).toBe("terindikasi-campuran");
  });
});

describe("blockchain", () => {
  it("detects a tampered block", () => {
    const chain: Block[] = [mineBlock(undefined, { timestamp: "2026-01-01T00:00:00Z", type: "GENESIS", productId: null, data: "{}" })];
    chain.push(mineBlock(chain[0], { timestamp: "2026-01-02T00:00:00Z", type: "REGISTRASI", productId: "GK-1", data: '{"beratKg":100}' }));
    expect(validateChain(chain).valid).toBe(true);
    const tampered = chain.map((b) => (b.index === 1 ? { ...b, data: '{"beratKg":300}' } : b));
    expect(validateChain(tampered)).toEqual({ valid: false, brokenAt: 1 });
  });
});
