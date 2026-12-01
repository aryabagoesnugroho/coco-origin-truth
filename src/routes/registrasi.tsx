import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, FilePlus2, ImagePlus, LoaderCircle, Save } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { PageHeader, Panel } from "@/components/cocotrace/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PRODUCT_TYPES } from "@/lib/cocotrace-data";
import { addProduct } from "@/lib/cocotrace-store";
import { makeBatchCode, registrationSchema, type RegistrationInput } from "@/lib/product-registration";
import { validateProductPhoto } from "@/lib/product-storage";

export const Route = createFileRoute("/registrasi")({
  head: () => ({ meta: [
    { title: "Registrasi Produk — CocoTrace" },
    { name: "description", content: "Daftarkan produk gula kelapa dengan asal produksi, karakteristik, nomor batch otomatis, dan foto produk." },
    { property: "og:title", content: "Registrasi Produk — CocoTrace" },
    { property: "og:description", content: "Registrasi produk gula kelapa beserta foto dan asal-usulnya di CocoTrace." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: RegisterPage,
});

const empty: RegistrationInput = { name: "", producer: "", region: "", productionDate: "", type: "Gula Semut", rawMaterial: "", color: "", aroma: "", texture: "", method: "" };
const fields: { key: Exclude<keyof RegistrationInput, "type">; label: string; placeholder?: string; type?: string }[] = [
  { key: "name", label: "Nama produk", placeholder: "Gula Semut Organik Cilongok" },
  { key: "producer", label: "Nama produsen", placeholder: "KTH Manggar Sari" },
  { key: "region", label: "Asal daerah produksi", placeholder: "Cilongok, Banyumas, Jawa Tengah" },
  { key: "productionDate", label: "Tanggal produksi", type: "date" },
  { key: "rawMaterial", label: "Jenis bahan baku", placeholder: "Nira kelapa murni" },
  { key: "color", label: "Warna gula kelapa", placeholder: "Cokelat keemasan" },
  { key: "aroma", label: "Aroma", placeholder: "Karamel alami, khas nira kelapa" },
  { key: "texture", label: "Tekstur", placeholder: "Butiran halus dan kering" },
  { key: "method", label: "Metode pengolahan", placeholder: "Tradisional, tungku kayu bakar" },
];

function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState<RegistrationInput>(empty);
  const [token, setToken] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const batchCode = token ? makeBatchCode(form.productionDate || new Date().toISOString().slice(0, 10), token) : "";

  useEffect(() => { setToken(crypto.randomUUID().slice(0, 8).toUpperCase()); }, []);
  useEffect(() => {
    if (!photo) { setPreview(""); return; }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaveError("");
    const parsed = registrationSchema.safeParse(form);
    const issues: Record<string, string> = {};
    if (!parsed.success) for (const issue of parsed.error.issues) issues[String(issue.path[0])] ??= issue.message;
    if (!photo) issues['photo'] = "Foto produk wajib diunggah";
    else {
      try { await validateProductPhoto(photo); }
      catch (error) { issues['photo'] = error instanceof Error ? error.message : "Foto tidak valid"; }
    }
    setErrors(issues);
    if (!parsed.success || !photo || Object.keys(issues).length) {
      toast.error("Periksa kembali formulir", { description: "Lengkapi semua kolom wajib dan foto produk." });
      return;
    }
    setSaving(true);
    try {
      const product = await addProduct(parsed.data, photo, batchCode);
      toast.success("Produk berhasil disimpan", { description: `Nomor batch ${product.batchCode}` });
      await navigate({ to: "/produk/$id", params: { id: product.id } });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Produk gagal disimpan. Silakan coba lagi.";
      setSaveError(message);
      toast.error("Produk gagal disimpan", { description: message });
    } finally { setSaving(false); }
  }

  return <div className="space-y-6">
    <PageHeader icon={FilePlus2} title="Registrasi Produk" description="Gula kelapa · Asal produksi · Karakteristik produk" />
    <form onSubmit={submit} noValidate className="grid items-start gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Panel title="Informasi Produk">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="batchCode" className="mb-1.5 block">Nomor batch otomatis</Label>
              <Input id="batchCode" value={batchCode} readOnly className="bg-muted font-mono text-sm" />
            </div>
            {fields.map((field) => <div key={field.key} className={field.key === "method" ? "sm:col-span-2" : ""}>
              <Label htmlFor={field.key} className="mb-1.5 block">{field.label} <span className="text-destructive">*</span></Label>
              <Input id={field.key} type={field.type || "text"} required maxLength={field.key === "name" || field.key === "producer" || field.key === "color" || field.key === "aroma" || field.key === "texture" ? 80 : 120} value={form[field.key]} placeholder={field.placeholder} disabled={saving}
                aria-invalid={Boolean(errors[field.key])} aria-describedby={errors[field.key] ? `${field.key}-error` : undefined}
                onChange={(event) => setForm((old) => ({ ...old, [field.key]: event.target.value }))} />
              {errors[field.key] && <p id={`${field.key}-error`} className="mt-1 text-xs text-destructive">{errors[field.key]}</p>}
            </div>)}
            <div>
              <Label htmlFor="type" className="mb-1.5 block">Jenis produk <span className="text-destructive">*</span></Label>
              <Select value={form.type} disabled={saving} onValueChange={(value) => {
                const type = PRODUCT_TYPES.find((option) => option === value);
                if (type) setForm((old) => ({ ...old, type }));
              }}><SelectTrigger id="type"><SelectValue /></SelectTrigger><SelectContent>
                {PRODUCT_TYPES.map((type) => <SelectItem key={type} value={type}>{type}</SelectItem>)}
              </SelectContent></Select>
            </div>
          </div>
        </Panel>
        {saveError && <p role="alert" className="rounded-lg border border-destructive bg-destructive/10 p-4 text-sm text-destructive">{saveError}</p>}
        <div className="flex flex-wrap justify-end gap-3">
          <Button type="button" variant="outline" disabled={saving} onClick={() => {
            setForm(empty); setPhoto(null); setErrors({}); setSaveError(""); setToken(crypto.randomUUID().slice(0, 8).toUpperCase());
            if (fileInput.current) fileInput.current.value = "";
          }}>Reset</Button>
          <Button type="submit" size="lg" disabled={saving || !token}>
            {saving ? <LoaderCircle className="animate-spin" /> : <Save />} {saving ? "Menyimpan…" : "Simpan Produk"}
          </Button>
        </div>
      </div>
      <div className="space-y-4">
        <Panel title="Foto Produk">
          <Label htmlFor="photo" className="mb-3 block">Upload foto produk <span className="text-destructive">*</span></Label>
          {preview ? <img src={preview} alt="Foto produk yang akan disimpan" className="mb-4 aspect-square w-full rounded-lg border object-contain" /> :
            <div className="mb-4 flex aspect-square items-center justify-center rounded-lg border border-dashed bg-muted"><ImagePlus className="size-12 text-muted-foreground" /></div>}
          <Input ref={fileInput} id="photo" type="file" accept="image/jpeg,image/png,image/webp" required disabled={saving} className="h-auto w-full min-w-0 py-2 text-xs" aria-invalid={Boolean(errors['photo'])} aria-describedby="photo-info" onChange={(event) => { setPhoto(event.target.files?.[0] ?? null); setErrors((old) => ({ ...old, photo: "" })); }} />
          <p id="photo-info" className="mt-2 text-xs text-muted-foreground">JPG, PNG, WebP · Maksimal 5 MB</p>
          {errors['photo'] && <p role="alert" className="mt-2 text-xs text-destructive">{errors['photo']}</p>}
        </Panel>
        <p className="flex items-start gap-2 text-xs text-muted-foreground"><CheckCircle2 className="size-4 shrink-0 text-primary" />Produk dan foto tersimpan di perangkat ini, bukan antarperangkat.</p>
      </div>
    </form>
  </div>;
}
