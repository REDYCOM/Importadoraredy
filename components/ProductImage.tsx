import Image from "next/image";
import { clsx } from "@/lib/clsx";

interface Props {
  src: string | null;
  alt: string;
  sizes?: string;
  className?: string;
  priority?: boolean;
}

/** Imagen de producto con respaldo dibujado cuando no hay foto ni placeholder. */
export default function ProductImage({ src, alt, sizes, className, priority }: Props) {
  if (!src) {
    return (
      <div
        className={clsx(
          "flex items-center justify-center bg-surface-2 text-line-strong",
          className,
        )}
        aria-hidden
      >
        <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth={1.4} className="h-1/3 w-1/3">
          <rect x="9" y="9" width="14" height="14" rx="2" />
          <path d="M13 9V5M19 9V5M13 27v-4M19 27v-4M9 13H5M9 19H5M27 13h-4M27 19h-4" />
        </svg>
      </div>
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes ?? "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 240px"}
      priority={priority}
      className={clsx("object-contain", className)}
    />
  );
}
