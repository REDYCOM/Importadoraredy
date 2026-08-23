"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Blocks,
  Boxes,
  Calculator,
  FolderTree,
  GraduationCap,
  History,
  LayoutDashboard,
  Megaphone,
  Package,
  PackagePlus,
  Settings,
  ShoppingCart,
  Users,
  HandCoins,
  PackageCheck,
  Tags,
} from "lucide-react";
import { clsx } from "@/lib/clsx";

const LINKS = [
  { href: "/admin", label: "Inicio", icon: LayoutDashboard, exact: true },
  { href: "/admin/productos", label: "Productos", icon: Package, exact: false },
  { href: "/admin/categorias", label: "Categorías", icon: FolderTree, exact: false },
  { href: "/admin/inventario", label: "Inventario", icon: Boxes, exact: false },
  { href: "/admin/ventas", label: "Ventas", icon: ShoppingCart, exact: false },
  { href: "/admin/colegios", label: "Colegios", icon: GraduationCap, exact: false },
  { href: "/admin/kits", label: "Kits", icon: Blocks, exact: false },
  { href: "/admin/importacion", label: "Importación", icon: PackagePlus, exact: false },
  { href: "/admin/importaciones", label: "Historial import.", icon: History, exact: false },
  { href: "/admin/calculadora", label: "Calculadora", icon: Calculator, exact: false },
  { href: "/admin/reportes", label: "Reportes", icon: BarChart3, exact: false },
  { href: "/admin/promociones", label: "Promociones", icon: Megaphone, exact: false },
  { href: "/admin/precios", label: "Precios", icon: Tags, exact: false },
  { href: "/admin/armado", label: "Armado kits", icon: PackageCheck, exact: false },
  { href: "/admin/cobros", label: "Cobros", icon: HandCoins, exact: false },
  { href: "/admin/vendedores", label: "Personal", icon: Users, exact: false },
  { href: "/admin/configuracion", label: "Configuración", icon: Settings, exact: false },
];

export default function AdminNav() {
  const pathname = usePathname();

  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col lg:gap-1 lg:overflow-visible">
      {LINKS.map((l) => {
        const activo = l.exact
          ? pathname === l.href
          : pathname === l.href || pathname.startsWith(l.href + "/");
        const Icon = l.icon;
        return (
          <Link
            key={l.href}
            href={l.href}
            className={clsx(
              "inline-flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              activo
                ? "bg-brand-800 text-white"
                : "text-ink-soft hover:bg-surface-2 hover:text-brand-800",
            )}
          >
            <Icon className="h-4 w-4" />
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
