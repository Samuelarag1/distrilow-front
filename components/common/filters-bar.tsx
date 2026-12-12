"use client";

import { useState, type ReactNode } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

/** Estilo de los <select> nativos de los filtros (igual en todas las pantallas). */
export const filterSelectClassName =
  "h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

export type ActiveFilter = {
  key: string;
  label: string;
  onRemove: () => void;
};

/**
 * Buscador + filtros de una lista.
 *
 * - Computadora (md en adelante): los filtros van en la misma fila que el
 *   buscador, como siempre.
 * - Celular: queda el buscador a lo ancho y un botón "Filtros (n)" que abre un
 *   panel desde abajo. Los filtros activos se ven como etiquetas con una X
 *   para sacarlos sin abrir el panel.
 *
 * `filters` se muestra en los dos lugares; `mobileFilters` solo en el panel
 * (por ejemplo, el orden, que en computadora son botones aparte).
 */
export function FiltersBar({
  search,
  filters,
  mobileFilters,
  activeFilters,
  onClearAll,
}: {
  search: ReactNode;
  filters?: ReactNode;
  mobileFilters?: ReactNode;
  activeFilters: ActiveFilter[];
  onClearAll?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const count = activeFilters.length;

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative md:flex-1">{search}</div>
        {filters ? (
          <div className="hidden md:flex md:items-center md:gap-3">
            {filters}
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2 md:hidden">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button type="button" variant="outline" size="sm" className="h-9">
              <SlidersHorizontal className="mr-2 h-4 w-4" />
              Filtros{count > 0 ? ` (${count})` : ""}
            </Button>
          </SheetTrigger>
          <SheetContent
            side="bottom"
            className="max-h-[85vh] overflow-y-auto rounded-t-2xl"
          >
            <SheetHeader className="text-left">
              <SheetTitle>Filtros</SheetTitle>
              <SheetDescription>
                La lista se actualiza al elegir cada opción.
              </SheetDescription>
            </SheetHeader>
            <div className="mt-4 grid gap-4">
              {filters}
              {mobileFilters}
            </div>
            <div className="mt-6 flex gap-2">
              {count > 0 && onClearAll ? (
                <Button type="button" variant="outline" onClick={onClearAll}>
                  Limpiar filtros
                </Button>
              ) : null}
              <Button
                type="button"
                className="flex-1"
                onClick={() => setOpen(false)}
              >
                Ver resultados
              </Button>
            </div>
          </SheetContent>
        </Sheet>

        {activeFilters.map((filter) => (
          <button
            key={filter.key}
            type="button"
            onClick={filter.onRemove}
            aria-label={`Quitar filtro ${filter.label}`}
            className="inline-flex h-9 items-center gap-1 rounded-full border bg-muted px-3 text-xs font-medium"
          >
            {filter.label}
            <X className="h-3.5 w-3.5" />
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Un filtro con su nombre. El nombre se ve en el panel del celular; en
 * computadora queda solo para lectores de pantalla (el select ya lo dice).
 */
export function FilterField({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={cn("grid gap-1.5", className)}>
      <span className="text-sm font-medium md:sr-only">{label}</span>
      {children}
    </label>
  );
}

/** Orden en un solo desplegable ("Nombre (A a Z)"), para el panel del celular. */
export function SortSelect<K extends string>({
  sortKey,
  sortOrder,
  options,
  onChange,
}: {
  sortKey: K;
  sortOrder: "asc" | "desc";
  options: Array<{ key: K; asc: string; desc: string }>;
  onChange: (key: K, order: "asc" | "desc") => void;
}) {
  return (
    <FilterField label="Ordenar por">
      <select
        value={`${sortKey}:${sortOrder}`}
        onChange={(event) => {
          const [key, order] = event.target.value.split(":");
          onChange(key as K, order === "desc" ? "desc" : "asc");
        }}
        className={filterSelectClassName}
      >
        {options.flatMap((option) => [
          <option key={`${option.key}:asc`} value={`${option.key}:asc`}>
            {option.asc}
          </option>,
          <option key={`${option.key}:desc`} value={`${option.key}:desc`}>
            {option.desc}
          </option>,
        ])}
      </select>
    </FilterField>
  );
}
