import { createFileRoute } from "@tanstack/react-router";
import { Copy, Download, Printer, QrCode } from "lucide-react";
import { QRCodeCanvas, QRCodeSVG } from "qrcode.react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Logo } from "@/components/cocotrace/Logo";
import { PageHeader, Panel, StatusBadge } from "@/components/cocotrace/ui";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCocoStore } from "@/lib/cocotrace-store";
import { formatDate, formatNumber } from "@/lib/format";
import { useOrigin } from "@/lib/use-origin";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/qr-code")({
  validateSearch: (s: Record<string, unknown>): { id?: string | undefined } => ({
    id: typeof s["id"] === "string" ? s["id"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "QR Code — CocoTrace" },
      { name: "description", content: "Buat dan unduh label QR ketertelusuran untuk setiap produk gula kelapa." },
      { property: "og:title", content: "QR Code — CocoTrace" },
      { property: "og:description", content: "Label QR ketertelusuran produk gula kelapa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: QrPage,
});

function QrPage() {
  const search = Route.useSearch();
  const { products } = useCocoStore();
  const origin = useOrigin();
  const [productId, setProductId] = useState(search.id ?? products.find((p) => p.status === "terverifikasi")?.id ?? "");
  const canvasWrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (search.id) setProductId(search.id);
  }, [search.id]);

  const p = products.find((x) => x.id === productId);
  const url = p ? `${origin}/produk/${p.id}` : "";

  const download = () => {
    const canvas = canvasWrap.current?.querySelector("canvas");
    if (!canvas || !p) return;
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `cocotrace-${p.id}.png`;
    a.click();
    toast.success("QR code diunduh");
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Tautan disalin");
    } catch {
      toast.error("Gagal menyalin tautan");
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print">
        <PageHeader
          icon={QrCode}
          title="QR Code"
          description="Cetak label QR untuk kemasan. Pembeli memindai label untuk melihat asal-usul, skor AI, dan catatan blockchain produk."
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="no-print space-y-6 lg:col-span-2">
          <Panel title="Pilih Produk">
            <Select value={productId} onValueChange={setProductId}>
              <SelectTrigger className="h-11">
                <SelectValue placeholder="Pilih produk" />
              </SelectTrigger>
              <SelectContent>
                {products.map((x) => (
                  <SelectItem key={x.id} value={x.id}>
                    {x.id} — {x.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {p && p.status !== "terverifikasi" && (
              <p className="mt-3 rounded-lg bg-warning/15 px-3 py-2 text-xs text-warning-foreground">
                Produk ini belum terverifikasi. Label tetap dapat dicetak, namun statusnya akan terlihat oleh pembeli.
              </p>
            )}
            <div className="mt-5 grid gap-2">
              <Button onClick={download} disabled={!p}>
                <Download /> Unduh PNG
              </Button>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" onClick={() => window.print()} disabled={!p}>
                  <Printer /> Cetak
                </Button>
                <Button variant="outline" onClick={copy} disabled={!p}>
                  <Copy /> Salin tautan
                </Button>
              </div>
            </div>
            {p && <p className="mt-3 truncate font-mono text-xs text-muted-foreground">{url}</p>}
          </Panel>

          <Panel title="Produk Terverifikasi" description="Klik untuk memilih">
            <div className="grid grid-cols-3 gap-3">
              {products
                .filter((x) => x.status === "terverifikasi")
                .map((x) => (
                  <button
                    key={x.id}
                    onClick={() => setProductId(x.id)}
                    className={cn(
                      "flex flex-col items-center gap-1.5 rounded-xl border p-2 transition-colors hover:bg-muted",
                      x.id === productId && "border-primary bg-primary-soft",
                    )}
                  >
                    <QRCodeSVG value={`${origin}/produk/${x.id}`} size={56} className="text-primary" fgColor="currentColor" bgColor="transparent" />
                    <span className="font-mono text-[10px]">{x.id.slice(-4)}</span>
                  </button>
                ))}
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-3">
          {p ? (
            <div className="mx-auto max-w-md overflow-hidden rounded-3xl border-2 border-primary bg-card shadow-elevated">
              <div className="flex items-center justify-between bg-primary px-6 py-4 text-primary-foreground">
                <Logo subtitle={false} className="[&_span.bg-primary]:bg-primary-foreground [&_span.bg-primary]:text-primary" />
                <span className="text-xs font-semibold uppercase tracking-widest opacity-80">Label Asli</span>
              </div>
              <div className="flex flex-col items-center px-6 py-6 text-center">
                <div ref={canvasWrap} className="rounded-2xl bg-card p-3 ring-1 ring-border">
                  <QRCodeCanvas value={url} size={220} level="M" marginSize={1} />
                </div>
                <p className="mt-4 font-display text-xl font-semibold">{p.name}</p>
                <p className="font-mono text-sm text-muted-foreground">
                  {p.id} · {p.batchCode}
                </p>
                <div className="mt-3">
                  <StatusBadge status={p.status} />
                </div>
                <dl className="mt-5 grid w-full grid-cols-2 gap-3 rounded-2xl bg-secondary/60 p-4 text-left text-xs">
                  <div>
                    <dt className="text-muted-foreground">Produsen</dt>
                    <dd className="font-semibold">{p.producer}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Asal</dt>
                    <dd className="font-semibold">{p.village}, {p.region.split(",")[0]}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Produksi</dt>
                    <dd className="font-semibold">{formatDate(p.productionDate)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Berat batch</dt>
                    <dd className="font-semibold">{formatNumber(p.weightKg)} kg</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Skor AI</dt>
                    <dd className="font-semibold">{p.aiScore ?? "—"}{p.aiScore !== null && "/100"}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Verifikator</dt>
                    <dd className="font-semibold">{p.votes.filter((v) => v.decision === "setuju").length} anggota</dd>
                  </div>
                </dl>
                <p className="mt-4 text-xs text-muted-foreground">Pindai untuk melihat jejak lengkap produk ini.</p>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed p-16 text-center text-sm text-muted-foreground">
              Pilih produk untuk membuat label QR.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
