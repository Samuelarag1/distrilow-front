"use client";

import { Button } from "@/components/ui/button";

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

/**
 * Barra fija al pie de la tabla mientras se editan precios: qué hay sin
 * guardar y los botones. No se puede terminar con cambios pendientes.
 */
export function PriceEditBar(props: {
  pendingCount: number;
  offScreenCount: number;
  invalidCount: number;
  hasUnsaved: boolean;
  isSaving: boolean;
  progress: { done: number; total: number } | null;
  onSave: () => void;
  onDiscard: () => void;
  onFinish: () => void;
}) {
  let message =
    'Cambiá los montos en los casilleros. Enter baja al de abajo y Esc vuelve al valor anterior. No se guarda nada hasta apretar "Guardar cambios".';
  if (props.invalidCount > 0) {
    message = `${plural(props.invalidCount, "casillero tiene", "casilleros tienen")} un error (en rojo; pasá el mouse para ver el motivo). Corregilo o apretá Esc en el casillero para volver al valor anterior.`;
  } else if (props.pendingCount > 0) {
    message = `${plural(props.pendingCount, "producto con cambios", "productos con cambios")} sin guardar`;
    if (props.offScreenCount > 0) {
      message += ` (${props.offScreenCount} en otra página o búsqueda)`;
    }
    message += ".";
  }

  return (
    <div
      role="region"
      aria-label="Edición de precios"
      className="sticky bottom-0 z-10 mt-3 flex flex-col gap-3 rounded-md border border-amber-300 bg-amber-50 p-3 shadow-md sm:flex-row sm:items-center sm:justify-between dark:border-amber-800 dark:bg-amber-950"
    >
      <p className="text-sm" aria-live="polite">
        {message}
      </p>
      <div className="flex shrink-0 flex-wrap gap-2">
        <Button
          variant="outline"
          onClick={props.onDiscard}
          disabled={!props.hasUnsaved || props.isSaving}
        >
          Descartar
        </Button>
        <Button
          onClick={props.onSave}
          disabled={
            props.pendingCount === 0 || props.invalidCount > 0 || props.isSaving
          }
        >
          {props.progress
            ? `Guardando ${props.progress.done} de ${props.progress.total}...`
            : props.pendingCount > 0
              ? `Guardar cambios (${props.pendingCount})`
              : "Guardar cambios"}
        </Button>
        <Button
          variant="ghost"
          onClick={props.onFinish}
          disabled={props.hasUnsaved || props.isSaving}
          title={
            props.hasUnsaved
              ? "Primero guardá o descartá los cambios"
              : "Volver a la tabla normal"
          }
        >
          Terminar
        </Button>
      </div>
    </div>
  );
}
