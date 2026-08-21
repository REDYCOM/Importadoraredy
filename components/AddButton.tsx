"use client";

import { Check, Plus } from "lucide-react";
import { useState } from "react";
import { clsx } from "@/lib/clsx";
import { agregarItem, type ItemAgregar } from "@/lib/carrito";

interface Props {
  item: ItemAgregar;
  cantidad?: number;
  disabled?: boolean;
  className?: string;
  full?: boolean;
}

export default function AddButton({ item, cantidad = 1, disabled, className, full }: Props) {
  const [ok, setOk] = useState(false);

  function onClick() {
    if (disabled) return;
    agregarItem(item, cantidad);
    setOk(true);
    setTimeout(() => setOk(false), 1400);
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={`Agregar ${item.sku} al carrito`}
      className={clsx(
        "inline-flex items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition-all",
        full ? "w-full px-4 py-3" : "px-3 py-2",
        disabled
          ? "cursor-not-allowed bg-surface-2 text-muted"
          : ok
            ? "text-white"
            : "bg-cyan-400 text-brand-950 hover:bg-cyan-300 active:scale-[0.98]",
        className,
      )}
      style={!disabled && ok ? { backgroundColor: "var(--color-stock-ok)" } : undefined}
    >
      {ok ? (
        <>
          <Check className="h-4 w-4" strokeWidth={2.6} />
          Agregado
        </>
      ) : (
        <>
          <Plus className="h-4 w-4" strokeWidth={2.6} />
          Agregar
        </>
      )}
    </button>
  );
}
