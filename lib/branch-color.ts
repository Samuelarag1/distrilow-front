// The color that identifies a branch in the app's frame: the sidebar, the
// header, the browser tab. It comes from the logo's palette and is chosen by
// the admin in Sucursales (stored by the backend as branches.color). A branch
// without one looks neutral, the same as before colors existed.
//
// The shades live in app/globals.css (--branch-pink, …, light and dark); the
// hex values below are only for what CSS can't reach: the browser's own bar
// (meta theme-color) and the tab icon.

export const BRANCH_COLORS = ["PINK", "TEAL", "BLUE", "VIOLET"] as const;

export type BranchColor = (typeof BRANCH_COLORS)[number];

export const BRANCH_COLOR_LABELS: Record<BranchColor, string> = {
  PINK: "Rosa",
  TEAL: "Verde azulado",
  BLUE: "Azul",
  VIOLET: "Violeta",
};

/** The light-mode shade: dark enough for white text and icons on top. */
export const BRANCH_COLOR_HEX: Record<BranchColor, string> = {
  PINK: "#e83576",
  TEAL: "#2b8c80",
  BLUE: "#1d4f91",
  VIOLET: "#9a55cc",
};

/** A known color, or null for anything else (missing, old cookie, typo). */
export function normalizeBranchColor(value: unknown): BranchColor | null {
  return typeof value === "string" &&
    (BRANCH_COLORS as readonly string[]).includes(value)
    ? (value as BranchColor)
    : null;
}
