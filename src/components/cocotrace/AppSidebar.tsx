import { Link, useRouterState } from "@tanstack/react-router";
import {
  BrainCircuit,
  Boxes,
  FilePlus2,
  LayoutDashboard,
  Link2,
  Package,
  QrCode,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { validateChain } from "@/lib/blockchain";
import { useCocoStore } from "@/lib/cocotrace-store";

type NavItem = {
  title: string;
  to:
    | "/"
    | "/produk"
    | "/registrasi"
    | "/analisis-ai"
    | "/verifikasi"
    | "/blockchain"
    | "/qr-code"
    | "/pengaturan";
  icon: LucideIcon;
  badge?: "pending";
};

const groups: { label: string; items: NavItem[] }[] = [
  {
    label: "Menu Utama",
    items: [
      { title: "Dashboard", to: "/", icon: LayoutDashboard },
      { title: "Data Produk", to: "/produk", icon: Package },
      { title: "Registrasi Produk", to: "/registrasi", icon: FilePlus2 },
    ],
  },
  {
    label: "Keaslian & Jejak",
    items: [
      { title: "Analisis AI", to: "/analisis-ai", icon: BrainCircuit },
      { title: "Verifikasi Komunitas", to: "/verifikasi", icon: Users, badge: "pending" },
      { title: "Blockchain Records", to: "/blockchain", icon: Link2 },
      { title: "QR Code", to: "/qr-code", icon: QrCode },
    ],
  },
  {
    label: "Sistem",
    items: [{ title: "Pengaturan", to: "/pengaturan", icon: Settings }],
  },
];

export function AppSidebar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { products, blocks } = useCocoStore();
  const pending = products.filter((p) => p.status === "menunggu").length;
  const chain = validateChain(blocks);

  const isActive = (to: string) => (to === "/" ? pathname === "/" : pathname.startsWith(to));

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="px-3 pt-4 pb-2">
        <div className="flex items-center gap-3 rounded-xl bg-sidebar-accent/60 p-2.5 group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:p-0">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <Boxes className="size-4" />
          </span>
          <div className="min-w-0 leading-tight group-data-[collapsible=icon]:hidden">
            <p className="truncate text-sm font-semibold">Koperasi Nira Nusantara</p>
            <p className="truncate text-xs text-sidebar-muted">Banyumas · Jawa Tengah</p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-1">
        {groups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel className="text-[10px] font-semibold uppercase tracking-[0.14em] text-sidebar-muted">
              {group.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const active = isActive(item.to);
                  return (
                    <SidebarMenuItem key={item.to}>
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        tooltip={item.title}
                        className="h-10 rounded-lg font-medium text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground data-[active=true]:font-semibold"
                      >
                        <Link to={item.to}>
                          <item.icon />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                      {item.badge === "pending" && pending > 0 && (
                        <SidebarMenuBadge className="rounded-full bg-caramel px-1.5 text-caramel-foreground peer-data-[active=true]/menu-button:text-caramel-foreground">
                          {pending}
                        </SidebarMenuBadge>
                      )}
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="p-3 group-data-[collapsible=icon]:hidden">
        <Link
          to="/blockchain"
          className="block rounded-xl border border-sidebar-border bg-sidebar-accent/50 p-3 transition-colors hover:bg-sidebar-accent"
        >
          <div className="flex items-center gap-2 text-xs font-semibold">
            {chain.valid ? (
              <ShieldCheck className="size-4 text-sidebar-primary" />
            ) : (
              <ShieldAlert className="size-4 text-destructive" />
            )}
            {chain.valid ? "Rantai blok valid" : `Rantai rusak di blok #${chain.brokenAt}`}
          </div>
          <p className="mt-1 text-xs text-sidebar-muted">{blocks.length} blok tercatat · simulasi</p>
        </Link>
      </SidebarFooter>
    </Sidebar>
  );
}
