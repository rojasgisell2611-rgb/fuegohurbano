import { useMemo, useState } from 'react';
import { Minus, Plus, Search, SlidersHorizontal } from 'lucide-react';
import { Category, Product, ProductExtra } from '../types';
import { formatUSD } from '../lib/utils';
import { ProductVisual } from '../components/ProductVisual';

interface ProductsPageProps {
  categories: Category[];
  products: Product[];
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, quantity: number, extras: ProductExtra[]) => void;
}

export function ProductsPage({
  categories,
  products,
  onSelectProduct,
  onAddToCart,
}: ProductsPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  const activeCategories = useMemo(
    () => categories.filter((c) => c.active).sort((a, b) => a.order - b.order),
    [categories]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCat =
        selectedCategory === 'todas' ||
        p.categoryId === selectedCategory ||
        p.categoryName.toLowerCase() === selectedCategory.toLowerCase();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  const getQty = (id: string) => quantities[id] || 1;
  const adjustQty = (id: string, delta: number) => {
    setQuantities((prev) => ({
      ...prev,
      [id]: Math.min(20, Math.max(1, (prev[id] || 1) + delta)),
    }));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div>
          <p className="text-sm font-semibold text-orange-600 mb-1">Catálogo interactivo · USD</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase text-neutral-950 tracking-tight">
            Nuestro menú
          </h1>
          <p className="text-sm text-zinc-600 mt-2 max-w-xl">
            Elige tus favoritos, agrega ingredientes adicionales y arma tu pedido para entrega a domicilio o retiro en local.
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar hamburguesa, pizza, alitas..."
            aria-label="Buscar productos"
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-zinc-300 rounded-lg focus:border-red-600 focus:outline-none min-h-[44px]"
          />
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div
        className="flex items-center gap-2 overflow-x-auto pb-3 mb-8 border-b border-zinc-200"
        role="tablist"
        aria-label="Filtrar por categoría"
      >
        <button
          type="button"
          role="tab"
          aria-selected={selectedCategory === 'todas'}
          onClick={() => setSelectedCategory('todas')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[40px] ${
            selectedCategory === 'todas'
              ? 'bg-neutral-950 text-yellow-400'
              : 'bg-white border border-zinc-200 text-zinc-700 hover:border-neutral-400'
          }`}
        >
          Todas
        </button>
        {activeCategories.map((cat) => {
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[40px] ${
                active
                  ? 'bg-red-600 text-white'
                  : 'bg-white border border-zinc-200 text-zinc-700 hover:border-neutral-400'
              }`}
            >
              {cat.name}
            </button>
          );
        })}
      </div>

      {/* Count line */}
      <p className="text-xs font-medium text-zinc-500 mb-6 tabular-nums">
        Mostrando {filteredProducts.length}{' '}
        {filteredProducts.length === 1 ? 'producto' : 'productos'}
      </p>

      {/* Grid */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-xl p-12 text-center space-y-3">
          <h2 className="font-display text-2xl font-bold text-neutral-950">
            No encontramos productos
          </h2>
          <p className="text-sm text-zinc-600">
            Prueba con otra búsqueda o selecciona otra categoría del menú.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('todas');
              setSearchQuery('');
            }}
            className="mt-2 px-5 py-2.5 rounded-lg bg-neutral-950 text-white text-sm font-semibold hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            Mostrar todo el menú
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filteredProducts.map((product) => {
            const qty = getQty(product.id);
            const hasExtras = Boolean(product.extras && product.extras.length > 0);
            return (
              <article
                key={product.id}
                className="group bg-white rounded-xl border border-zinc-200 overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={() => onSelectProduct(product)}
                  className="block text-left cursor-pointer"
                  aria-label={`Ver detalles de ${product.name}`}
                >
                  <ProductVisual
                    imageUrl={product.imageUrl}
                    name={product.name}
                    categoryName={product.categoryName}
                  />
                </button>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center gap-2 text-xs text-zinc-500">
                    <span>{product.categoryName}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        product.available
                          ? 'text-emerald-700 font-semibold'
                          : 'text-red-600 font-semibold'
                      }
                    >
                      {product.available ? 'Disponible' : 'Agotado'}
                    </span>
                    {product.promoLabel && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-orange-600 font-semibold">{product.promoLabel}</span>
                      </>
                    )}
                  </div>

                  <div className="flex items-baseline justify-between gap-3 mt-1.5">
                    <h2 className="font-display text-2xl font-bold text-neutral-950 leading-tight">
                      {product.name}
                    </h2>
                    <span className="text-lg font-bold text-red-600 tabular-nums shrink-0">
                      {formatUSD(product.price)}
                    </span>
                  </div>

                  <p className="text-sm text-zinc-600 mt-2 leading-relaxed flex-1">
                    {product.description}
                  </p>

                  {hasExtras && (
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-orange-700 hover:text-orange-800 transition-colors cursor-pointer self-start"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      Personalizar extras (+{(product.extras || []).length} opciones)
                    </button>
                  )}

                  <div className="mt-4 pt-4 border-t border-zinc-100 flex items-center gap-2.5">
                    <div className="inline-flex items-center rounded-lg border border-zinc-300 bg-zinc-50 shrink-0">
                      <button
                        type="button"
                        onClick={() => adjustQty(product.id, -1)}
                        aria-label={`Disminuir cantidad de ${product.name}`}
                        className="w-9 h-10 flex items-center justify-center text-zinc-700 hover:text-neutral-950 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-7 text-center text-xs font-bold tabular-nums">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => adjustQty(product.id, 1)}
                        aria-label={`Aumentar cantidad de ${product.name}`}
                        className="w-9 h-10 flex items-center justify-center text-zinc-700 hover:text-neutral-950 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={!product.available}
                      onClick={() => {
                        onAddToCart(product, qty, []);
                        setQuantities((prev) => ({ ...prev, [product.id]: 1 }));
                      }}
                      className="flex-1 py-2.5 px-3 rounded-lg bg-red-600 hover:bg-red-700 disabled:bg-zinc-200 disabled:text-zinc-500 text-white text-sm font-semibold transition-colors cursor-pointer min-h-[42px] whitespace-nowrap"
                    >
                      {product.available ? 'Agregar' : 'Agotado'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
