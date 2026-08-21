import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SocialWidgets from "@/components/SocialWidgets";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/*
        DIRECTION CONTRACT · seed: brief-pinned (cliente fijó el mundo)
        Catálogo técnico denso; el color es señal (precio/stock/oferta), no decoración.
        Fondo claro, bandas azul→violeta con trazas de circuito (header/footer).
        Geist Sans UI + Geist Mono para SKU/datos. Mobile-first.
      */}
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <SocialWidgets />
    </>
  );
}
