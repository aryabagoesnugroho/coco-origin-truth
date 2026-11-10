import { createFileRoute, Link } from "@tanstack/react-router";
import { Blocks, Cpu, Hash, Link2, RotateCcw, ShieldAlert, ShieldCheck, Skull } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { PageHeader, StatCard } from "@/components/cocotrace/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DIFFICULTY, blockTypeLabel, computeHash, shortHash, validateChain, type Block, type BlockType } from "@/lib/blockchain";
import { restoreBlock, tamperBlock, useCocoStore } from "@/lib/cocotrace-store";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/blockchain")({
  head: () => ({
    meta: [
      { title: "Blockchain Records — CocoTrace" },
      { name: "description", content: "Simulasi rantai blok yang mencatat registrasi, analisis AI, dan verifikasi setiap produk gula kelapa." },
      { property: "og:title", content: "Blockchain Records — CocoTrace" },
      { property: "og:description", content: "Catatan blockchain ketertelusuran gula kelapa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BlockchainPage,
});

const typeVariant: Record<BlockType, "soft" | "caramel" | "success" | "secondary"> = {
  GENESIS: "secondary",
  REGISTRASI: "soft",
  ANALISIS_AI: "caramel",
  VERIFIKASI: "success",
};

function BlockchainPage() {
  const { blocks, tampered } = useCocoStore();
  const [filter, setFilter] = useState<"semua" | BlockType>("semua");
  const [limit, setLimit] = useState(10);
  const chain = useMemo(() => validateChain(blocks), [blocks]);

  const list = useMemo(
    () => [...blocks].reverse().filter((b) => filter === "semua" || b.type === filter),
    [blocks, filter],
  );

  const onValidate = () => {
    if (chain.valid) toast.success("Rantai valid", { description: `${blocks.length} blok diperiksa, semua hash cocok.` });
    else toast.error(`Rantai rusak di blok #${chain.brokenAt}`, { description: "Isi blok tidak cocok dengan hash yang tercatat." });
  };

  const onTamper = () => {
    const target = [...blocks].reverse().find((b) => b.type === "REGISTRASI");
    if (!target) return;
    tamperBlock(target.index);
    setFilter("semua");
    toast.warning(`Blok #${target.index} dimanipulasi`, { description: "Berat produk diubah tanpa menambang ulang blok." });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Link2}
        title="Blockchain Records"
        description="Simulasi buku besar: setiap registrasi, analisis AI, dan keputusan verifikasi dikunci dalam blok yang saling terhubung lewat hash SHA-256."
        actions={
          <>
            {tampered ? (
              <Button variant="outline" onClick={() => { restoreBlock(); toast.success("Data blok dipulihkan"); }}>
                <RotateCcw /> Pulihkan data
              </Button>
            ) : (
              <Button variant="outline" onClick={onTamper}>
                <Skull /> Simulasi manipulasi
              </Button>
            )}
            <Button onClick={onValidate}>
              <ShieldCheck /> Validasi Rantai
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Jumlah blok" value={blocks.length} icon={Blocks} />
        <StatCard label="Tingkat kesulitan" value={`${DIFFICULTY} nol`} hint="Proof-of-work simulasi" icon={Cpu} tone="caramel" />
        <StatCard label="Hash terakhir" value={blocks.at(-1)?.hash.slice(0, 8) ?? "—"} hint="SHA-256" icon={Hash} />
        <StatCard
          label="Status rantai"
          value={chain.valid ? "Valid" : "Rusak"}
          hint={chain.valid ? "Semua blok terhubung" : `Masalah di blok #${chain.brokenAt}`}
          icon={chain.valid ? ShieldCheck : ShieldAlert}
          tone={chain.valid ? "success" : "warning"}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Blok terbaru ditampilkan di atas.</p>
        <Select value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="semua">Semua jenis blok</SelectItem>
            {(Object.keys(blockTypeLabel) as BlockType[]).map((t) => (
              <SelectItem key={t} value={t}>
                {blockTypeLabel[t]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <ol className="space-y-0">
        {list.slice(0, limit).map((b, i) => (
          <BlockCard key={b.index} block={b} broken={!chain.valid && chain.brokenAt === b.index} last={i === Math.min(limit, list.length) - 1} />
        ))}
      </ol>
      {list.length > limit && (
        <div className="text-center">
          <Button variant="outline" onClick={() => setLimit((l) => l + 10)}>
            Tampilkan lebih banyak ({list.length - limit} lagi)
          </Button>
        </div>
      )}
    </div>
  );
}

function BlockCard({ block: b, broken, last }: { block: Block; broken: boolean; last: boolean }) {
  const data = useMemo(() => {
    try {
      return Object.entries(JSON.parse(b.data) as Record<string, unknown>);
    } catch {
      return [["data", b.data]] as [string, unknown][];
    }
  }, [b.data]);
  const { hash: _h, ...rest } = b;
  const recomputed = broken ? computeHash(rest) : null;

  return (
    <li className="relative pl-10">
      {!last && <span className="absolute top-10 bottom-0 left-[15px] w-0.5 bg-border" />}
      <span
        className={cn(
          "absolute top-5 left-0 flex size-8 items-center justify-center rounded-lg font-mono text-xs font-semibold",
          broken ? "bg-destructive text-destructive-foreground" : "bg-primary text-primary-foreground",
        )}
      >
        {b.index}
      </span>
      <div
        className={cn(
          "mb-4 rounded-2xl border bg-card p-4 shadow-card",
          broken && "border-destructive/60 ring-2 ring-destructive/20",
        )}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={typeVariant[b.type]} className="rounded-full">
            {blockTypeLabel[b.type]}
          </Badge>
          {b.productId && (
            <Link to="/produk/$id" params={{ id: b.productId }} className="font-mono text-xs font-medium hover:underline">
              {b.productId}
            </Link>
          )}
          <span className="ml-auto text-xs text-muted-foreground">{formatDateTime(b.timestamp)}</span>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {data.map(([k, v]) => (
            <span key={k} className="rounded-md bg-muted px-2 py-1 text-xs">
              <span className="text-muted-foreground">{k}:</span> <span className="font-medium">{String(v)}</span>
            </span>
          ))}
        </div>

        <dl className="mt-3 grid gap-1 font-mono text-[11px] sm:grid-cols-[auto_1fr] sm:gap-x-3">
          <dt className="text-muted-foreground">prev</dt>
          <dd className="truncate">{b.prevHash}</dd>
          <dt className="text-muted-foreground">hash</dt>
          <dd className={cn("truncate", broken ? "text-destructive line-through" : "text-primary")}>{b.hash}</dd>
          {recomputed && (
            <>
              <dt className="text-destructive">hitung</dt>
              <dd className="truncate text-destructive">{recomputed}</dd>
            </>
          )}
          <dt className="text-muted-foreground">nonce</dt>
          <dd>{b.nonce}</dd>
        </dl>
        {broken && (
          <p className="mt-3 flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
            <ShieldAlert className="size-4" /> Isi blok berubah — hash tidak lagi cocok ({shortHash(b.hash)}). Semua blok setelahnya tidak dapat dipercaya.
          </p>
        )}
      </div>
    </li>
  );
}
