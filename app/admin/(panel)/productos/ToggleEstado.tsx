"use client";

import { useState, useTransition } from "react";
import { clsx } from "@/lib/clsx";
import { alternarActivo, alternarVisible } from "./actions";

export default function ToggleEstado({
  id,
  campo,
  valor,
}: {
  id: string;
  campo: "activo" | "visible";
  valor: boolean;
}) {
  const [on, setOn] = useState(valor);
  const [pending, start] = useTransition();

  function toggle() {
    const nuevo = !on;
    setOn(nuevo);
    start(async () => {
      const r = campo === "activo" ? await alternarActivo(id, nuevo) : await alternarVisible(id, nuevo);
      if (!r.ok) setOn(!nuevo); // revierte si falló
    });
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={toggle}
      disabled={pending}
      className={clsx(
        "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors disabled:opacity-60",
        on ? "bg-stock-ok" : "bg-line-strong",
      )}
      style={on ? { backgroundColor: "var(--color-stock-ok)" } : undefined}
    >
      <span
        className={clsx(
          "inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform",
          on ? "translate-x-4" : "translate-x-0.5",
        )}
      />
    </button>
  );
}
