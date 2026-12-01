import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, BrainCircuit, CheckCircle2, Leaf, MapPin, QrCode, Users, XCircle } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

import { PageHeader, Panel, ScoreRing, StatusBadge } from "@/components/cocotrace/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { blockTypeLabel, shortHash } from "@/lib/blockchain";
import { MEMBERS } from "@/lib/cocotrace-data";
import { APPROVALS_REQUIRED, verdictFor, verdictLabel } from "@/lib/cocotrace-rules";
import { useCocoStore } from "@/lib/cocotrace-store";
import { formatDate, formatDateTime, formatNumber } from "@/lib/format";
import { useOrigin } from "@/lib/use-origin";

export const Route = createFileRoute("/produk/$id")({
  head: ({ params }) => ({
    meta: [
      { title: `Produk ${params.id} — CocoTrace` },
      { name: "description", content: `Jejak asal-usul, analisis AI, verifikasi komunitas, dan catatan blockchain untuk produk gula kelapa ${params.id}.` },
      { property: "og:title", content: `Produk ${params.id} — CocoTrace` },
      { property: "og:description", content: `Ketertelusuran lengkap produk gula kelapa ${params.id}.` },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProductDetail,
});

function ProductDetail() {
  const { id } = Route.useParams();
  const { products, blocks, storageReady } = useCocoStore();
  const origin = useOrigin();
  const p = products.find((x) => x.id === id);

  if (!p) {
    if (!storageReady) return <p role="status" className="py-12 text-center text-muted-foreground">Memuat produk tersimpan…</p>;
    return (
      <div className="py-20 text-center">
        <h1 className="font-display text-2xl font-semibold">Produk tidak ditemukan</h1>
        <p className="mt-2 text-sm text-muted-foreground">Produk dengan ID {id} belum terdaftar.</p>
        <Button asChild className="mt-6">
          <Link to="/produk">Kembali ke Data Produk</Link>
        </Button>
      </div>
    );
  }

  const chain = blocks.filter((b) => b.productId === p.id);
  const approvals = p.votes.filter((v) => v.decision === "setuju").length;

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link to="/produk">
          <ArrowLeft /> Data Produk
        </Link>
      </Button>
      <PageHeader
        title={p.name}
        description={`${p.id} · ${p.type} · Batch ${p.batchCode}`}
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/analisis-ai" search={{ id: p.id }}>
                <BrainCircuit /> Analisis AI
              </Link>
            </Button>
            <Button asChild>
              <Link to="/qr-code" search={{ id: p.id }}>
                <QrCode /> Cetak QR
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Panel title="Asal-usul Produk" action={<StatusBadge status={p.status} />}>
            {p.photoUrl && <img src={p.photoUrl} alt={`Foto ${p.name}`} className="mb-5 max-h-96 w-full rounded-lg object-contain" />}
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <Info label="Produsen" value={p.producer} />
              <Info label="Lokasi" value={[p.village, p.region].filter(Boolean).join(", ")} icon={<MapPin className="size-3.5" />} />
              <Info label="Nomor batch" value={p.batchCode} />
              <Info label="Jenis bahan baku" value={p.rawMaterial ?? "Nira kelapa"} />
              <Info label="Warna gula kelapa" value={p.color ?? "Belum dilaporkan"} />
              <Info label="Aroma" value={p.aroma ?? "Belum dilaporkan"} />
              <Info label="Tekstur" value={p.texture ?? "Belum dilaporkan"} />
              <Info label="Tanggal produksi" value={formatDate(p.productionDate)} />
              <Info label="Tanggal registrasi" value={formatDate(p.registeredAt)} />
              <Info label="Berat total" value={p.weightKg ? `${formatNumber(p.weightKg)} kg` : "Tidak dilaporkan"} />
              <Info label="Pohon kelapa disadap" value={p.treeCount ? `${p.treeCount} pohon` : "Tidak dilaporkan"} />
              <Info label="Metode pengolahan" value={p.method} />
              <Info label="Jumlah batch" value={`${p.batchCount} batch`} />
            </dl>
          </Panel>

          <Panel title="Pengetahuan Lokal" description="Praktik tradisional yang dilaporkan produsen">
            {p.localKnowledge.length ? (
              <ul className="grid gap-2 sm:grid-cols-2">
                {p.localKnowledge.map((k) => (
                  <li key={k} className="flex items-start gap-2 rounded-lg bg-secondary/60 px-3 py-2 text-sm">
                    <Leaf className="mt-0.5 size-4 shrink-0 text-primary" /> {k}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Tidak ada praktik lokal yang dilaporkan.</p>
            )}
          </Panel>

          <Panel title="Catatan Blockchain" description={`${chain.length} blok terkait produk ini`}>
            <ol className="space-y-3">
              {chain.map((b) => (
                <li key={b.index} className="flex flex-col gap-1 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-medium">
                      Blok #{b.index} · {blockTypeLabel[b.type]}
                    </p>
                    <p className="text-xs text-muted-foreground">{formatDateTime(b.timestamp)}</p>
                  </div>
                  <code className="font-mono text-xs text-muted-foreground">{shortHash(b.hash, 12)}</code>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Analisis AI">
            {p.aiScore !== null ? (
              <div className="flex flex-col items-center text-center">
                <ScoreRing score={p.aiScore} />
                <p className="mt-3 text-sm font-semibold">{verdictLabel[verdictFor(p.aiScore)]}</p>
              </div>
            ) : (
              <div className="text-center">
                <p className="text-sm text-muted-foreground">Produk belum dianalisis.</p>
                <Button asChild size="sm" className="mt-3">
                  <Link to="/analisis-ai" search={{ id: p.id }}>
                    Jalankan analisis
                  </Link>
                </Button>
              </div>
            )}
          </Panel>

          <Panel
            title="Verifikasi Komunitas"
            action={
              <Badge variant="soft" className="rounded-full">
                <Users className="mr-1 size-3" /> {approvals}/{APPROVALS_REQUIRED}
              </Badge>
            }
          >
            {p.votes.length ? (
              <ul className="space-y-3">
                {p.votes.map((v) => {
                  const m = MEMBERS.find((x) => x.id === v.memberId);
                  return (
                    <li key={v.memberId} className="flex gap-2.5 text-sm">
                      {v.decision === "setuju" ? (
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
                      ) : (
                        <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
                      )}
                      <div>
                        <p className="font-medium">
                          {m?.name} <span className="font-normal text-muted-foreground">· {m?.role}</span>
                        </p>
                        <p className="text-xs text-muted-foreground">“{v.note}” · {formatDate(v.date)}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Belum ada penilaian dari komunitas.</p>
            )}
          </Panel>

          <Panel title="QR Ketertelusuran">
            <div className="flex flex-col items-center gap-3">
              <div className="rounded-xl bg-card p-3 ring-1 ring-border">
                <QRCodeSVG value={`${origin}/produk/${p.id}`} size={140} fgColor="currentColor" className="text-primary" />
              </div>
              <p className="font-mono text-xs text-muted-foreground">{p.id}</p>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

function Info({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{label}</dt>
      <dd className="mt-1 flex items-center gap-1.5 text-sm font-medium">
        {icon}
        {value}
      </dd>
    </div>
  );
}
