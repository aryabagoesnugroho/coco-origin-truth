import { createFileRoute, Link } from "@tanstack/react-router";
import { Eye, FilePlus2, Package, QrCode, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { PageHeader, Panel, ScoreBadge, StatusBadge } from "@/components/cocotrace/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PRODUCT_TYPES } from "@/lib/cocotrace-data";
import { useCocoStore } from "@/lib/cocotrace-store";
import { formatDate, formatNumber } from "@/lib/format";

export const Route = createFileRoute("/produk/")({
  head: () => ({
    meta: [
      { title: "Data Produk — CocoTrace" },
      { name: "description", content: "Daftar seluruh produk gula kelapa terdaftar beserta batch, produsen, skor AI, dan status verifikasi." },
      { property: "og:title", content: "Data Produk — CocoTrace" },
      { property: "og:description", content: "Daftar produk gula kelapa terdaftar dan status keasliannya." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProductsPage,
});

function ProductsPage() {
  const { products } = useCocoStore();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("semua");
  const [type, setType] = useState("semua");

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return [...products]
      .sort((a, b) => b.id.localeCompare(a.id))
      .filter((p) => status === "semua" || p.status === status)
      .filter((p) => type === "semua" || p.type === type)
      .filter(
        (p) =>
          !term ||
          [p.id, p.name, p.producer, p.region, p.batchCode, p.village].some((x) => x.toLowerCase().includes(term)),
      );
  }, [products, q, status, type]);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Package}
        title="Data Produk"
        description="Seluruh produk gula kelapa yang terdaftar di CocoTrace beserta asal-usul dan status keasliannya."
        actions={
          <Button asChild>
            <Link to="/registrasi">
              <FilePlus2 /> Registrasi Produk
            </Link>
          </Button>
        }
      />

      <Panel>
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari nama, ID, batch, produsen, atau daerah…"
              className="pl-9"
            />
          </div>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="md:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="semua">Semua status</SelectItem>
              <SelectItem value="terverifikasi">Terverifikasi</SelectItem>
              <SelectItem value="menunggu">Menunggu</SelectItem>
              <SelectItem value="ditolak">Ditolak</SelectItem>
            </SelectContent>
          </Select>
          <Select value={type} onValueChange={setType}>
            <SelectTrigger className="md:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="semua">Semua jenis</SelectItem>
              {PRODUCT_TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="-mx-5 mt-5 -mb-5 overflow-x-auto border-t">
          <Table className="min-w-[1100px]">
            <TableHeader>
              <TableRow>
                <TableHead className="pl-5">ID / Produk</TableHead>
                <TableHead>Jenis</TableHead>
                <TableHead>Produsen & Daerah</TableHead>
                <TableHead>Batch</TableHead>
                <TableHead>Berat</TableHead>
                <TableHead>Tgl Produksi</TableHead>
                <TableHead>Skor AI</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="pr-5 text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="min-w-64 pl-5">
                    <p className="font-medium">{p.name}</p>
                    <p title={p.id} className="max-w-64 truncate font-mono text-xs text-muted-foreground">{p.id}</p>
                  </TableCell>
                  <TableCell className="text-sm whitespace-nowrap">{p.type}</TableCell>
                  <TableCell className="text-sm">
                    <p>{p.producer}</p>
                    <p className="text-xs text-muted-foreground">
                      {[p.village, p.region.split(",")[0]].filter(Boolean).join(", ")}
                    </p>
                  </TableCell>
                  <TableCell className="font-mono text-xs whitespace-nowrap">
                    {p.batchCode}
                    <span className="block text-muted-foreground">{p.batchCount} batch</span>
                  </TableCell>
                  <TableCell className="text-sm whitespace-nowrap tabular-nums">{p.weightKg ? `${formatNumber(p.weightKg)} kg` : "—"}</TableCell>
                  <TableCell className="text-sm whitespace-nowrap">{formatDate(p.productionDate)}</TableCell>
                  <TableCell>
                    <ScoreBadge score={p.aiScore} />
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={p.status} />
                  </TableCell>
                  <TableCell className="pr-5">
                    <div className="flex justify-end gap-1">
                      <Button asChild variant="ghost" size="icon" aria-label={`Detail ${p.name}`}>
                        <Link to="/produk/$id" params={{ id: p.id }}>
                          <Eye />
                        </Link>
                      </Button>
                      <Button asChild variant="ghost" size="icon" aria-label={`QR ${p.name}`}>
                        <Link to="/qr-code" search={{ id: p.id }}>
                          <QrCode />
                        </Link>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} className="py-12 text-center text-sm text-muted-foreground">
                    Tidak ada produk yang cocok dengan filter.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Panel>
      <p className="text-xs text-muted-foreground">
        Menampilkan {rows.length} dari {products.length} produk · Produk registrasi tersimpan di perangkat ini; produk lainnya merupakan contoh.
      </p>
    </div>
  );
}
