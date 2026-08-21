function Bloque({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-line/70 ${className}`} />;
}

function TarjetaSkeleton() {
  return (
    <div className="flex flex-col rounded-card bg-paper ring-1 ring-line">
      <div className="aspect-square animate-pulse rounded-t-card bg-surface-2" />
      <div className="space-y-2 p-3">
        <Bloque className="h-3 w-16" />
        <Bloque className="h-4 w-full" />
        <Bloque className="h-4 w-3/4" />
        <Bloque className="mt-3 h-5 w-20" />
      </div>
    </div>
  );
}

export function ListadoSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <Bloque className="mb-4 h-4 w-48" />
      <Bloque className="mb-6 h-8 w-64" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[248px_1fr] lg:gap-8">
        <div className="hidden space-y-4 rounded-card bg-paper p-4 ring-1 ring-line lg:block">
          {Array.from({ length: 5 }).map((_, i) => (
            <Bloque key={i} className="h-8 w-full" />
          ))}
        </div>
        <div>
          <Bloque className="mb-4 h-10 w-full" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <TarjetaSkeleton key={i} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProductoSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <Bloque className="mb-5 h-4 w-56" />
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
        <div className="aspect-square animate-pulse rounded-card bg-surface-2 ring-1 ring-line" />
        <div className="space-y-4">
          <Bloque className="h-4 w-24" />
          <Bloque className="h-8 w-3/4" />
          <Bloque className="h-4 w-1/2" />
          <div className="mt-4 space-y-3 rounded-card bg-paper p-5 ring-1 ring-line">
            <Bloque className="h-9 w-40" />
            <Bloque className="h-24 w-full" />
            <Bloque className="h-11 w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
