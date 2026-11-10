import { sha256 } from "./sha256";

export type BlockType = "GENESIS" | "REGISTRASI" | "ANALISIS_AI" | "VERIFIKASI";

export type Block = {
  index: number;
  timestamp: string; // ISO
  type: BlockType;
  productId: string | null;
  data: string;
  prevHash: string;
  nonce: number;
  hash: string;
};

/** Simulated proof-of-work: hashes must start with this many zero hex digits. */
export const DIFFICULTY = 2;
const TARGET = "0".repeat(DIFFICULTY);

export function computeHash(b: Omit<Block, "hash">): string {
  return sha256(
    `${b.index}|${b.timestamp}|${b.type}|${b.productId ?? ""}|${b.data}|${b.prevHash}|${b.nonce}`,
  );
}

export function mineBlock(
  prev: Block | undefined,
  payload: { timestamp: string; type: BlockType; productId: string | null; data: string },
): Block {
  const base = {
    index: prev ? prev.index + 1 : 0,
    prevHash: prev ? prev.hash : "0".repeat(64),
    ...payload,
  };
  let nonce = 0;
  let hash = computeHash({ ...base, nonce });
  while (!hash.startsWith(TARGET)) {
    nonce++;
    hash = computeHash({ ...base, nonce });
  }
  return { ...base, nonce, hash };
}

export type ChainCheck = { valid: true; brokenAt: null } | { valid: false; brokenAt: number };

/** A chain is valid when every block's hash matches its contents and links to the previous hash. */
export function validateChain(blocks: Block[]): ChainCheck {
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i] as Block;
    const { hash, ...rest } = b;
    if (computeHash(rest) !== hash || !hash.startsWith(TARGET)) return { valid: false, brokenAt: b.index };
    if (i > 0 && b.prevHash !== (blocks[i - 1] as Block).hash) return { valid: false, brokenAt: b.index };
  }
  return { valid: true, brokenAt: null };
}

export const blockTypeLabel: Record<BlockType, string> = {
  GENESIS: "Genesis",
  REGISTRASI: "Registrasi",
  ANALISIS_AI: "Analisis AI",
  VERIFIKASI: "Verifikasi",
};

export function shortHash(hash: string, size = 8) {
  return `${hash.slice(0, size)}…${hash.slice(-6)}`;
}
