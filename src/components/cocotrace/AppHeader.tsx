import { Link, useNavigate } from "@tanstack/react-router";
import { Bell, ChevronDown, LogOut, Search, Settings, UserRound } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useCocoStore } from "@/lib/cocotrace-store";
import { formatDate } from "@/lib/format";
import { Logo } from "./Logo";

export const CURRENT_USER = {
  name: "Arya Bagoes",
  initials: "AB",
  role: "Admin Koperasi",
  email: "arya.bagoes@cocotrace.id",
};

export function AppHeader() {
  const { products } = useCocoStore();
  const pending = products.filter((p) => p.status === "menunggu");
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim().toLowerCase();
    if (!q) return;
    const hit = products.find(
      (p) => p.id.toLowerCase() === q || p.batchCode.toLowerCase() === q || p.name.toLowerCase().includes(q),
    );
    if (hit) {
      navigate({ to: "/produk/$id", params: { id: hit.id } });
      setQuery("");
    } else {
      toast.error("Produk tidak ditemukan", { description: `Tidak ada produk dengan kata kunci "${query}".` });
    }
  };

  return (
    <header className="no-print sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-card/90 px-4 backdrop-blur md:px-6">
      <SidebarTrigger className="-ml-1 text-muted-foreground" />
      <Link to="/" className="mr-2">
        <Logo />
      </Link>

      <form onSubmit={onSearch} className="relative ml-auto hidden max-w-sm flex-1 md:block">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari ID produk, batch, atau nama…"
          className="h-10 rounded-full border-transparent bg-muted pl-9 focus-visible:border-input"
        />
      </form>

      <div className="ml-auto flex items-center gap-1 md:ml-2">
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="relative rounded-full" aria-label="Notifikasi">
              <Bell className="size-5" />
              {pending.length > 0 && (
                <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-caramel ring-2 ring-card" />
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 p-0">
            <div className="border-b px-4 py-3">
              <p className="text-sm font-semibold">Menunggu verifikasi</p>
              <p className="text-xs text-muted-foreground">{pending.length} produk perlu ditinjau komunitas</p>
            </div>
            <ul className="max-h-72 overflow-y-auto py-1">
              {pending.map((p) => (
                <li key={p.id}>
                  <Link
                    to="/verifikasi"
                    className="flex flex-col px-4 py-2.5 text-sm transition-colors hover:bg-muted"
                  >
                    <span className="font-medium">{p.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {p.id} · {p.producer} · {formatDate(p.registeredAt)}
                    </span>
                  </Link>
                </li>
              ))}
              {pending.length === 0 && (
                <li className="px-4 py-6 text-center text-sm text-muted-foreground">Semua produk sudah diverifikasi.</li>
              )}
            </ul>
          </PopoverContent>
        </Popover>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2.5 rounded-full py-1 pr-2 pl-1 transition-colors hover:bg-muted">
              <Avatar className="size-9">
                <AvatarFallback className="bg-secondary font-semibold text-secondary-foreground">
                  {CURRENT_USER.initials}
                </AvatarFallback>
              </Avatar>
              <span className="hidden text-left leading-tight sm:block">
                <span className="block text-sm font-semibold">{CURRENT_USER.name}</span>
                <span className="block text-xs text-muted-foreground">{CURRENT_USER.role}</span>
              </span>
              <ChevronDown className="hidden size-4 text-muted-foreground sm:block" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="font-normal">
              <p className="text-sm font-semibold">{CURRENT_USER.name}</p>
              <p className="text-xs text-muted-foreground">{CURRENT_USER.email}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/pengaturan">
                <UserRound /> Profil saya
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to="/pengaturan">
                <Settings /> Pengaturan
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => toast("Mode demo", { description: "Fitur keluar akan aktif setelah login diaktifkan." })}>
              <LogOut /> Keluar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
