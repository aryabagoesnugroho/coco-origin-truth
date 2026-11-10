import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { BrainCircuit, CheckCircle2, FilePlus2, Link2, QrCode, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { PageHeader, Panel } from "@/components/cocotrace/ui";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LOCAL_PRACTICES, PRODUCT_TYPES, REGIONS, type ProductType } from "@/lib/cocotrace-data";
import { addProduct } from "@/lib/cocotrace-store";

export const Route = createFileRoute("/registrasi")({
  head: () => ({
    meta: [
      { title: "Registrasi Produk — CocoTrace" },
      { name: "description", content: "Daftarkan batch gula kelapa baru lengkap dengan asal-usul dan praktik pengetahuan lokal." },
      { property: "og:title", content: "Registrasi Produk — CocoTrace" },
      { property: "og:description", content: "Formulir registrasi produk gula kelapa CocoTrace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RegisterPage,
});

const schema = z.object({
  name: z.string().trim().min(3, "Nama produk minimal 3 karakter").max(80),
  type: z.enum(["Gula Semut", "Gula Cetak", "Gula Cair"]),
  producer: z.string().trim().min(3, "Nama produsen wajib diisi").max(80),
  village: z.string().trim().min(2, "Desa wajib diisi").max(60),
  region: z.string().min(1, "Pilih kabupaten"),
  productionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal produksi wajib diisi"),
  weightKg: z.coerce.number().positive("Berat harus lebih dari 0").max(100000),
  treeCount: z.coerce.number().int().min(0).max(100000),
  method: z.string().trim().min(3, "Metode pengolahan wajib diisi").max(120),
});

type FormState = {
  name: string;
  type: ProductType;
  producer: string;
  village: string;
  region: string;
  productionDate: string;
  weightKg: string;
  treeCount: string;
  method: string;
};

const empty: FormState = {
  name: "",
  type: "Gula Semut",
  producer: "",
  village: "",
  region: "",
  productionDate: "",
  weightKg: "",
  treeCount: "",
  method: "Tradisional, tungku kayu bakar",
};

const steps = [
  { icon: FilePlus2, title: "Registrasi", text: "Data asal-usul & praktik lokal dicatat." },
  { icon: BrainCircuit, title: "Analisis AI", text: "Skor keaslian dari parameter mutu." },
  { icon: Users, title: "Verifikasi Komunitas", text: `Penderes & tokoh desa memberi penilaian.` },
  { icon: Link2, title: "Blockchain", text: "Setiap tahap dikunci dalam blok berantai." },
  { icon: QrCode, title: "QR Code", text: "Pembeli memindai untuk melihat jejaknya." },
];

function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState<FormState>(empty);
  const [practices, setPractices] = useState<string[]>([]);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((f) => ({ ...f, [k]: v }));

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      const errs: Partial<Record<keyof FormState, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof FormState;
        errs[key] ??= issue.message;
      }
      setErrors(errs);
      toast.error("Periksa kembali formulir", { description: "Beberapa isian belum lengkap." });
      return;
    }
    setErrors({});
    const product = addProduct({ ...parsed.data, localKnowledge: practices });
    toast.success("Produk berhasil didaftarkan", {
      description: `${product.id} tercatat di blockchain dan menunggu analisis AI.`,
    });
    navigate({ to: "/produk/$id", params: { id: product.id } });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={FilePlus2}
        title="Registrasi Produk"
        description="Daftarkan batch gula kelapa baru. Data ini menjadi blok pertama dalam jejak keaslian produk."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={onSubmit} className="space-y-6 lg:col-span-2" noValidate>
          <Panel title="Informasi Produk">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nama produk" error={errors.name} className="sm:col-span-2">
                <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="cth. Gula Semut Organik Cilongok" />
              </Field>
              <Field label="Jenis produk">
                <Select value={form.type} onValueChange={(v) => set("type", v as ProductType)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PRODUCT_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Tanggal produksi" error={errors.productionDate}>
                <Input type="date" value={form.productionDate} onChange={(e) => set("productionDate", e.target.value)} />
              </Field>
              <Field label="Berat total (kg)" error={errors.weightKg}>
                <Input type="number" inputMode="decimal" min={0} value={form.weightKg} onChange={(e) => set("weightKg", e.target.value)} placeholder="250" />
              </Field>
              <Field label="Jumlah pohon disadap" error={errors.treeCount}>
                <Input type="number" inputMode="numeric" min={0} value={form.treeCount} onChange={(e) => set("treeCount", e.target.value)} placeholder="120" />
              </Field>
              <Field label="Metode pengolahan" error={errors.method} className="sm:col-span-2">
                <Input value={form.method} onChange={(e) => set("method", e.target.value)} />
              </Field>
            </div>
          </Panel>

          <Panel title="Produsen & Lokasi">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nama produsen / kelompok tani" error={errors.producer} className="sm:col-span-2">
                <Input value={form.producer} onChange={(e) => set("producer", e.target.value)} placeholder="cth. KTH Manggar Sari" />
              </Field>
              <Field label="Desa" error={errors.village}>
                <Input value={form.village} onChange={(e) => set("village", e.target.value)} placeholder="cth. Cilongok" />
              </Field>
              <Field label="Kabupaten" error={errors.region}>
                <Select value={form.region} onValueChange={(v) => set("region", v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih kabupaten" />
                  </SelectTrigger>
                  <SelectContent>
                    {REGIONS.map((r) => (
                      <SelectItem key={r} value={r}>
                        {r}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
          </Panel>

          <Panel title="Pengetahuan Lokal" description="Centang praktik tradisional yang diterapkan pada batch ini">
            <div className="grid gap-2 sm:grid-cols-2">
              {LOCAL_PRACTICES.map((p) => {
                const checked = practices.includes(p);
                return (
                  <label
                    key={p}
                    className="flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm transition-colors hover:bg-muted has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary-soft"
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(c) =>
                        setPractices((prev) => (c ? [...prev, p] : prev.filter((x) => x !== p)))
                      }
                      className="mt-0.5"
                    />
                    {p}
                  </label>
                );
              })}
            </div>
          </Panel>

          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setForm(empty);
                setPractices([]);
                setErrors({});
              }}
            >
              Reset
            </Button>
            <Button type="submit" size="lg">
              <CheckCircle2 /> Daftarkan & Catat di Blockchain
            </Button>
          </div>
        </form>

        <aside className="space-y-6">
          <Panel title="Alur Verifikasi">
            <ol className="space-y-4">
              {steps.map((s, i) => (
                <li key={s.title} className="flex gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                    <s.icon className="size-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold">
                      {i + 1}. {s.title}
                    </p>
                    <p className="text-xs text-muted-foreground">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Panel>
          <div className="rounded-2xl bg-secondary p-5 text-sm text-secondary-foreground">
            <p className="font-semibold">Tips</p>
            <p className="mt-1 text-secondary-foreground/80">
              Semakin lengkap praktik pengetahuan lokal yang dilaporkan, semakin mudah komunitas memverifikasi keaslian produk.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Field({
  label,
  error,
  className,
  children,
}: {
  label: string;
  error?: string | undefined;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <Label className="mb-1.5 block text-sm font-medium">{label}</Label>
      {children}
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}
