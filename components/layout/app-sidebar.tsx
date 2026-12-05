"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  BarChart3,
  Package,
  FileText,
  TrendingUp,
  UserCheck,
  CreditCard,
  Wallet,
  Package2,
  Receipt,
  MapPin,
  BrainCircuit,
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
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { UserProfile } from "@/components/layout/user-profile";
import { NavPendingScreen } from "@/components/layout/nav-pending-screen";
import { useUser } from "@/components/providers/user-provider";
import { useActiveBranch } from "@/components/common/branch-color";
import {
  canAccessExpenses,
  isManagementRole,
  isPosCashOnlyUser,
} from "@/lib/permissions";
import { cn } from "@/lib/utils";

import type { ISidebarMenu } from "@/types/Sidebar";
import { BranchSelector } from "../branchSelector/branchSelector";

const businessMenus: { [key: string]: ISidebarMenu[] } = {
  retail: [
    { title: "Dashboard", url: "/", icon: BarChart3 },
    { title: "Punto de Venta", url: "/pos", icon: CreditCard },
    { title: "Caja", url: "/cash", icon: Wallet },
    { title: "Productos", url: "/products", icon: Package },
    { title: "Inventario", url: "/inventory", icon: Package2 },
    { title: "Ventas", url: "/sales", icon: TrendingUp },
    { title: "Gastos", url: "/expenses", icon: Receipt },
    { title: "Reportes", url: "/reports", icon: FileText },
    { title: "Análisis", url: "/intelligence", icon: BrainCircuit },
  ],
};

const USERS_ITEM: ISidebarMenu = { title: "Usuarios", url: "/users", icon: UserCheck };
const BRANCHES_ITEM: ISidebarMenu = { title: "Sucursales", url: "/branches", icon: MapPin };

export function AppSidebar() {
  const { currentUser, branches } = useUser();
  const pathname = usePathname();
  const branchesCount = branches.length;
  const role = currentUser?.role;
  const posCashOnly = isPosCashOnlyUser(role, branchesCount);
  const canSeeExpenses = canAccessExpenses(role, branchesCount);

  const menuItems = businessMenus.retail.filter((item) => {
    if (posCashOnly) {
      return item.url === "/pos" || item.url === "/cash";
    }

    if (!canSeeExpenses && item.url === "/expenses") {
      return false;
    }

    if (!isManagementRole(role) && item.url === "/intelligence") {
      return false;
    }

    return true;
  });

  const canManageUsers = isManagementRole(role);
  // "Sistema": Usuarios for whoever manages users, then Sucursales for
  // whoever saw it before it moved here (everyone but POS-only users).
  const systemItems = [
    ...(canManageUsers ? [USERS_ITEM] : []),
    ...(posCashOnly ? [] : [BRANCHES_ITEM]),
  ];

  // The branch's color (app/globals.css, --branch): a light tint over the
  // sidebar, a stronger one behind the branch selector, and the active and
  // hovered sections in a soft shade of it, with a rounded bar on the left,
  // instead of the neutral gray. None of it when the branch has no color.
  const hasBranchColor = Boolean(useActiveBranch().color);
  const navItem =
    "group w-full justify-start rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 data-[active=true]:font-semibold";
  const branchItemColors =
    "relative hover:bg-branch/10 hover:text-sidebar-foreground focus-visible:bg-branch/10 active:bg-branch/15 active:text-sidebar-foreground data-[active=true]:bg-branch/[0.16] data-[active=true]:text-sidebar-foreground before:absolute before:left-0 before:top-1/2 before:h-5 before:w-1 before:-translate-y-1/2 before:rounded-full before:bg-branch before:opacity-0 before:transition-opacity data-[active=true]:before:opacity-100";
  const navItemColors = hasBranchColor
    ? branchItemColors
    : "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus:bg-sidebar-accent focus:text-sidebar-accent-foreground data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-accent-foreground";
  const activeItemIcon = hasBranchColor && "group-data-[active=true]:text-branch";

  return (
    <Sidebar
      collapsible="icon"
      className="border-r border-sidebar-border/70 bg-sidebar/95 backdrop-blur-sm"
    >
      <SidebarHeader
        className={cn(
          "border-b border-sidebar-border px-4 py-4 group-data-[collapsible=icon]:px-2",
          hasBranchColor && "bg-branch/[0.14]"
        )}
      >
        <BranchSelector />
      </SidebarHeader>

      <SidebarContent className={cn("px-2 py-4", hasBranchColor && "bg-branch/[0.07]")}>
        <SidebarGroup>
          <SidebarGroupLabel className="mb-2 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/70">
            Navegación Principal
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === item.url}
                    tooltip={item.title}
                    className={cn(navItem, navItemColors)}
                  >
                    <Link
                      href={item.url}
                      className="flex w-full items-center gap-3 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:gap-0"
                    >
                      <div className="flex h-5 w-5 items-center justify-center">
                        <item.icon
                          className={cn(
                            "h-4 w-4 shrink-0 transition-transform group-hover:scale-110",
                            activeItemIcon
                          )}
                        />
                      </div>
                      <span className="truncate group-data-[collapsible=icon]:hidden">
                        {item.title}
                      </span>
                      <NavPendingScreen />
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {systemItems.length > 0 && (
          <SidebarGroup className="mt-8">
            <SidebarGroupLabel className="mb-2 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/70">
              Sistema
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="space-y-1">
                {systemItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      isActive={pathname === item.url}
                      tooltip={item.title}
                      className={cn(navItem, navItemColors)}
                    >
                      <Link
                        href={item.url}
                        className="flex w-full items-center gap-3 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:gap-0"
                      >
                        <div className="flex h-5 w-5 items-center justify-center">
                          <item.icon
                            className={cn(
                              "h-4 w-4 shrink-0 transition-transform group-hover:scale-110",
                              activeItemIcon
                            )}
                          />
                        </div>
                        <span className="truncate group-data-[collapsible=icon]:hidden">
                          {item.title}
                        </span>
                        <NavPendingScreen />
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter
        className={cn(
          "border-t border-sidebar-border p-3",
          hasBranchColor && "bg-branch/[0.07]"
        )}
      >
        <UserProfile />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
