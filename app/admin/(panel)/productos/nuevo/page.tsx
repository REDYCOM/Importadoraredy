import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getArbolCategorias } from "@/lib/queries";
import ProductoForm, { type ValoresForm } from "../ProductoForm";
import { crearProducto } from "../actions";

export const metadata = { title: "Nuevo producto" };

const VACIO: ValoresForm = {
  sku: "",
  nombre: "",
  descripcion: "",
  categoria_id: "",
  precio_costo: "0",
  precio_venta: "0",
  precio_mayor: "",
  precio_escolar: "",
  stock_minimo: "0",
  peso_gramos: "",
  ubicacion: "",
  margen: "B",
  encapsulado: "",
  datasheet_url: "",
  unidad_de_venta: "unidad",
  especificacionesTexto: "",
  visible_en_web: true,
  destacado: false,
};

export default async function NuevoProductoPage() {
  const arbol = await getArbolCategorias();

  return (
    <div>
      <Link
        href="/admin/productos"
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" /> Productos
      </Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">Nuevo producto</h1>
      <div className="mt-6">
        <ProductoForm arbol={arbol} valores={VACIO} action={crearProducto} modo="crear" />
      </div>
    </div>
  );
}
