import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { FileText, MessageCircle, Store, Truck } from "lucide-react";
import {
  getCategorias,
  getImagenes,
  getPreciosVolumen,
  getProducto,
  getRelacionados,
  getTodosLosSkus,
  getValoresDeCategoria,
} from "@/lib/queries";
import SelectorValor from "@/components/SelectorValor";
import { etiquetaClave } from "@/lib/params";
import type { Especificaciones } from "@/lib/types";
import Breadcrumb, { type Miga } from "@/components/Breadcrumb";
import Galeria from "@/components/Galeria";
import PanelCompra from "@/components/PanelCompra";
import StockBadge from "@/components/StockBadge";
import ProductCard from "@/components/ProductCard";

export const revalidate = 3600; // revalidación incremental

export async function generateStaticParams() {
  try {
    const skus = await getTodosLosSkus();
    return skus.map((sku) => ({ sku }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ sku: string }>;
}): Promise<Metadata> {
  const { sku } = await params;
  const producto = await getProducto(decodeURIComponent(sku));
  if (!producto) return { title: "Producto no encontrado" };
  return {
    title: `${producto.sku} · ${producto.nombre}`,
    description:
      producto.descripcion ??
      `${producto.nombre} (${producto.sku})${producto.fabricante ? " · " + producto.fabricante : ""}.`,
  };
}

export default async function ProductoPage({
  params,
}: {
  params: Promise<{ sku: string }>;
}) {
  const { sku } = await params;
  const producto = await getProducto(decodeURIComponent(sku));
  if (!producto) notFound();

  const valorActual =
    typeof producto.especificaciones?.valor === "string" ? producto.especificaciones.valor : null;

  const [imagenes, escalas, relacionados, cats, valoresHermanos] = await Promise.all([
    getImagenes(producto.id),
    getPreciosVolumen(producto.id),
    getRelacionados(producto.categoria_id, producto.id),
    getCategorias(),
    valorActual ? getValoresDeCategoria(producto.categoria_id) : Promise.resolve([]),
  ]);

  const opcionesValor = valoresHermanos
    .slice()
    .sort((a, b) => a.valor.localeCompare(b.valor, "es", { numeric: true }));

  const categoria = cats.find((c) => c.id === producto.categoria_id);
  const padre = categoria?.categoria_padre_id
    ? cats.find((c) => c.id === categoria.categoria_padre_id)
    : null;

  const migas: Miga[] = [{ label: "Inicio", href: "/" }];
  if (padre) migas.push({ label: padre.nombre, href: `/categoria/${padre.slug}` });
  migas.push({ label: producto.categoria_nombre, href: `/categoria/${producto.categoria_slug}` });
  migas.push({ label: producto.sku });

  const specs = Object.entries(producto.especificaciones ?? {});

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <Breadcrumb migas={migas} />

      <div className="mt-5 grid gap-6 lg:grid-cols-2 lg:gap-10">
        <Galeria
          imagenes={imagenes}
          fallback={categoria?.imagen_placeholder_url ?? null}
          alt={producto.nombre}
        />

        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm font-medium text-cyan-600">{producto.sku}</span>
            {producto.destacado && (
              <span className="rounded-md bg-violet-500 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                Destacado
              </span>
            )}
          </div>

          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            {producto.nombre}
          </h1>

          {producto.encapsulado && (
            <div className="mt-2 text-sm text-muted">
              Encapsulado:{" "}
              <span className="font-medium text-ink-soft">{producto.encapsulado}</span>
            </div>
          )}

          <div className="mt-3">
            <StockBadge stock={producto.stock} minimo={producto.stock_minimo} />
          </div>

          {valorActual && opcionesValor.length > 1 && (
            <div className="mt-4">
              <SelectorValor opciones={opcionesValor} actual={producto.sku} />
            </div>
          )}

          <div className="mt-5">
            <PanelCompra
              sku={producto.sku}
              nombre={producto.nombre}
              precioVenta={producto.precio_venta}
              escalas={escalas}
              disponible={producto.stock > 0}
              unidad={producto.unidad_de_venta}
              imagen={imagenes[0]?.url ?? categoria?.imagen_placeholder_url ?? null}
            />
          </div>

          {producto.datasheet_url && (
            <a
              href={producto.datasheet_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 rounded-lg border border-line bg-white px-4 py-2.5 text-sm font-medium text-brand-800 transition-colors hover:border-brand-800/40 hover:bg-surface-2"
            >
              <FileText className="h-4 w-4" />
              Ver datasheet (PDF)
            </a>
          )}

          {/* Confianza / logística */}
          <ul className="mt-4 divide-y divide-line overflow-hidden rounded-card bg-paper ring-1 ring-line">
            <InfoRow
              icon={Truck}
              titulo="Envíos a todo el país"
              texto="Coordinamos el envío al interior por WhatsApp."
            />
            <InfoRow
              icon={Store}
              titulo="Tienda física"
              texto="Retira tu pedido directamente en nuestra tienda."
            />
            <InfoRow
              icon={MessageCircle}
              titulo="Pedidos por WhatsApp"
              texto="Cotiza y confirma tu compra en minutos."
            />
          </ul>
        </div>
      </div>

      {/* Descripción */}
      {producto.descripcion && (
        <section className="mt-12">
          <h2 className="mb-3 text-lg font-semibold text-ink">Descripción</h2>
          <p className="max-w-3xl text-[15px] leading-relaxed text-ink-soft">
            {producto.descripcion}
          </p>
        </section>
      )}

      {/* Especificaciones */}
      {specs.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-lg font-semibold text-ink">Especificaciones</h2>
          <div className="overflow-hidden rounded-card ring-1 ring-line">
            <table className="w-full text-sm">
              <tbody>
                {specs.map(([clave, valor], i) => (
                  <tr key={clave} className={i % 2 ? "bg-white" : "bg-surface-2/50"}>
                    <th className="w-1/3 px-4 py-3 text-left font-medium text-muted sm:w-1/4">
                      {etiquetaClave(clave)}
                    </th>
                    <td className="px-4 py-3 font-medium text-ink">{formatoValor(valor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Relacionados */}
      {relacionados.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-lg font-semibold text-ink">Productos relacionados</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
            {relacionados.map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function InfoRow({
  icon: Icon,
  titulo,
  texto,
}: {
  icon: React.ComponentType<{ className?: string }>;
  titulo: string;
  texto: string;
}) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-surface-2 text-brand-700">
        <Icon className="h-5 w-5" />
      </span>
      <div>
        <div className="text-sm font-semibold text-ink">{titulo}</div>
        <div className="text-xs text-muted">{texto}</div>
      </div>
    </li>
  );
}

function formatoValor(v: Especificaciones[string]): string {
  if (typeof v === "boolean") return v ? "Sí" : "No";
  return String(v);
}
