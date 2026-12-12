"use client";

import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Product } from "@/lib/products";

export type ProductMarginView = {
  retailMargin: number;
  wholesaleMargin: number;
  sameRetailAndWholesalePrice: boolean;
  lowRetailMargin: boolean;
  lowWholesaleMargin: boolean;
};

/**
 * Un producto del catálogo en el celular: la misma información y los mismos
 * botones que la fila de la tabla, uno debajo del otro. En "Editar precios"
 * los montos llegan ya convertidos en casilleros (`renderPrice`).
 */
export function ProductMobileCard({
  product,
  categoryLabel,
  stockLabel,
  stockConsumptionLabel,
  margins,
  renderPrice,
  isEditingPrices,
  isReactivating,
  onReactivate,
  onEdit,
  onDelete,
}: {
  product: Product;
  categoryLabel: string;
  stockLabel: string | null;
  stockConsumptionLabel?: string | null;
  margins: ProductMarginView;
  renderPrice: (
    field: "costPrice" | "retailPrice" | "wholesalePrice",
    label: string
  ) => ReactNode;
  isEditingPrices: boolean;
  isReactivating: boolean;
  onReactivate: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const isInactive = product.isActive === false;

  return (
    <div
      className={`rounded-lg border p-3 ${
        isInactive ? "bg-muted/30 text-muted-foreground" : "bg-card"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="break-words font-semibold leading-tight">
            {product.name}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {categoryLabel}
            {product.pluCode ? ` · PLU ${product.pluCode}` : ""}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          {isInactive && (
            <Badge variant="destructive" className="px-2 py-0 text-[10px]">
              Inactivo
            </Badge>
          )}
          {product.priceReviewPending && (
            <Badge variant="secondary" className="px-2 py-0 text-[10px]">
              Revisar precio
            </Badge>
          )}
          {product.costReviewPending && (
            <Badge variant="secondary" className="px-2 py-0 text-[10px]">
              Revisar costo
            </Badge>
          )}
        </div>
      </div>

      {stockLabel && (
        <div className="mt-2 flex flex-wrap items-center gap-1">
          <Badge variant="outline" className="px-2 py-0 text-[10px]">
            {stockLabel}
          </Badge>
          {stockConsumptionLabel && (
            <span className="text-[10px] text-muted-foreground">
              {stockConsumptionLabel}
            </span>
          )}
        </div>
      )}

      <dl className="mt-3 grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 text-sm">
        <dt className="text-xs text-muted-foreground">Costo</dt>
        <dd className="text-right">{renderPrice("costPrice", "costo")}</dd>
        <dd />

        <dt className="text-xs text-muted-foreground">Minorista</dt>
        <dd className="text-right">
          {renderPrice("retailPrice", "precio minorista")}
        </dd>
        <dd
          className={`min-w-[4rem] text-right text-xs font-semibold ${
            margins.sameRetailAndWholesalePrice
              ? "text-muted-foreground"
              : margins.lowRetailMargin
                ? "text-red-600"
                : "text-emerald-600"
          }`}
        >
          {margins.sameRetailAndWholesalePrice
            ? "-"
            : `${margins.retailMargin.toFixed(2)}%`}
        </dd>

        <dt className="text-xs text-muted-foreground">Mayorista</dt>
        <dd className="text-right">
          {renderPrice("wholesalePrice", "precio mayorista")}
        </dd>
        <dd
          className={`min-w-[4rem] text-right text-xs font-semibold ${
            margins.lowWholesaleMargin ? "text-red-600" : "text-emerald-600"
          }`}
        >
          {margins.wholesaleMargin.toFixed(2)}%
        </dd>
      </dl>
      <p className="mt-1 text-right text-[10px] text-muted-foreground">
        Margen (markup)
      </p>

      <div className="mt-3 flex gap-2">
        {isInactive && (
          <Button
            size="sm"
            className="flex-1"
            onClick={onReactivate}
            disabled={isEditingPrices || isReactivating}
          >
            {isReactivating ? "Reactivando..." : "Reactivar"}
          </Button>
        )}
        <Button
          size="sm"
          variant="outline"
          className="flex-1"
          onClick={onEdit}
          disabled={isEditingPrices}
        >
          Editar
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="flex-1"
          onClick={onDelete}
          disabled={isEditingPrices}
        >
          Eliminar
        </Button>
      </div>
    </div>
  );
}
