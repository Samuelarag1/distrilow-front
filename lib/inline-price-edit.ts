// Edición de costo y precios en la tabla de Productos (botón "Editar
// precios"): los montos se vuelven casilleros, los cambios se marcan y se
// guardan todos juntos con "Guardar cambios". Acá están las reglas sin React
// (qué se tipeó, qué cambió, qué se manda al backend); el estado vive en
// components/products/hooks/usePriceEditMode.ts.

import type { UpdateProductRequest } from "@/lib/api-types";
import {
  formatDecimalAmountInput,
  parseDecimalAmountInput,
} from "@/lib/numeric-input";

export const INLINE_PRICE_FIELDS = [
  "costPrice",
  "retailPrice",
  "wholesalePrice",
] as const;

export type InlinePriceField = (typeof INLINE_PRICE_FIELDS)[number];

export type InlinePricedProduct = {
  id: string;
  costPrice?: number | null;
  retailPrice?: number | null;
  wholesalePrice?: number | null;
  priceReviewPending?: boolean;
  costReviewPending?: boolean;
};

/** Lo tipeado en cada casillero de un producto (solo los que se tocaron). */
export type PriceDraftValues = Partial<Record<InlinePriceField, string>>;

export type PriceChanges = Partial<Record<InlinePriceField, number>>;

/** Las columnas son decimal(14,2): un monto mayor no entra en la base. */
const MAX_AMOUNT = 999_999_999_999.99;

/** El valor guardado, como se ve en el casillero: "1.300" o "850,50". */
export function formatPriceDraft(value: unknown): string {
  const amount = Number(value ?? 0);
  if (!Number.isFinite(amount)) return "";
  const withComma = amount.toFixed(2).replace(".", ",").replace(/,00$/, "");
  return formatDecimalAmountInput(withComma);
}

export type PriceDraftResult =
  | { kind: "unchanged" }
  | { kind: "invalid"; message: string }
  | { kind: "changed"; value: number };

/**
 * Lee lo que se tipeó. Acepta "1300", "1.300", "1300,50" y "1.300,50".
 * Dejar un casillero como estaba nunca da error, aunque su valor de hoy no
 * cumpla las reglas (por ejemplo, un costo en $0 de antes).
 */
export function readPriceDraft(
  field: InlinePriceField,
  draft: string,
  current: unknown
): PriceDraftResult {
  if (!/\d/.test(draft)) {
    return { kind: "invalid", message: "Ingresá un número." };
  }

  const value = parseDecimalAmountInput(draft);
  const currentValue = Number(current ?? 0);
  if (Math.round(value * 100) === Math.round(currentValue * 100)) {
    return { kind: "unchanged" };
  }

  // El backend exige costo mayor a 0 (los precios pueden ser 0).
  if (field === "costPrice" && value <= 0) {
    return { kind: "invalid", message: "El costo tiene que ser mayor a $0." };
  }
  if (value > MAX_AMOUNT) {
    return { kind: "invalid", message: "El monto es demasiado grande." };
  }

  return { kind: "changed", value };
}

/**
 * Qué cambió en un producto: los montos válidos distintos de los de hoy, y
 * cuántos casilleros tienen un error.
 */
export function readProductDraft(
  product: InlinePricedProduct,
  values: PriceDraftValues
): { changes: PriceChanges; invalidCount: number } {
  const changes: PriceChanges = {};
  let invalidCount = 0;
  for (const field of INLINE_PRICE_FIELDS) {
    const typed = values[field];
    if (typed === undefined) continue;
    const result = readPriceDraft(field, typed, product[field]);
    if (result.kind === "invalid") invalidCount += 1;
    if (result.kind === "changed") changes[field] = result.value;
  }
  return { changes, invalidCount };
}

/**
 * Lo que se manda al guardar un producto: solo los montos que cambiaron, y las
 * marcas de revisión tal como están. Sin ellas, el backend prende "revisión
 * pendiente" al cambiar un precio o un costo; desde el formulario esa marca se
 * vuelve a apagar enseguida (useProductSave manda las del formulario), así que la
 * tabla hace lo mismo hasta que se decida qué tiene que pasar con esas marcas.
 */
export function buildPriceUpdate(
  product: InlinePricedProduct,
  changes: PriceChanges
): UpdateProductRequest {
  return {
    ...changes,
    priceReviewPending: product.priceReviewPending ?? false,
    costReviewPending: product.costReviewPending ?? false,
  };
}

/** El producto de abajo (Enter) o de arriba (Shift+Enter) en la tabla; null en los bordes. */
export function neighborRowId(
  rowIds: readonly string[],
  productId: string,
  direction: "down" | "up"
): string | null {
  const index = rowIds.indexOf(productId);
  if (index < 0) return null;
  const next = direction === "down" ? index + 1 : index - 1;
  return next >= 0 && next < rowIds.length ? rowIds[next] : null;
}
