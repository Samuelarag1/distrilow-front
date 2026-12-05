"use client";

import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { mutate as mutateGlobal, type KeyedMutator } from "swr";
import { backendApi, type NormalizedProductsPage } from "@/lib/backend-api";
import type { Product } from "@/lib/products";
import { useToast } from "@/hooks/use-toast";
import { getUserFacingErrorMessage } from "@/lib/user-feedback";
import {
  buildPriceUpdate,
  formatPriceDraft,
  neighborRowId,
  readPriceDraft,
  readProductDraft,
  type InlinePriceField,
  type PriceChanges,
  type PriceDraftValues,
} from "@/lib/inline-price-edit";
import { matchProductStockLinkingError } from "./useProductStockLinking";

type ProductDraft = { product: Product; values: PriceDraftValues };

export type PriceCellStatus =
  | { kind: "unchanged" | "changed" }
  | { kind: "invalid"; message: string };

const inputKey = (productId: string, field: InlinePriceField) =>
  `${productId}:${field}`;

/**
 * Modo "Editar precios" de la tabla de Productos (reglas en
 * lib/inline-price-edit.ts). Los cambios se guardan solo con "Guardar
 * cambios", de a un producto por vez y en orden, y se conservan al cambiar de
 * página o de búsqueda hasta guardarlos o descartarlos.
 */
export function usePriceEditMode(opts: {
  products: Product[];
  mutateProducts: KeyedMutator<NormalizedProductsPage>;
}) {
  const { products, mutateProducts } = opts;
  const { toast } = useToast();

  const [isEditing, setIsEditing] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, ProductDraft>>({});
  const [saveErrors, setSaveErrors] = useState<Record<string, string>>({});
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(
    null
  );
  const inputRefs = useRef(new Map<string, HTMLInputElement>());

  const freshById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products]
  );

  const summary = useMemo(() => {
    const pending: Array<{ product: Product; changes: PriceChanges }> = [];
    let invalidCount = 0;
    for (const draft of Object.values(drafts)) {
      // Contra los datos más nuevos si el producto está en pantalla.
      const product = freshById.get(draft.product.id) ?? draft.product;
      const result = readProductDraft(product, draft.values);
      invalidCount += result.invalidCount;
      if (Object.keys(result.changes).length > 0) {
        pending.push({ product, changes: result.changes });
      }
    }
    const offScreenCount = pending.filter(
      (item) => !freshById.has(item.product.id)
    ).length;
    return { pending, invalidCount, offScreenCount };
  }, [drafts, freshById]);

  const hasUnsaved = summary.pending.length > 0 || summary.invalidCount > 0;
  const isSaving = progress !== null;

  // Recargar o cerrar la pestaña con cambios sin guardar pide confirmación.
  useEffect(() => {
    if (!hasUnsaved) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasUnsaved]);

  const textOf = useCallback(
    (product: Product, field: InlinePriceField) =>
      drafts[product.id]?.values[field] ?? formatPriceDraft(product[field]),
    [drafts]
  );

  const setText = useCallback(
    (product: Product, field: InlinePriceField, text: string) => {
      setDrafts((previous) => {
        const current = previous[product.id];
        return {
          ...previous,
          [product.id]: {
            product: current?.product ?? product,
            values: { ...current?.values, [field]: text },
          },
        };
      });
      setSaveErrors((previous) => {
        if (!(product.id in previous)) return previous;
        const next = { ...previous };
        delete next[product.id];
        return next;
      });
    },
    []
  );

  /** Esc: el casillero vuelve al valor guardado. */
  const resetCell = useCallback((product: Product, field: InlinePriceField) => {
    setDrafts((previous) => {
      const current = previous[product.id];
      if (!current || current.values[field] === undefined) return previous;
      const values = { ...current.values };
      delete values[field];
      const next = { ...previous };
      if (Object.keys(values).length === 0) delete next[product.id];
      else next[product.id] = { ...current, values };
      return next;
    });
  }, []);

  const cellStatus = useCallback(
    (product: Product, field: InlinePriceField): PriceCellStatus => {
      const typed = drafts[product.id]?.values[field];
      if (typed === undefined) return { kind: "unchanged" };
      const result = readPriceDraft(field, typed, product[field]);
      return result.kind === "invalid"
        ? { kind: "invalid", message: result.message }
        : { kind: result.kind };
    },
    [drafts]
  );

  /** El producto con los montos tipeados: para ver el margen nuevo antes de guardar. */
  const previewOf = useCallback(
    (product: Product): Product => {
      const draft = drafts[product.id];
      if (!draft) return product;
      return { ...product, ...readProductDraft(product, draft.values).changes };
    },
    [drafts]
  );

  const registerInput = useCallback(
    (productId: string, field: InlinePriceField) =>
      (element: HTMLInputElement | null) => {
        const key = inputKey(productId, field);
        if (element) inputRefs.current.set(key, element);
        else inputRefs.current.delete(key);
      },
    []
  );

  const onKeyDown = useCallback(
    (product: Product, field: InlinePriceField) =>
      (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Enter") {
          event.preventDefault();
          const nextId = neighborRowId(
            products.map((row) => row.id),
            product.id,
            event.shiftKey ? "up" : "down"
          );
          if (nextId) inputRefs.current.get(inputKey(nextId, field))?.focus();
        } else if (event.key === "Escape") {
          event.preventDefault();
          resetCell(product, field);
        }
      },
    [products, resetCell]
  );

  const start = useCallback(() => setIsEditing(true), []);

  const discard = useCallback(() => {
    setDrafts({});
    setSaveErrors({});
  }, []);

  /** Solo sin cambios pendientes: primero se guardan o se descartan. */
  const finish = useCallback(() => {
    if (hasUnsaved || isSaving) return;
    setIsEditing(false);
    setSaveErrors({});
  }, [hasUnsaved, isSaving]);

  const save = useCallback(async () => {
    if (isSaving || summary.invalidCount > 0 || summary.pending.length === 0) {
      return;
    }
    const items = summary.pending;
    const errors: Record<string, string> = {};
    let saved = 0;
    setProgress({ done: 0, total: items.length });

    // De a uno y en orden: el backend arma el historial de precios comparando
    // con el valor anterior de cada producto.
    for (const [index, item] of items.entries()) {
      try {
        await backendApi.products.update(
          item.product.id,
          buildPriceUpdate(item.product, item.changes)
        );
        saved += 1;
        await mutateProducts(
          (current) =>
            current
              ? {
                  ...current,
                  items: (current.items as Product[]).map((row) =>
                    row.id === item.product.id
                      ? {
                          ...row,
                          ...item.changes,
                          ...(item.changes.retailPrice !== undefined
                            ? { price: item.changes.retailPrice }
                            : {}),
                        }
                      : row
                  ),
                }
              : current,
          { revalidate: false }
        );
        setDrafts((previous) => {
          const next = { ...previous };
          delete next[item.product.id];
          return next;
        });
      } catch (error) {
        errors[item.product.id] =
          matchProductStockLinkingError(error) ??
          getUserFacingErrorMessage(error, "Volvé a intentar en unos segundos.");
      }
      setProgress({ done: index + 1, total: items.length });
    }

    setSaveErrors(errors);
    setProgress(null);
    // Los productos guardados pueden estar también en otras páginas o búsquedas.
    void mutateGlobal(
      (key) => Array.isArray(key) && key[0] === "products"
    );

    const failed = Object.keys(errors).length;
    if (failed === 0) {
      toast({
        title: "Precios guardados",
        description: `${saved} ${saved === 1 ? "producto actualizado" : "productos actualizados"}. Cada cambio quedó en el Historial.`,
      });
    } else {
      toast({
        variant: "destructive",
        title: `Se guardaron ${saved} de ${items.length}`,
        description: `${failed} ${failed === 1 ? "producto no se pudo guardar y quedó marcado" : "productos no se pudieron guardar y quedaron marcados"} en rojo: ${Object.values(errors)[0]}`,
      });
    }
  }, [isSaving, mutateProducts, summary, toast]);

  return {
    isEditing,
    isSaving,
    progress,
    hasUnsaved,
    pendingCount: summary.pending.length,
    offScreenCount: summary.offScreenCount,
    invalidCount: summary.invalidCount,
    saveErrorOf: (productId: string) => saveErrors[productId] ?? null,
    textOf,
    setText,
    cellStatus,
    previewOf,
    registerInput,
    onKeyDown,
    start,
    discard,
    finish,
    save,
  };
}
