import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, MapPin, ThumbsDown, ThumbsUp, Users, XCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { PageHeader, Panel, ScoreBadge, StatusBadge } from "@/components/cocotrace/ui";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { MEMBERS, type Product } from "@/lib/cocotrace-data";
import { APPROVALS_REQUIRED, REJECTIONS_TO_REJECT, type VoteDecision } from "@/lib/cocotrace-rules";
import { castVote, useCocoStore } from "@/lib/cocotrace-store";
import { formatDate } from "@/lib/format";

export const Route = createFileRoute("/verifikasi")({
  head: () => ({
    meta: [
      { title: "Verifikasi Komunitas — CocoTrace" },
      { name: "description", content: "Penderes senior, kelompok tani, dan tokoh desa memverifikasi keaslian gula kelapa berdasarkan pengetahuan lokal." },
      { property: "og:title", content: "Verifikasi Komunitas — CocoTrace" },
      { property: "og:description", content: "Verifikasi keaslian gula kelapa oleh komunitas lokal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: VerificationPage,
});

const initials = (name: string) =>
  name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

function VerificationPage() {
  const { products } = useCocoStore();
  const by = (s: Product["status"]) => products.filter((p) => p.status === s);
  const pending = by("menunggu");
  const verified = by("terverifikasi");
  const rejected = by("ditolak");

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Users}
        title="Verifikasi Komunitas"
        description={`Produk dinyatakan terverifikasi setelah ${APPROVALS_REQUIRED} anggota komunitas menyetujui, dan ditolak bila ${REJECTIONS_TO_REJECT} anggota menolak.`}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Tabs defaultValue="menunggu">
            <TabsList className="mb-4">
              <TabsTrigger value="menunggu">Menunggu ({pending.length})</TabsTrigger>
              <TabsTrigger value="terverifikasi">Terverifikasi ({verified.length})</TabsTrigger>
              <TabsTrigger value="ditolak">Ditolak ({rejected.length})</TabsTrigger>
            </TabsList>
            <TabsContent value="menunggu" className="space-y-4">
              {pending.map((p) => (
                <VerificationCard key={p.id} product={p} canVote />
              ))}
              {pending.length === 0 && <Empty text="Tidak ada produk yang menunggu verifikasi." />}
            </TabsContent>
            <TabsContent value="terverifikasi" className="space-y-4">
              {verified.map((p) => (
                <VerificationCard key={p.id} product={p} />
              ))}
            </TabsContent>
            <TabsContent value="ditolak" className="space-y-4">
              {rejected.map((p) => (
                <VerificationCard key={p.id} product={p} />
              ))}
              {rejected.length === 0 && <Empty text="Belum ada produk yang ditolak." />}
            </TabsContent>
          </Tabs>
        </div>

        <aside className="space-y-6">
          <Panel title="Anggota Verifikator" description="Pemegang pengetahuan lokal gula kelapa">
            <ul className="space-y-4">
              {MEMBERS.map((m) => (
                <li key={m.id} className="flex items-center gap-3">
                  <Avatar className="size-10">
                    <AvatarFallback className="bg-secondary text-sm font-semibold text-secondary-foreground">
                      {initials(m.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{m.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {m.role} · {m.experience}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-primary">{m.reputation}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-muted-foreground">Angka di kanan adalah skor reputasi verifikator.</p>
          </Panel>
        </aside>
      </div>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="rounded-2xl border border-dashed p-10 text-center text-sm text-muted-foreground">{text}</div>;
}

function VerificationCard({ product: p, canVote = false }: { product: Product; canVote?: boolean }) {
  const approvals = p.votes.filter((v) => v.decision === "setuju").length;
  const rejections = p.votes.filter((v) => v.decision === "tolak").length;
  const remaining = MEMBERS.filter((m) => !p.votes.some((v) => v.memberId === m.id));
  const [memberId, setMemberId] = useState("");
  const [note, setNote] = useState("");

  const vote = (decision: VoteDecision) => {
    if (!memberId) {
      toast.error("Pilih anggota verifikator terlebih dahulu");
      return;
    }
    const member = MEMBERS.find((m) => m.id === memberId);
    const status = castVote(p.id, {
      memberId,
      decision,
      note: note.trim() || (decision === "setuju" ? "Sesuai ciri gula kelapa asli." : "Tidak sesuai ciri gula kelapa asli."),
      date: new Date().toISOString().slice(0, 10),
    });
    setMemberId("");
    setNote("");
    if (status === "terverifikasi") toast.success(`${p.id} terverifikasi!`, { description: "Status dikunci di blockchain." });
    else if (status === "ditolak") toast.error(`${p.id} ditolak komunitas`, { description: "Status dikunci di blockchain." });
    else toast(`Penilaian ${member?.name} tersimpan`);
  };

  return (
    <article className="animate-fade-up rounded-2xl border bg-card p-5 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link to="/produk/$id" params={{ id: p.id }} className="font-semibold hover:text-primary hover:underline">
            {p.name}
          </Link>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
            <span className="font-mono">{p.id}</span> · {p.producer} · <MapPin className="size-3" /> {p.village}, {p.region.split(",")[0]}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ScoreBadge score={p.aiScore} />
          <StatusBadge status={p.status} />
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex justify-between text-xs">
          <span className="font-medium">
            Persetujuan {approvals}/{APPROVALS_REQUIRED}
          </span>
          <span className="text-muted-foreground">
            Penolakan {rejections}/{REJECTIONS_TO_REJECT}
          </span>
        </div>
        <Progress value={Math.min(100, (approvals / APPROVALS_REQUIRED) * 100)} />
      </div>

      {p.votes.length > 0 && (
        <ul className="mt-4 space-y-2">
          {p.votes.map((v) => {
            const m = MEMBERS.find((x) => x.id === v.memberId);
            return (
              <li key={v.memberId} className="flex gap-2 text-sm">
                {v.decision === "setuju" ? (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
                ) : (
                  <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
                )}
                <span>
                  <span className="font-medium">{m?.name}</span>{" "}
                  <span className="text-muted-foreground">
                    — “{v.note}” · {formatDate(v.date)}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {canVote && remaining.length > 0 && (
        <div className="mt-5 grid gap-3 rounded-xl bg-secondary/50 p-4 sm:grid-cols-[1fr_1.4fr]">
          <div>
            <Label className="mb-1.5 block text-xs">Menilai sebagai</Label>
            <Select value={memberId} onValueChange={setMemberId}>
              <SelectTrigger className="bg-card">
                <SelectValue placeholder="Pilih anggota" />
              </SelectTrigger>
              <SelectContent>
                {remaining.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.name} — {m.role}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="mb-1.5 block text-xs">Catatan (opsional)</Label>
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={1}
              placeholder="cth. Aroma nira khas, warna keemasan"
              className="min-h-9 resize-none bg-card"
            />
          </div>
          <div className="flex gap-2 sm:col-span-2 sm:justify-end">
            <Button variant="outline" onClick={() => vote("tolak")} className="flex-1 sm:flex-none">
              <ThumbsDown /> Tolak
            </Button>
            <Button onClick={() => vote("setuju")} className="flex-1 sm:flex-none">
              <ThumbsUp /> Setujui
            </Button>
          </div>
        </div>
      )}
    </article>
  );
}
