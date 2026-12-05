"use client";

import { useState } from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useSidebar } from "@/components/ui/sidebar";
import { useUser } from "@/components/providers/user-provider";
import { useToast } from "@/hooks/use-toast";
import { BrandMark } from "@/components/common/brand-mark";
import {
  BRANCH_OPTION_CLASS,
  BRANCH_SOFT_BG_CLASS,
  BRANCH_TEXT_CLASS,
  BranchColorDot,
} from "@/components/common/branch-color";
import type { SessionBranch } from "@/lib/api-types";
import { countPendingPosCartItems } from "@/lib/pos-cart-storage";
import { getUserFacingErrorMessage } from "@/lib/user-feedback";
import { cn } from "@/lib/utils";

// A ring of the active branch's color around the logo (app/globals.css).
const BRANCH_RING = "ring-2 ring-branch ring-offset-2 ring-offset-sidebar";

/**
 * One branch in the open selector: a disc of its color, its name, and a check
 * on the right when it's the current one. Highlighted and chosen in its own
 * color, so hovering a branch previews it. Built on the Radix item directly
 * because the shared SelectItem puts its check on the left, next to the dot.
 */
function BranchOption({ branch }: { branch: SessionBranch }) {
  const color = branch.color ?? null;

  return (
    <SelectPrimitive.Item
      value={branch.id}
      className={cn(
        "relative flex w-full cursor-default select-none items-center gap-3 rounded-lg px-2 py-2 text-sm outline-none transition-colors data-[state=checked]:font-semibold data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
        color
          ? BRANCH_OPTION_CLASS[color]
          : "data-[highlighted]:bg-accent data-[state=checked]:bg-accent/60"
      )}
    >
      <span
        aria-hidden
        className={cn(
          "flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
          color ? BRANCH_SOFT_BG_CLASS[color] : "bg-muted"
        )}
      >
        {color ? (
          <BranchColorDot color={color} className="h-2.5 w-2.5" />
        ) : (
          <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
        )}
      </span>
      <SelectPrimitive.ItemText>{branch.name || branch.id}</SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator className="ml-auto pl-2">
        <Check
          className={cn(
            "h-4 w-4",
            color ? BRANCH_TEXT_CLASS[color] : "text-muted-foreground"
          )}
        />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  );
}

export function BranchSelector() {
  const { branchId, branches, currentUser, switchBranch } = useUser();
  const { state, isMobile, toggleSidebar } = useSidebar();
  const { toast } = useToast();
  // A switch asked for while this branch has a sale in progress, waiting for
  // the user to confirm it.
  const [pendingSwitch, setPendingSwitch] = useState<{
    branchId: string;
    items: number;
  } | null>(null);

  if (!branches?.length) return null;

  const branchName = (id: string | null) =>
    branches.find((branch) => branch.id === id)?.name || "otra sucursal";
  const branchColor = (id: string | null) =>
    branches.find((branch) => branch.id === id)?.color ?? null;

  const doSwitch = async (id: string) => {
    try {
      await switchBranch(id);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "No se pudo cambiar sucursal",
        description: getUserFacingErrorMessage(
          error,
          "Intenta nuevamente en unos segundos."
        ),
      });
    }
  };

  const onChange = (id: string) => {
    if (id === branchId) return;

    // The unfinished sale stays saved in this branch (lib/pos-cart-storage.ts)
    // and comes back on return; the warning only makes leaving it deliberate.
    const items = countPendingPosCartItems(currentUser?.id, branchId);
    if (items > 0) {
      setPendingSwitch({ branchId: id, items });
      return;
    }

    void doSwitch(id);
  };

  const confirmSwitch = () => {
    if (!pendingSwitch) return;
    const target = pendingSwitch.branchId;
    setPendingSwitch(null);
    void doSwitch(target);
  };

  const selectedBranchName =
    branches.find((branch) => branch.id === branchId)?.name ?? "Sucursal";
  const pendingItemsLabel =
    pendingSwitch?.items === 1 ? "1 producto" : `${pendingSwitch?.items ?? 0} productos`;
  const isCollapsedDesktop = !isMobile && state === "collapsed";
  const selectedColor = branchColor(branchId);
  const pendingColor = branchColor(pendingSwitch?.branchId ?? null);

  if (isCollapsedDesktop) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={cn(
              "mx-auto h-9 w-9 rounded-full",
              selectedColor
                ? "bg-branch/15 hover:bg-branch/25"
                : "bg-primary/10 text-primary hover:bg-primary/20"
            )}
            onClick={toggleSidebar}
          >
            <BrandMark
              className={cn(
                "h-5 w-5 rounded-full border-0 shadow-none",
                selectedColor && BRANCH_RING
              )}
            />
            <span className="sr-only">Expandir sidebar</span>
          </Button>
        </TooltipTrigger>
        <TooltipContent side="right" align="center">
          {selectedBranchName}
        </TooltipContent>
      </Tooltip>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <div className="flex shrink-0 items-center justify-center">
        <BrandMark className={cn("h-9 w-9 rounded-full", selectedColor && BRANCH_RING)} />
      </div>

      <div className="min-w-0 flex-1">
        <Select value={branchId ?? ""} onValueChange={onChange}>
          <SelectTrigger
            className={cn(
              "h-auto min-h-11 rounded-xl bg-background/60 px-3 py-1.5 text-left shadow-none focus:ring-offset-0",
              selectedColor
                ? "border-branch/30 hover:bg-branch/10 focus:ring-branch/40"
                : "border-sidebar-border hover:bg-sidebar-accent"
            )}
          >
            {/* A div, not a span: the trigger clamps its direct spans to one line. */}
            <div className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
              <span className="text-[10px] font-medium uppercase leading-none tracking-wider text-muted-foreground">
                Sucursal
              </span>
              <div className="flex w-full min-w-0 items-center gap-2 text-sm font-semibold leading-tight">
                <BranchColorDot color={selectedColor} />
                <span className="min-w-0 truncate">
                  <SelectValue placeholder="Seleccionar sucursal" />
                </span>
              </div>
            </div>
          </SelectTrigger>
          <SelectContent sideOffset={6} className="max-w-[18rem] rounded-xl shadow-lg">
            <SelectPrimitive.Group>
              <SelectPrimitive.Label className="px-2 pb-1.5 pt-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Sucursales
              </SelectPrimitive.Label>
              <div className="flex flex-col gap-0.5">
                {branches.map((branch) => (
                  <BranchOption key={branch.id} branch={branch} />
                ))}
              </div>
            </SelectPrimitive.Group>
          </SelectContent>
        </Select>
      </div>

      <AlertDialog
        open={pendingSwitch !== null}
        onOpenChange={(open) => {
          if (!open) setPendingSwitch(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cambiar de sucursal?</AlertDialogTitle>
            <AlertDialogDescription>
              Tenes una venta en curso en{" "}
              <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                <BranchColorDot color={selectedColor} />
                {selectedBranchName}
              </span>{" "}
              ({pendingItemsLabel}). Queda guardada y la recuperas cuando vuelvas a{" "}
              {selectedBranchName}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmSwitch} className="gap-2">
              <BranchColorDot
                color={pendingColor}
                className="ring-2 ring-primary-foreground/80"
              />
              Cambiar a {branchName(pendingSwitch?.branchId ?? null)}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
