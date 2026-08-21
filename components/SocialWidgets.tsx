"use client";

import { useConfig } from "./ConfigProvider";
import WhatsappIcon from "./WhatsappIcon";

interface Red {
  nombre: string;
  href: string;
  bg: string;
  icono: React.ReactNode;
}

export default function SocialWidgets() {
  const { whatsapp, facebook_url, tiktok_url } = useConfig();
  const numero = (whatsapp ?? "").replace(/\D/g, "");

  const redes: Red[] = [];
  if (numero.length >= 8) {
    redes.push({
      nombre: "WhatsApp",
      href: `https://wa.me/${numero}?text=${encodeURIComponent("Hola, quiero consultar por un componente.")}`,
      bg: "#25D366",
      icono: <WhatsappIcon className="h-6 w-6" />,
    });
  }
  if (facebook_url) {
    redes.push({ nombre: "Facebook", href: facebook_url, bg: "#1877F2", icono: <FacebookIcon /> });
  }
  if (tiktok_url) {
    redes.push({ nombre: "TikTok", href: tiktok_url, bg: "#010101", icono: <TikTokIcon /> });
  }

  if (redes.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col gap-2.5 sm:bottom-6 sm:right-6">
      {redes.map((r) => (
        <a
          key={r.nombre}
          href={r.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={r.nombre}
          className="group flex h-12 items-center overflow-hidden rounded-full text-white shadow-pop ring-1 ring-black/5 transition-[width,transform] duration-300 hover:scale-105"
          style={{ backgroundColor: r.bg, width: "3rem" }}
          onMouseEnter={(e) => (e.currentTarget.style.width = "10.5rem")}
          onMouseLeave={(e) => (e.currentTarget.style.width = "3rem")}
        >
          <span className="grid h-12 w-12 shrink-0 place-items-center">{r.icono}</span>
          <span className="whitespace-nowrap pr-4 text-sm font-semibold opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            {r.nombre}
          </span>
        </a>
      ))}
    </div>
  );
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
      <path d="M14 8.5V7c0-.7.5-1 1-1h1.5V3.5H14c-2 0-3.2 1.3-3.2 3.3v1.7H9V11h1.8v9.5H14V11h2.1l.4-2.5H14z" />
    </svg>
  );
}

function TikTokIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
      <path d="M16.5 3c.3 2 1.5 3.6 3.5 3.9v2.6c-1.2.1-2.4-.2-3.5-.8v5.9c0 3-2.2 5.4-5.2 5.4A5.2 5.2 0 0 1 6 14.9c0-2.9 2.3-5.2 5.2-5.2.3 0 .6 0 .9.1v2.7a2.5 2.5 0 0 0-1-.2 2.5 2.5 0 1 0 2.5 2.5V3h2.9z" />
    </svg>
  );
}
