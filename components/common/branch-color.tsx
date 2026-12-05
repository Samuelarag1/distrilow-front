"use client";

import { useUser } from "@/components/providers/user-provider";
import type { BranchColor } from "@/lib/branch-color";
import { cn } from "@/lib/utils";

// Whole class names, so Tailwind finds them (lib/ is outside its content
// globs). The shades are --branch-* in app/globals.css.
const BRANCH_BG_CLASS: Record<BranchColor, string> = {
  PINK: "bg-branch-pink",
  TEAL: "bg-branch-teal",
  BLUE: "bg-branch-blue",
  VIOLET: "bg-branch-violet",
};

/** A soft disc of a branch's color, behind its dot (branch selector options). */
export const BRANCH_SOFT_BG_CLASS: Record<BranchColor, string> = {
  PINK: "bg-branch-pink/15",
  TEAL: "bg-branch-teal/15",
  BLUE: "bg-branch-blue/15",
  VIOLET: "bg-branch-violet/15",
};

/** A branch selector option, highlighted and chosen in its own color. */
export const BRANCH_OPTION_CLASS: Record<BranchColor, string> = {
  PINK: "data-[highlighted]:bg-branch-pink/10 data-[state=checked]:bg-branch-pink/10",
  TEAL: "data-[highlighted]:bg-branch-teal/10 data-[state=checked]:bg-branch-teal/10",
  BLUE: "data-[highlighted]:bg-branch-blue/10 data-[state=checked]:bg-branch-blue/10",
  VIOLET:
    "data-[highlighted]:bg-branch-violet/10 data-[state=checked]:bg-branch-violet/10",
};

export const BRANCH_TEXT_CLASS: Record<BranchColor, string> = {
  PINK: "text-branch-pink",
  TEAL: "text-branch-teal",
  BLUE: "text-branch-blue",
  VIOLET: "text-branch-violet",
};

/** A dot of a branch's color; nothing when it has none. */
export function BranchColorDot({
  color,
  className,
}: {
  color?: BranchColor | null;
  className?: string;
}) {
  if (!color) return null;
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block h-2 w-2 shrink-0 rounded-full",
        BRANCH_BG_CLASS[color],
        className
      )}
    />
  );
}

/**
 * The tab's active branch, with its color. The color is null when the admin
 * hasn't chosen one: every branch accent is drawn only when it isn't, so such
 * a branch looks exactly as it did before colors existed.
 */
export function useActiveBranch(): {
  name: string | null;
  color: BranchColor | null;
} {
  const { branchId, branches } = useUser();
  const branch = branches.find((item) => item.id === branchId);
  return { name: branch?.name ?? null, color: branch?.color ?? null };
}
