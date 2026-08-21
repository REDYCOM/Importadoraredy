import { getArbolCategorias } from "@/lib/queries";
import Logo from "./Logo";
import SearchBar from "./SearchBar";
import CartButton from "./CartButton";
import CategoryBar from "./CategoryBar";

export default async function Header() {
  let arbol = [] as Awaited<ReturnType<typeof getArbolCategorias>>;
  try {
    arbol = await getArbolCategorias();
  } catch {
    arbol = [];
  }

  return (
    <header className="circuit-band circuit-traces sticky top-0 z-40 text-white">
      <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-4 py-3">
          <Logo className="shrink-0" priority />
          <div className="hidden flex-1 justify-center lg:flex">
            <div className="w-full max-w-2xl">
              <SearchBar arbol={arbol} />
            </div>
          </div>
          <div className="ml-auto shrink-0 lg:ml-0">
            <CartButton />
          </div>
        </div>
        <div className="pb-3 lg:hidden">
          <SearchBar arbol={arbol} />
        </div>
      </div>
      <CategoryBar arbol={arbol} />
    </header>
  );
}
