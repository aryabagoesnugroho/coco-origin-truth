import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, BrainCircuit, CheckCircle2, Loader2, Save, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { PageHeader, Panel, ScoreBadge, ScoreRing } from "@/components/cocotrace/ui";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import {
  analyzeAuthenticity,
  verdictLabel,
  type AnalysisInput,
  type AnalysisResult,
  type Aroma,
  type Color,
  type Fuel,
  type Laru,
  type Texture,
} from "@/lib/cocotrace-rules";
import { saveAnalysis, useCocoStore } from "@/lib/cocotrace-store";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/analisis-ai")({
  validateSearch: (s: Record<string, unknown>): { id?: string | undefined } => ({
    id: typeof s["id"] === "string" ? s["id"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Analisis AI — CocoTrace" },
      { name: "description", content: "Analisis keaslian gula kelapa berbasis AI dari parameter mutu dan pengetahuan lokal." },
      { property: "og:title", content: "Analisis AI — CocoTrace" },
      { property: "og:description", content: "Skor keaslian gula kelapa dengan AI dan pengetahuan lokal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AnalysisPage,
});

const PRESET_ASLI: AnalysisInput = {
  moisture: 6,
  sucrose: 82,
  color: "coklat-keemasan",
  aroma: "karamel-nira",
  texture: "padat-rapuh",
  laru: "alami",
  fuel: "kayu-bakar",
  addedSugar: false,
};
const PRESET_OPLOSAN: AnalysisInput = {
  moisture: 9,
  sucrose: 92,
  color: "coklat-pucat",
  aroma: "manis-datar",
  texture: "keras-berkristal",
  laru: "kimia",
  fuel: "gas",
  addedSugar: true,
};

const STEPS = [
  "Membaca parameter laboratorium…",
  "Mencocokkan pola pengetahuan lokal…",
  "Membandingkan dengan 1.240 sampel referensi…",
  "Menyusun skor keaslian…",
];

const colorOpts: [Color, string][] = [
  ["coklat-keemasan", "Coklat keemasan"],
  ["coklat-tua", "Coklat tua"],
  ["coklat-pucat", "Coklat pucat"],
  ["kehitaman", "Kehitaman"],
];
const aromaOpts: [Aroma, string][] = [
  ["karamel-nira", "Karamel khas nira"],
  ["manis-datar", "Manis datar"],
  ["asam", "Asam"],
  ["gosong", "Gosong"],
];
const textureOpts: [Texture, string][] = [
  ["padat-rapuh", "Padat & mudah patah"],
  ["lengket", "Lengket / lembek"],
  ["keras-berkristal", "Keras berkristal"],
];
const laruOpts: [Laru, string][] = [
  ["alami", "Alami (kulit manggis / kapur)"],
  ["kimia", "Kimia (metabisulfit)"],
  ["tidak-diketahui", "Tidak diketahui"],
];
const fuelOpts: [Fuel, string][] = [
  ["kayu-bakar", "Kayu bakar"],
  ["gas", "Kompor gas"],
  ["tidak-diketahui", "Tidak diketahui"],
];

function AnalysisPage() {
  const search = Route.useSearch();
  const { products, blocks } = useCocoStore();
  const defaultId = search.id ?? products.find((p) => p.aiScore === null)?.id ?? products[0]?.id ?? "";
  const [productId, setProductId] = useState(defaultId);
  const [input, setInput] = useState<AnalysisInput>(PRESET_ASLI);
  const [phase, setPhase] = useState<"idle" | "running" | "done">("idle");
  const [step, setStep] = useState(0);
  const [result, setResult] = useState<AnalysisResult | null>(null);

  useEffect(() => {
    if (search.id) setProductId(search.id);
  }, [search.id]);

  useEffect(() => {
    if (phase !== "running") return;
    const t = setTimeout(() => {
      if (step < STEPS.length - 1) setStep(step + 1);
      else {
        setResult(analyzeAuthenticity(input));
        setPhase("done");
      }
    }, 550);
    return () => clearTimeout(t);
  }, [phase, step, input]);

  const product = products.find((p) => p.id === productId);
  const set = <K extends keyof AnalysisInput>(k: K, v: AnalysisInput[K]) => {
    setInput((i) => ({ ...i, [k]: v }));
    if (phase === "done") setPhase("idle");
  };

  const history = useMemo(
    () =>
      [...blocks]
        .filter((b) => b.type === "ANALISIS_AI")
        .reverse()
        .slice(0, 6)
        .map((b) => ({ ...b, skor: (JSON.parse(b.data) as { skor: number }).skor })),
    [blocks],
  );

  const run = () => {
    setResult(null);
    setStep(0);
    setPhase("running");
  };

  const save = () => {
    if (!result || !product) return;
    saveAnalysis(product.id, result.score, result.verdict);
    toast.success("Hasil analisis disimpan", { description: `Skor ${result.score} untuk ${product.id} dicatat di blockchain.` });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={BrainCircuit}
        title="Analisis AI"
        description="Model AI menilai keaslian gula kelapa dari parameter mutu laboratorium dan indikator pengetahuan lokal."
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <Panel title="Pilih Produk">
            <Select value={productId} onValueChange={(v) => { setProductId(v); setPhase("idle"); }}>
              <SelectTrigger className="h-11">
                <SelectValue placeholder="Pilih produk" />
              </SelectTrigger>
              <SelectContent>
                {products.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.id} — {p.name} {p.aiScore === null ? "· belum dianalisis" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {product && (
              <p className="mt-2 text-xs text-muted-foreground">
                {product.producer} · {product.region} · {product.localKnowledge.length} praktik lokal dilaporkan
              </p>
            )}
          </Panel>

          <Panel
            title="Parameter Uji"
            action={
              <div className="flex gap-1.5">
                <Button size="sm" variant="outline" onClick={() => { setInput(PRESET_ASLI); setPhase("idle"); }}>
                  Contoh asli
                </Button>
                <Button size="sm" variant="outline" onClick={() => { setInput(PRESET_OPLOSAN); setPhase("idle"); }}>
                  Contoh oplosan
                </Button>
              </div>
            }
          >
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <div className="mb-2 flex justify-between text-sm">
                  <Label>Kadar air</Label>
                  <span className="font-mono font-semibold tabular-nums">{input.moisture}%</span>
                </div>
                <Slider value={[input.moisture]} min={1} max={20} step={0.5} onValueChange={([v]) => set("moisture", v ?? input.moisture)} />
              </div>
              <div className="sm:col-span-2">
                <div className="mb-2 flex justify-between text-sm">
                  <Label>Kadar sukrosa</Label>
                  <span className="font-mono font-semibold tabular-nums">{input.sucrose}%</span>
                </div>
                <Slider value={[input.sucrose]} min={50} max={99} step={1} onValueChange={([v]) => set("sucrose", v ?? input.sucrose)} />
              </div>
              <OptionSelect label="Warna" value={input.color} options={colorOpts} onChange={(v) => set("color", v)} />
              <OptionSelect label="Aroma" value={input.aroma} options={aromaOpts} onChange={(v) => set("aroma", v)} />
              <OptionSelect label="Tekstur" value={input.texture} options={textureOpts} onChange={(v) => set("texture", v)} />
              <OptionSelect label="Laru / pengawet nira" value={input.laru} options={laruOpts} onChange={(v) => set("laru", v)} />
              <OptionSelect label="Bahan bakar pemasakan" value={input.fuel} options={fuelOpts} onChange={(v) => set("fuel", v)} />
              <label className="flex items-center justify-between gap-3 rounded-xl border p-3">
                <span className="text-sm">
                  <span className="block font-medium">Indikasi gula pasir</span>
                  <span className="text-xs text-muted-foreground">Hasil uji lapangan</span>
                </span>
                <Switch checked={input.addedSugar} onCheckedChange={(c) => set("addedSugar", c)} />
              </label>
            </div>
            <Button className="mt-6 w-full" size="lg" onClick={run} disabled={phase === "running" || !product}>
              {phase === "running" ? <Loader2 className="animate-spin" /> : <Sparkles />}
              {phase === "running" ? "Menganalisis…" : "Jalankan Analisis AI"}
            </Button>
          </Panel>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <Panel title="Hasil Analisis">
            {phase === "idle" && !result && (
              <div className="py-10 text-center text-sm text-muted-foreground">
                <BrainCircuit className="mx-auto mb-3 size-10 text-primary/40" />
                Atur parameter lalu jalankan analisis.
              </div>
            )}
            {phase === "running" && (
              <div className="space-y-4 py-6">
                <Progress value={((step + 1) / STEPS.length) * 100} />
                <ul className="space-y-2 text-sm">
                  {STEPS.map((s, i) => (
                    <li key={s} className={cn("flex items-center gap-2", i > step && "text-muted-foreground/50")}>
                      {i < step ? (
                        <CheckCircle2 className="size-4 text-success" />
                      ) : i === step ? (
                        <Loader2 className="size-4 animate-spin text-primary" />
                      ) : (
                        <span className="size-4 rounded-full border" />
                      )}
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {result && phase !== "running" && (
              <div className="animate-fade-up space-y-5">
                <div className="flex flex-col items-center text-center">
                  <ScoreRing score={result.score} />
                  <p
                    className={cn(
                      "mt-3 font-semibold",
                      result.verdict === "asli" ? "text-success" : result.verdict === "perlu-pemeriksaan" ? "text-warning-foreground" : "text-destructive",
                    )}
                  >
                    {verdictLabel[result.verdict]}
                  </p>
                </div>
                <ul className="space-y-2.5">
                  {result.factors.map((f) => (
                    <li key={f.key}>
                      <div className="flex justify-between text-xs">
                        <span className="font-medium">{f.label}</span>
                        <span className="text-muted-foreground">
                          {f.note} · <span className="font-mono">{f.score}/{f.max}</span>
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${(f.score / f.max) * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
                {result.flags.length > 0 && (
                  <div className="rounded-xl bg-warning/12 p-3">
                    {result.flags.map((fl) => (
                      <p key={fl} className="flex gap-2 text-xs text-warning-foreground">
                        <AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> {fl}
                      </p>
                    ))}
                  </div>
                )}
                <Button className="w-full" onClick={save}>
                  <Save /> Simpan ke {product?.id} & Blockchain
                </Button>
              </div>
            )}
          </Panel>

          <Panel title="Riwayat Analisis" description="Dari catatan blockchain">
            <ul className="divide-y">
              {history.map((h) => (
                <li key={h.index} className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0">
                  <div>
                    {h.productId && (
                      <Link to="/produk/$id" params={{ id: h.productId }} className="text-sm font-medium hover:underline">
                        {h.productId}
                      </Link>
                    )}
                    <p className="text-xs text-muted-foreground">{formatDateTime(h.timestamp)}</p>
                  </div>
                  <ScoreBadge score={h.skor} />
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}

function OptionSelect<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (v: T) => void;
}) {
  return (
    <div>
      <Label className="mb-1.5 block">{label}</Label>
      <Select value={value} onValueChange={(v) => onChange(v as T)}>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map(([v, l]) => (
            <SelectItem key={v} value={v}>
              {l}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
