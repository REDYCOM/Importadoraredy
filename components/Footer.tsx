import Link from "next/link";
import { getArbolCategorias } from "@/lib/queries";
import Logo from "./Logo";
import { MapPin, MessageCircle } from "lucide-react";

export default async function Footer() {
  let arbol = [] as Awaited<ReturnType<typeof getArbolCategorias>>;
  try {
    arbol = await getArbolCategorias();
  } catch {
    arbol = [];
  }

  return (
    <footer className="circuit-band circuit-traces mt-16 text-white/80">
      <div className="mx-auto w-full max-w-[1400px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-1">
            <Logo imgClassName="h-14 w-auto" />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/70">
              Importación y venta de componentes electrónicos en Bolivia. Busca por número
              de parte y cotiza en minutos.
            </p>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-cyan-400">
              Categorías
            </h3>
            <ul className="space-y-2 text-sm">
              {arbol.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/categoria/${p.slug}`}
                    className="text-white/70 transition-colors hover:text-white"
                  >
                    {p.nombre}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-cyan-400">
              Comprar
            </h3>
            <ul className="space-y-2 text-sm text-white/70">
              <li className="flex items-start gap-2">
                <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                Pedidos por WhatsApp
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                Bolivia · precios en Bs (IVA incluido)
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-cyan-400">
              Ayuda
            </h3>
            <ul className="space-y-2 text-sm text-white/70">
              <li>Cómo comprar</li>
              <li>Envíos</li>
              <li>Contacto</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-white/10 pt-6 text-xs text-white/50">
          © {new Date().getFullYear()} ImportadoraREDY. Todos los precios en bolivianos e
          incluyen IVA.
        </div>
      </div>
    </footer>
  );
}
