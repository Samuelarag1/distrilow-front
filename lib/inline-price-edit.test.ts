import { describe, expect, it } from "vitest";
import {
  buildPriceUpdate,
  formatPriceDraft,
  neighborRowId,
  readPriceDraft,
  readProductDraft,
} from "./inline-price-edit";

describe('"Editar precios" — lo que se tipea', () => {
  it("entiende los montos como se escriben en Argentina", () => {
    expect(readPriceDraft("retailPrice", "1300", 1000)).toEqual({ kind: "changed", value: 1300 });
    expect(readPriceDraft("retailPrice", "1.300", 1000)).toEqual({ kind: "changed", value: 1300 });
    expect(readPriceDraft("retailPrice", "1300,50", 1000)).toEqual({ kind: "changed", value: 1300.5 });
    expect(readPriceDraft("retailPrice", "1.300,50", 1000)).toEqual({ kind: "changed", value: 1300.5 });
    expect(readPriceDraft("retailPrice", "$ 1.300", 1000)).toEqual({ kind: "changed", value: 1300 });
  });

  it("el mismo monto no es un cambio (no deja historial ni pide nada)", () => {
    expect(readPriceDraft("retailPrice", "1.300", 1300)).toEqual({ kind: "unchanged" });
    expect(readPriceDraft("retailPrice", "850,50", "850.50")).toEqual({ kind: "unchanged" });
  });

  it("vacío o sin números es un error, no un $0", () => {
    expect(readPriceDraft("retailPrice", "", 1000)).toEqual({
      kind: "invalid",
      message: "Ingresá un número.",
    });
    expect(readPriceDraft("retailPrice", "abc", 1000).kind).toBe("invalid");
  });

  it("el costo tiene que ser mayor a $0; los precios pueden ser $0", () => {
    expect(readPriceDraft("costPrice", "0", 850)).toEqual({
      kind: "invalid",
      message: "El costo tiene que ser mayor a $0.",
    });
    expect(readPriceDraft("retailPrice", "0", 850)).toEqual({ kind: "changed", value: 0 });
  });

  it("dejar como estaba un costo que ya era $0 no da error", () => {
    // Hay productos viejos cargados con costo $0.
    expect(readPriceDraft("costPrice", "0", 0)).toEqual({ kind: "unchanged" });
  });

  it("un monto que no entra en la base se frena antes de mandarlo", () => {
    expect(readPriceDraft("retailPrice", "1000000000000", 1).kind).toBe("invalid");
  });

  it("el casillero abre con el valor guardado, en formato argentino", () => {
    expect(formatPriceDraft(1300)).toBe("1.300");
    expect(formatPriceDraft(850.5)).toBe("850,50");
    expect(formatPriceDraft("6000.00")).toBe("6.000");
  });
});

describe('"Editar precios" — qué cambió en un producto', () => {
  const product = { id: "p1", costPrice: 850, retailPrice: 1200, wholesalePrice: 1100 };

  it("solo cuentan los montos distintos de los de hoy", () => {
    expect(
      readProductDraft(product, { costPrice: "900", retailPrice: "1.200", wholesalePrice: "1.150" })
    ).toEqual({ changes: { costPrice: 900, wholesalePrice: 1150 }, invalidCount: 0 });
  });

  it("los casilleros con error se cuentan y no se guardan", () => {
    expect(readProductDraft(product, { costPrice: "0", retailPrice: "1300" })).toEqual({
      changes: { retailPrice: 1300 },
      invalidCount: 1,
    });
  });

  it("sin nada tocado, no hay cambios", () => {
    expect(readProductDraft(product, {})).toEqual({ changes: {}, invalidCount: 0 });
  });
});

describe('"Editar precios" — lo que se manda', () => {
  it("los montos que cambiaron y las marcas de revisión como estaban", () => {
    expect(
      buildPriceUpdate(
        { id: "p1", priceReviewPending: true, costReviewPending: false },
        { costPrice: 900, retailPrice: 1300 }
      )
    ).toEqual({
      costPrice: 900,
      retailPrice: 1300,
      priceReviewPending: true,
      costReviewPending: false,
    });
  });

  it("sin marcas conocidas, manda que no hay revisión pendiente", () => {
    expect(buildPriceUpdate({ id: "p1" }, { wholesalePrice: 1100 })).toEqual({
      wholesalePrice: 1100,
      priceReviewPending: false,
      costReviewPending: false,
    });
  });
});

describe('"Editar precios" — Enter baja, Shift+Enter sube', () => {
  const rows = ["a", "b", "c"];

  it("pasa a la fila de al lado y, en los bordes, a ninguna", () => {
    expect(neighborRowId(rows, "a", "down")).toBe("b");
    expect(neighborRowId(rows, "c", "down")).toBeNull();
    expect(neighborRowId(rows, "b", "up")).toBe("a");
    expect(neighborRowId(rows, "a", "up")).toBeNull();
    expect(neighborRowId(rows, "z", "down")).toBeNull();
  });
});
