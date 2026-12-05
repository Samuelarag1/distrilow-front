"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { LogOut, User } from "lucide-react"

import { UserAvatar } from "@/components/common/user-avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SidebarMenuButton } from "@/components/ui/sidebar"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { useUser } from "@/components/providers/user-provider"
import { useActiveBranch } from "@/components/common/branch-color"
import { ROLE_LABELS } from "@/lib/users/user-form"
import { cn } from "@/lib/utils"

// The open menu follows the branch selector's style: a small caption, rows
// with their icon in a round disc, and the active branch's color (app/
// globals.css, --branch) instead of the neutral gray. "Cerrar sesión" stays
// red: it's a way out, not part of the branch's identity.
const MENU_ROW = "gap-3 rounded-lg px-2 py-2 font-medium"
const ICON_DISC = "flex h-7 w-7 shrink-0 items-center justify-center rounded-full"

export function UserProfile() {
  const { currentUser, logout } = useUser()
  const hasBranchColor = Boolean(useActiveBranch().color)
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
  const router = useRouter()

  const handleLogout = async () => {
    await logout()
    setShowLogoutConfirm(false)
    router.push("/login")
  }

  if (!currentUser) return null

  const roleLabel = ROLE_LABELS[currentUser.role] ?? currentUser.role
  // The photo, or the initials of the real name (the email while there's none).
  const avatar = {
    name: currentUser.hasName ? currentUser.name : null,
    email: currentUser.email,
    src: currentUser.avatar,
  }

  return (
    <>
      {/* Not modal: "Cerrar sesión" opens a dialog, and two modal layers at
          once can leave the page without pointer events when it closes. */}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <SidebarMenuButton
            className={cn(
              "group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:!p-0",
              hasBranchColor
                ? "hover:bg-branch/10 hover:text-sidebar-foreground active:bg-branch/15 active:text-sidebar-foreground data-[state=open]:bg-branch/10 data-[state=open]:text-sidebar-foreground data-[state=open]:hover:bg-branch/10 data-[state=open]:hover:text-sidebar-foreground"
                : "data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            )}
          >
            <UserAvatar {...avatar} className="h-8 w-8" fallbackClassName="text-xs" />
            <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
              <span className="truncate font-semibold">{currentUser.name}</span>
              <span className="truncate text-xs text-muted-foreground">{roleLabel}</span>
            </div>
          </SidebarMenuButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          className="w-[--radix-dropdown-menu-trigger-width] min-w-60 rounded-xl p-1.5 shadow-lg"
          side="bottom"
          align="end"
          sideOffset={6}
        >
          <DropdownMenuLabel className="px-2 pb-1.5 pt-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Cuenta
          </DropdownMenuLabel>
          <div
            className={cn(
              "mb-1 flex items-center gap-3 rounded-lg px-2 py-2",
              hasBranchColor ? "bg-branch/10" : "bg-muted/60"
            )}
          >
            <UserAvatar {...avatar} className="h-9 w-9" fallbackClassName="text-xs" />
            <div className="grid min-w-0 flex-1 text-left leading-tight">
              <span className="truncate text-sm font-semibold">{currentUser.name}</span>
              <span className="truncate text-xs text-muted-foreground">{roleLabel}</span>
            </div>
          </div>
          <DropdownMenuItem
            asChild
            className={cn(MENU_ROW, hasBranchColor && "focus:bg-branch/10 focus:text-foreground")}
          >
            <Link href="/profile">
              <span
                aria-hidden
                className={cn(
                  ICON_DISC,
                  hasBranchColor ? "bg-branch/15 text-branch" : "bg-muted text-muted-foreground"
                )}
              >
                <User />
              </span>
              Ver perfil
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator className="my-1" />
          <DropdownMenuItem
            onClick={() => setShowLogoutConfirm(true)}
            className={cn(
              MENU_ROW,
              "text-red-600 focus:bg-red-500/10 focus:text-red-700 dark:text-red-400 dark:focus:text-red-300"
            )}
          >
            <span aria-hidden className={cn(ICON_DISC, "bg-red-500/10")}>
              <LogOut />
            </span>
            Cerrar sesión
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={showLogoutConfirm} onOpenChange={setShowLogoutConfirm}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>¿Cerrar sesión?</DialogTitle>
            <DialogDescription>
              Estás a punto de salir del sistema. ¿Deseás continuar?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="ghost" onClick={() => setShowLogoutConfirm(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleLogout}>
              Cerrar sesión
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
