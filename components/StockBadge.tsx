import { clsx } from "@/lib/clsx";

interface Props {
  stock: number;
  minimo?: number;
  className?: string;
}

export default function StockBadge({ stock, minimo, className }: Props) {
  const sinStock = stock <= 0;
  const pocas = !sinStock && (minimo != null ? stock <= minimo : stock <= 10);

  const label = sinStock ? "Sin stock" : pocas ? "Pocas unidades" : "En stock";
  const color = sinStock ? "stock-out" : pocas ? "stock-low" : "stock-ok";

  return (
    <span
      className={clsx("inline-flex items-center gap-1.5 text-xs font-medium", className)}
      style={{ color: `var(--color-${color})` }}
    >
      <span
        className={clsx("h-2 w-2 rounded-full", !sinStock && "animate-none")}
        style={{ backgroundColor: `var(--color-${color})` }}
        aria-hidden
      />
      {label}
      {pocas && <span className="tabular text-muted">· {stock}</span>}
    </span>
  );
}
