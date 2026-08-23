import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getArbolCategorias } from "@/lib/queries";
import { getProductoAdmin, getImagenesProductoAdmin } from "@/lib/admin";
import { especificacionesATexto } from "@/lib/especificaciones";
import ProductoForm, { type ValoresForm } from "../ProductoForm";
import { actualizarProducto } from "../actions";
import ImagenesProducto from "./ImagenesProducto";

export const metadata = { title: "Editar producto" };

export default async function EditarProductoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [arbol, producto, imagenes] = await Promise.all([
    getArbolCategorias(),
    getProductoAdmin(id),
    getImagenesProductoAdmin(id),
  ]);
  if (!producto) notFound();

  const valores: ValoresForm = {
    id: producto.id,
    sku: producto.sku,
    nombre: producto.nombre,
    descripcion: producto.descripcion ?? "",
    categoria_id: producto.categoria_id ?? "",
    precio_costo: String(producto.precio_costo),
    precio_venta: String(producto.precio_venta),
    precio_mayor: producto.precio_mayor != null ? String(producto.precio_mayor) : "",
    precio_escolar: producto.precio_escolar != null ? String(producto.precio_escolar) : "",
    stock_minimo: String(producto.stock_minimo),
    peso_gramos: producto.peso_gramos != null ? String(producto.peso_gramos) : "",
    ubicacion: producto.ubicacion ?? "",
    margen: producto.margen ?? "B",
    encapsulado: producto.encapsulado ?? "",
    datasheet_url: producto.datasheet_url ?? "",
    unidad_de_venta: producto.unidad_de_venta,
    especificacionesTexto: especificacionesATexto(producto.especificaciones),
    visible_en_web: producto.visible_en_web,
    destacado: producto.destacado,
  };

  return (
    <div>
      <Link
        href="/admin/productos"
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" /> Productos
      </Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">Editar producto</h1>
      <p className="mt-0.5 font-mono text-sm text-cyan-600">{producto.sku}</p>
      <div className="mt-6 space-y-6">
        <ProductoForm arbol={arbol} valores={valores} action={actualizarProducto} modo="editar" />
        <ImagenesProducto productoId={producto.id} iniciales={imagenes} />
      </div>
    </div>
  );
}
