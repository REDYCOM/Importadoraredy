import Link from "next/link";
import Image from "next/image";
import { clsx } from "@/lib/clsx";

interface Props {
  className?: string;
  imgClassName?: string;
  priority?: boolean;
}

/** Logo transparente (PNG RGBA) directo sobre las bandas oscuras, con una sombra
 *  sutil que lo despega del fondo sin agregarle recuadro. */
export default function Logo({
  className = "",
  imgClassName = "h-14 w-auto sm:h-[68px]",
  priority = false,
}: Props) {
  return (
    <Link
      href="/"
      aria-label="ImportadoraREDY, inicio"
      className={clsx(
        "inline-flex items-center transition-transform duration-300 hover:scale-[1.03]",
        className,
      )}
    >
      <Image
        src="/logo.png"
        alt="ImportadoraREDY"
        width={1672}
        height={850}
        priority={priority}
        unoptimized
        className={clsx(
          "w-auto object-contain [filter:drop-shadow(0_1px_4px_rgba(0,0,0,0.4))]",
          imgClassName,
        )}
      />
    </Link>
  );
}
