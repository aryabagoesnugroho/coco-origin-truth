// In-memory app store seeded with sample data. Changes last until the page is refreshed.
import { useSyncExternalStore } from "react";

import { mineBlock, type Block, type BlockType } from "./blockchain";
import { SEED_PRODUCTS, type Product, type ProductType, type Vote } from "./cocotrace-data";
import { resolveStatus, verdictFor, type ProductStatus, type Verdict } from "./cocotrace-rules";

export type CocoState = {
  products: Product[];
  blocks: Block[];
  tampered: { index: number; original: string } | null;
};

type ChainEvent = { timestamp: string; type: BlockType; productId: string | null; data: string };

function countVotes(votes: Vote[]) {
  return {
    setuju: votes.filter((x) => x.decision === "setuju").length,
    tolak: votes.filter((x) => x.decision === "tolak").length,
  };
}

function buildSeedChain(products: Product[]): Block[] {
  const events: ChainEvent[] = [];
  for (const p of products) {
    events.push({
      timestamp: `${p.registeredAt}T02:15:00.000Z`,
      type: "REGISTRASI",
      productId: p.id,
      data: JSON.stringify({ produk: p.name, produsen: p.producer, batch: p.batchCode, beratKg: p.weightKg, daerah: p.region }),
    });
    if (p.aiScore !== null) {
      events.push({
        timestamp: `${p.registeredAt}T06:40:00.000Z`,
        type: "ANALISIS_AI",
        productId: p.id,
        data: JSON.stringify({ skor: p.aiScore, hasil: verdictFor(p.aiScore) }),
      });
    }
    if (p.status !== "menunggu") {
      const last = p.votes.at(-1);
      events.push({
        timestamp: `${last?.date ?? p.registeredAt}T09:00:00.000Z`,
        type: "VERIFIKASI",
        productId: p.id,
        data: JSON.stringify({ status: p.status, ...countVotes(p.votes) }),
      });
    }
  }
  events.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  const chain: Block[] = [
    mineBlock(undefined, {
      timestamp: "2026-06-01T00:00:00.000Z",
      type: "GENESIS",
      productId: null,
      data: JSON.stringify({ pesan: "CocoTrace Genesis — Jaringan Gula Kelapa Nusantara" }),
    }),
  ];
  for (const e of events) chain.push(mineBlock(chain.at(-1), e));
  return chain;
}

const initialState: CocoState = {
  products: SEED_PRODUCTS,
  blocks: buildSeedChain(SEED_PRODUCTS),
  tampered: null,
};

let state: CocoState = initialState;
const listeners = new Set<() => void>();

function setState(next: CocoState) {
  state = next;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useCocoStore(): CocoState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => initialState,
  );
}

function appendBlock(blocks: Block[], event: Omit<ChainEvent, "timestamp">): Block[] {
  return [...blocks, mineBlock(blocks.at(-1), { ...event, timestamp: new Date().toISOString() })];
}

const today = () => new Date().toISOString().slice(0, 10);

export type NewProductInput = {
  name: string;
  type: ProductType;
  producer: string;
  village: string;
  region: string;
  productionDate: string;
  weightKg: number;
  treeCount: number;
  method: string;
  localKnowledge: string[];
};

export function addProduct(input: NewProductInput): Product {
  const nums = state.products.map((p) => Number(p.id.split("-").at(-1)));
  const next = Math.max(0, ...nums) + 1;
  const year = input.productionDate.slice(0, 4);
  const product: Product = {
    ...input,
    id: `GK-${year}-${String(next).padStart(4, "0")}`,
    batchCode: `BT-${input.productionDate.slice(5, 7)}${String(next).padStart(2, "0")}`,
    batchCount: 1,
    registeredAt: today(),
    aiScore: null,
    status: "menunggu",
    votes: [],
  };
  setState({
    ...state,
    products: [...state.products, product],
    blocks: appendBlock(state.blocks, {
      type: "REGISTRASI",
      productId: product.id,
      data: JSON.stringify({ produk: product.name, produsen: product.producer, batch: product.batchCode, beratKg: product.weightKg, daerah: product.region }),
    }),
  });
  return product;
}

export function saveAnalysis(productId: string, score: number, verdict: Verdict) {
  setState({
    ...state,
    products: state.products.map((p) => (p.id === productId ? { ...p, aiScore: score } : p)),
    blocks: appendBlock(state.blocks, {
      type: "ANALISIS_AI",
      productId,
      data: JSON.stringify({ skor: score, hasil: verdict }),
    }),
  });
}

export function castVote(productId: string, vote: Vote): ProductStatus {
  const product = state.products.find((p) => p.id === productId);
  if (!product) return "menunggu";
  const votes = [...product.votes.filter((x) => x.memberId !== vote.memberId), vote];
  const status = resolveStatus(votes);
  const changed = status !== product.status;
  setState({
    ...state,
    products: state.products.map((p) => (p.id === productId ? { ...p, votes, status } : p)),
    blocks: changed
      ? appendBlock(state.blocks, {
          type: "VERIFIKASI",
          productId,
          data: JSON.stringify({ status, ...countVotes(votes) }),
        })
      : state.blocks,
  });
  return status;
}

/** Demo: edit a block's data without re-mining so validation fails. */
export function tamperBlock(index: number) {
  if (state.tampered) return;
  const block = state.blocks.find((b) => b.index === index);
  if (!block) return;
  const altered = block.data.replace(/"beratKg":(\d+)/, (_, n) => `"beratKg":${Number(n) * 3}`);
  const data = altered === block.data ? block.data.replace(/}$/, ',"catatan":"diubah"}') : altered;
  setState({
    ...state,
    tampered: { index, original: block.data },
    blocks: state.blocks.map((b) => (b.index === index ? { ...b, data } : b)),
  });
}

export function restoreBlock() {
  const t = state.tampered;
  if (!t) return;
  setState({
    ...state,
    tampered: null,
    blocks: state.blocks.map((b) => (b.index === t.index ? { ...b, data: t.original } : b)),
  });
}
