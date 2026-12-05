"use client";

import { useEffect, useState } from "react";

import { useActiveBranch } from "@/components/common/branch-color";
import { BRANCH_COLOR_HEX, type BranchColor } from "@/lib/branch-color";

const TAB_ICON_SRC = "/icon-192x192.png";
const TAB_ICON_SIZE = 64;

/**
 * The tab icon with a dot of the branch color in its corner, as a data URL.
 * Null until it's drawn, or when there's no color.
 */
function useBranchTabIcon(color: BranchColor | null): string | null {
  const [icon, setIcon] = useState<{ color: BranchColor; url: string } | null>(
    null
  );

  useEffect(() => {
    if (!color) return;
    let cancelled = false;
    const image = new Image();
    image.onload = () => {
      if (cancelled) return;
      const canvas = document.createElement("canvas");
      canvas.width = TAB_ICON_SIZE;
      canvas.height = TAB_ICON_SIZE;
      const context = canvas.getContext("2d");
      if (!context) return;

      context.drawImage(image, 0, 0, TAB_ICON_SIZE, TAB_ICON_SIZE);
      const center = TAB_ICON_SIZE - 16;
      context.beginPath();
      context.arc(center, center, 15, 0, Math.PI * 2);
      context.fillStyle = "#ffffff";
      context.fill();
      context.beginPath();
      context.arc(center, center, 11, 0, Math.PI * 2);
      context.fillStyle = BRANCH_COLOR_HEX[color];
      context.fill();

      setIcon({ color, url: canvas.toDataURL("image/png") });
    };
    image.src = TAB_ICON_SRC;
    return () => {
      cancelled = true;
    };
  }, [color]);

  return color && icon?.color === color ? icon.url : null;
}

/**
 * Paints the active branch's color on the parts of the page outside React:
 * the attribute that turns on --branch (app/globals.css), the tab title and
 * icon, and the browser's own bar on a phone (meta theme-color). Renders
 * nothing. With no color chosen it leaves everything as Next renders it.
 *
 * A branch change reloads the tab (lib/active-branch.ts), so this runs once
 * per page load, plus on login and logout.
 */
export function BranchFrameSync() {
  const { name, color } = useActiveBranch();
  const icon = useBranchTabIcon(color);

  useEffect(() => {
    if (!color) return;

    const root = document.documentElement;
    const originalTitle = document.title;
    const title = name ? `${name} · ${originalTitle}` : originalTitle;
    // What each tag had before we changed it, to put it back on cleanup.
    const originals = new Map<Element, { attribute: string; value: string | null }>();

    const setAttribute = (element: Element, attribute: string, value: string) => {
      const current = element.getAttribute(attribute);
      if (current === value) return;
      if (!originals.has(element)) originals.set(element, { attribute, value: current });
      element.setAttribute(attribute, value);
    };

    const apply = () => {
      if (document.title !== title) document.title = title;
      document
        .querySelectorAll('meta[name="theme-color"]')
        .forEach((meta) => setAttribute(meta, "content", BRANCH_COLOR_HEX[color]));
      if (icon) {
        document
          .querySelectorAll('link[rel~="icon"]')
          .forEach((link) => setAttribute(link, "href", icon));
      }
    };

    root.dataset.branchColor = color;
    apply();

    // Next writes its own title, icons and theme-color (app/layout.tsx) and
    // may write them again on a navigation: put ours back when it does. Our
    // own writes trigger this too, and stop there since nothing differs.
    const observer = new MutationObserver(apply);
    observer.observe(document.head, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["href", "content"],
    });

    return () => {
      observer.disconnect();
      delete root.dataset.branchColor;
      document.title = originalTitle;
      originals.forEach(({ attribute, value }, element) => {
        if (value === null) element.removeAttribute(attribute);
        else element.setAttribute(attribute, value);
      });
    };
  }, [color, name, icon]);

  return null;
}
