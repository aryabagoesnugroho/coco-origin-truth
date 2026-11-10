import { createFileRoute } from "@tanstack/react-router";
import { Bell, BrainCircuit, Save, Settings, UserRound } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { CURRENT_USER } from "@/components/cocotrace/AppHeader";
import { PageHeader, Panel } from "@/components/cocotrace/ui";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DIFFICULTY } from "@/lib/blockchain";
import { APPROVALS_REQUIRED, AUTHENTIC_MIN_SCORE, REJECTIONS_TO_REJECT } from "@/lib/cocotrace-rules";

export const Route = createFileRoute("/pengaturan")({
  head: () => ({
    meta: [
      { title: "Pengaturan — CocoTrace" },
      { name: "description", content: "Atur profil, notifikasi, serta parameter AI dan blockchain CocoTrace." },
      { property: "og:title", content: "Pengaturan — CocoTrace" },
      { property: "og:description", content: "Pengaturan akun dan sistem CocoTrace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const [profile, setProfile] = useState({
    name: CURRENT_USER.name,
    email: CURRENT_USER.email,
    phone: "0812-2700-1945",
    org: "Koperasi Nira Nusantara",
  });
  const [notif, setNotif] = useState({ newProduct: true, verification: true, chainAlert: true, weekly: false });
  const [threshold, setThreshold] = useState(AUTHENTIC_MIN_SCORE);
  const [network, setNetwork] = useState("simulasi");
  const [language, setLanguage] = useState("id");

  const save = () => toast.success("Pengaturan disimpan", { description: "Perubahan berlaku untuk sesi ini (mode demo)." });

  return (
    <div className="space-y-6">
      <PageHeader icon={Settings} title="Pengaturan" description="Kelola profil, notifikasi, dan parameter sistem verifikasi." />

      <Tabs defaultValue="profil">
        <TabsList className="mb-4">
          <TabsTrigger value="profil">
            <UserRound className="mr-1.5 size-4" /> Profil
          </TabsTrigger>
          <TabsTrigger value="notifikasi">
            <Bell className="mr-1.5 size-4" /> Notifikasi
          </TabsTrigger>
          <TabsTrigger value="sistem">
            <BrainCircuit className="mr-1.5 size-4" /> AI & Blockchain
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profil">
          <Panel title="Profil Pengguna">
            <div className="flex items-center gap-4">
              <Avatar className="size-16">
                <AvatarFallback className="bg-secondary text-xl font-semibold text-secondary-foreground">
                  {CURRENT_USER.initials}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-semibold">{profile.name}</p>
                <p className="text-sm text-muted-foreground">{CURRENT_USER.role}</p>
              </div>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {(
                [
                  ["name", "Nama lengkap"],
                  ["email", "Email"],
                  ["phone", "Nomor HP"],
                  ["org", "Organisasi"],
                ] as const
              ).map(([k, label]) => (
                <div key={k}>
                  <Label className="mb-1.5 block">{label}</Label>
                  <Input value={profile[k]} onChange={(e) => setProfile((p) => ({ ...p, [k]: e.target.value }))} />
                </div>
              ))}
            </div>
            <div className="mt-6 flex justify-end">
              <Button onClick={save}>
                <Save /> Simpan profil
              </Button>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="notifikasi">
          <Panel title="Preferensi Notifikasi">
            <ul className="divide-y">
              {(
                [
                  ["newProduct", "Produk baru didaftarkan", "Kabari saat produsen mendaftarkan batch baru."],
                  ["verification", "Keputusan verifikasi", "Kabari saat komunitas menyetujui atau menolak produk."],
                  ["chainAlert", "Peringatan blockchain", "Kabari bila validasi rantai menemukan blok yang rusak."],
                  ["weekly", "Ringkasan mingguan", "Laporan produk dan verifikasi setiap Senin pagi."],
                ] as const
              ).map(([k, title, desc]) => (
                <li key={k} className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
                  <div>
                    <p className="text-sm font-medium">{title}</p>
                    <p className="text-xs text-muted-foreground">{desc}</p>
                  </div>
                  <Switch checked={notif[k]} onCheckedChange={(c) => setNotif((n) => ({ ...n, [k]: c }))} />
                </li>
              ))}
            </ul>
            <div className="mt-6 flex justify-end">
              <Button onClick={save}>
                <Save /> Simpan
              </Button>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="sistem">
          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Analisis AI">
              <div className="mb-2 flex justify-between text-sm">
                <Label>Skor minimum dinyatakan asli</Label>
                <span className="font-mono font-semibold">{threshold}</span>
              </div>
              <Slider value={[threshold]} min={50} max={95} step={1} onValueChange={([v]) => setThreshold(v ?? threshold)} />
              <p className="mt-2 text-xs text-muted-foreground">Bawaan sistem: {AUTHENTIC_MIN_SCORE}. Skor 60 ke bawah ditandai terindikasi campuran.</p>
              <div className="mt-6">
                <Label className="mb-1.5 block">Bahasa laporan</Label>
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="id">Bahasa Indonesia</SelectItem>
                    <SelectItem value="jv">Bahasa Jawa</SelectItem>
                    <SelectItem value="en">English</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </Panel>
            <Panel title="Blockchain & Verifikasi">
              <Label className="mb-1.5 block">Jaringan</Label>
              <Select value={network} onValueChange={setNetwork}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="simulasi">Simulasi lokal (aktif)</SelectItem>
                  <SelectItem value="testnet" disabled>
                    Testnet publik (segera)
                  </SelectItem>
                </SelectContent>
              </Select>
              <dl className="mt-6 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-secondary/60 p-3">
                  <dt className="text-xs text-muted-foreground">Kesulitan</dt>
                  <dd className="font-display text-xl font-semibold">{DIFFICULTY}</dd>
                </div>
                <div className="rounded-xl bg-secondary/60 p-3">
                  <dt className="text-xs text-muted-foreground">Setuju min.</dt>
                  <dd className="font-display text-xl font-semibold">{APPROVALS_REQUIRED}</dd>
                </div>
                <div className="rounded-xl bg-secondary/60 p-3">
                  <dt className="text-xs text-muted-foreground">Tolak min.</dt>
                  <dd className="font-display text-xl font-semibold">{REJECTIONS_TO_REJECT}</dd>
                </div>
              </dl>
            </Panel>
          </div>
          <div className="mt-6 flex justify-end">
            <Button onClick={save}>
              <Save /> Simpan pengaturan sistem
            </Button>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
