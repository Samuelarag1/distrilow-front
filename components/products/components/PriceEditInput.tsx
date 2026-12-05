"use client";

import type React from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { PriceCellStatus } from "../hooks/usePriceEditMode";

/**
 * Un casillero de costo o precio en el modo "Editar precios". Un monto
 * cambiado se pinta de ámbar; uno con error (o que no se pudo guardar), de
 * rojo, con el motivo al pasar el mouse.
 */
export function PriceEditInput({
  label,
  value,
  status,
  saveError,
  disabled,
  onElement,
  onChange,
  onKeyDown,
}: {
  /** Para lectores de pantalla, por ejemplo "costo de Yerba 1kg". */
  label: string;
  value: string;
  status: PriceCellStatus;
  saveError: string | null;
  disabled: boolean;
  /** Registra el casillero para que Enter pueda pasar el foco al de abajo. */
  onElement: (element: HTMLInputElement | null) => void;
  onChange: (value: string) => void;
  onKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => void;
}) {
  const problem = status.kind === "invalid" ? status.message : saveError;

  return (
    <Input
      ref={onElement}
      aria-label={label}
      aria-invalid={Boolean(problem)}
      title={problem ?? undefined}
      inputMode="decimal"
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={onKeyDown}
      onFocus={(event) => event.currentTarget.select()}
      className={cn(
        "ml-auto h-8 w-28 px-2 text-right text-xs",
        status.kind === "changed" &&
          "border-amber-500 bg-amber-50 font-semibold dark:bg-amber-950/40",
        problem && "border-destructive bg-destructive/10"
      )}
    />
  );
}
