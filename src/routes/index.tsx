import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Clock, Layers, Link2, Package, ShieldCheck } from "lucide-react";
import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from "recharts";

import heroImg from "@/assets/gula-kelapa.jpg";
import { CURRENT_USER } from "@/components/cocotrace/AppHeader";
import { Panel, ScoreBadge, StatCard, StatusBadge } from "@/components/cocotrace/ui";
import { Button } from "@/components/ui/button";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { blockTypeLabel, shortHash } from "@/lib/blockchain";
import { useCocoStore } from "@/lib/cocotrace-store";
import { formatDate, formatDateTime, formatNumber, monthLabel } from "@/lib/format";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — CocoTrace" },
      { name: "description", content: "Ringkasan produk gula kelapa terdaftar, batch produksi, dan status verifikasi di CocoTrace." },
      { property: "og:title", content: "Dashboard — CocoTrace" },
      { property: "og:description", content: "Ringkasan produk, batch, dan verifikasi keaslian gula kelapa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

const barConfig = {
  terverifikasi: { label: "Terverifikasi", color: "var(--chart-1)" },
  menunggu: { label: "Menunggu", color: "var(--chart-4)" },
  ditolak: { label: "Ditolak", color: "var(--chart-2)" },
} satisfies ChartConfig;

function Dashboard() {
  const { products, blocks } = useCocoStore();

  const stats = useMemo(() => {
    const verified = products.filter((p) => p.status === "terverifikasi").length;
    const pending = products.filter((p) => p.status === "menunggu").length;
    const rejected = products.filter((p) => p.status === "ditolak").length;
    const batches = products.reduce((s, p) => s + p.batchCount, 0);
    const weight = products.filter((p) => p.status === "terverifikasi").reduce((s, p) => s + p.weightKg, 0);
    return { verified, pending, rejected, batches, weight };
  }, [products]);

  const monthly = useMemo(() => {
    const map = new Map<string, { terverifikasi: number; menunggu: number; ditolak: number }>();
    for (const p of products) {
      const key = p.registeredAt.slice(0, 7);
      const row = map.get(key) ?? { terverifikasi: 0, menunggu: 0, ditolak: 0 };
      row[p.status]++;
      map.set(key, row);
    }
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([k, row]) => ({ bulan: monthLabel(k), ...row }));
  }, [products]);

  const pie = [
    { key: "terverifikasi", name: "Terverifikasi", value: stats.verified, fill: "var(--chart-1)" },
    { key: "menunggu", name: "Menunggu", value: stats.pending, fill: "var(--chart-4)" },
    { key: "ditolak", name: "Ditolak", value: stats.rejected, fill: "var(--chart-2)" },
  ];

  const latest = [...products]
    .sort((a, b) => b.registeredAt.localeCompare(a.registeredAt) || b.id.localeCompare(a.id))
    .slice(0, 6);
  const recentBlocks = [...blocks].reverse().slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Welcome banner */}
      <section className="relative overflow-hidden rounded-3xl bg-weave text-primary-foreground shadow-elevated">
        <img
          src={heroImg}
          alt="Gula kelapa cetak dan gula semut dalam wadah tradisional"
          width={1280}
          height={768}
          className="absolute inset-y-0 right-0 hidden h-full w-1/2 object-cover object-right opacity-90 [mask-image:linear-gradient(to_right,transparent,black_45%)] md:block"
        />
        <div className="relative max-w-xl p-6 md:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary-foreground/70">
            Selamat datang kembali
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold leading-tight md:text-4xl">
            Halo, {CURRENT_USER.name.split(" ")[0]}. Ada {stats.pending} produk menunggu verifikasi.
          </h1>
          <p className="mt-3 text-sm text-primary-foreground/80">
            {formatNumber(stats.weight)} kg gula kelapa murni telah terverifikasi dan tercatat di rantai blok.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button asChild variant="secondary" className="rounded-full">
              <Link to="/verifikasi">
                Tinjau verifikasi <ArrowRight />
              </Link>
            </Button>
            <Button
              asChild
              variant="ghost"
              className="rounded-full text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
            >
              <Link to="/registrasi">Registrasi produk baru</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Produk Terdaftar" value={products.length} hint="Semua jenis gula kelapa" icon={Package} />
        <StatCard label="Total Batch Produksi" value={stats.batches} hint="Dari seluruh produsen" icon={Layers} tone="caramel" />
        <StatCard
          label="Produk Terverifikasi"
          value={stats.verified}
          hint={`${Math.round((stats.verified / Math.max(products.length, 1)) * 100)}% dari total produk`}
          icon={ShieldCheck}
          tone="success"
        />
        <StatCard label="Menunggu Verifikasi" value={stats.pending} hint="Perlu tinjauan komunitas" icon={Clock} tone="warning" />
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Grafik Jumlah Produk" description="Produk terdaftar per bulan berdasarkan status" className="lg:col-span-2">
          <ChartContainer config={barConfig} className="h-[280px] w-full">
            <BarChart data={monthly} margin={{ left: -16, right: 8 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="bulan" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar dataKey="terverifikasi" stackId="a" fill="var(--color-terverifikasi)" />
              <Bar dataKey="menunggu" stackId="a" fill="var(--color-menunggu)" />
              <Bar dataKey="ditolak" stackId="a" fill="var(--color-ditolak)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ChartContainer>
        </Panel>

        <Panel title="Status Verifikasi" description="Distribusi seluruh produk">
          <ChartContainer config={barConfig} className="mx-auto h-[190px] w-full">
            <PieChart>
              <ChartTooltip content={<ChartTooltipContent hideLabel nameKey="key" />} />
              <Pie data={pie} dataKey="value" nameKey="key" innerRadius={52} outerRadius={80} strokeWidth={3}>
                {pie.map((d) => (
                  <Cell key={d.key} fill={d.fill} />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
          <ul className="mt-4 space-y-2">
            {pie.map((d) => (
              <li key={d.key} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full" style={{ background: d.fill }} />
                  {d.name}
                </span>
                <span className="font-semibold tabular-nums">{d.value}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      {/* Latest products + chain activity */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Panel
          title="Produk Terbaru"
          description="Enam produk terakhir yang didaftarkan"
          className="lg:col-span-2"
          action={
            <Button asChild variant="ghost" size="sm">
              <Link to="/produk">
                Lihat semua <ArrowRight />
              </Link>
            </Button>
          }
        >
          <div className="-mx-5 -my-5 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-5">Produk</TableHead>
                  <TableHead>Produsen</TableHead>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Skor AI</TableHead>
                  <TableHead className="pr-5">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {latest.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="pl-5">
                      <Link to="/produk/$id" params={{ id: p.id }} className="font-medium hover:text-primary hover:underline">
                        {p.name}
                      </Link>
                      <p className="font-mono text-xs text-muted-foreground">{p.id}</p>
                    </TableCell>
                    <TableCell className="text-sm">{p.producer}</TableCell>
                    <TableCell className="text-sm whitespace-nowrap">{formatDate(p.registeredAt)}</TableCell>
                    <TableCell>
                      <ScoreBadge score={p.aiScore} />
                    </TableCell>
                    <TableCell className="pr-5">
                      <StatusBadge status={p.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Panel>

        <Panel
          title="Aktivitas Blockchain"
          description="Blok terbaru di rantai"
          action={
            <Button asChild variant="ghost" size="icon" aria-label="Buka blockchain">
              <Link to="/blockchain">
                <Link2 />
              </Link>
            </Button>
          }
        >
          <ol className="relative space-y-4 border-l border-dashed pl-5">
            {recentBlocks.map((b) => (
              <li key={b.index} className="relative">
                <span className="absolute top-1 -left-[25px] size-2.5 rounded-full bg-primary ring-4 ring-primary-soft" />
                <p className="text-sm font-medium">
                  Blok #{b.index} · {blockTypeLabel[b.type]}
                </p>
                <p className="font-mono text-xs text-muted-foreground">{shortHash(b.hash)}</p>
                <p className="text-xs text-muted-foreground">
                  {b.productId ?? "—"} · {formatDateTime(b.timestamp)}
                </p>
              </li>
            ))}
          </ol>
        </Panel>
      </div>
    </div>
  );
}
