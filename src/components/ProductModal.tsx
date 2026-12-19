import { useEffect, useState } from 'react';
import { Minus, Plus, X, Check } from 'lucide-react';
import { Product, ProductExtra } from '../types';
import { formatUSD } from '../lib/utils';
import { ProductVisual } from './ProductVisual';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number, extras: ProductExtra[]) => void;
}

export function ProductModal({ product, onClose, onAddToCart }: ProductModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [selectedExtraIds, setSelectedExtraIds] = useState<string[]>([]);

  useEffect(() => {
    setQuantity(1);
    setSelectedExtraIds([]);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const extrasList = product.extras || [];
  const selectedExtras = extrasList.filter((ex) => selectedExtraIds.includes(ex.id));
  const extrasTotal = selectedExtras.reduce((sum, ex) => sum + ex.price, 0);
  const unitPrice = product.price + extrasTotal;
  const lineTotal = unitPrice * quantity;

  const toggleExtra = (id: string) => {
    setSelectedExtraIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleConfirm = () => {
    if (!product.available) return;
    onAddToCart(product, quantity, selectedExtras);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white rounded-2xl overflow-hidden shadow-2xl max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative">
          <ProductVisual
            imageUrl={product.imageUrl}
            name={product.name}
            categoryName={product.categoryName}
            aspectClass="aspect-[16/10]"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle del producto"
            className="absolute top-3 right-3 w-10 h-10 rounded-full bg-neutral-950/80 text-white hover:bg-neutral-950 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-zinc-500 mb-1">
              <span>{product.categoryName}</span>
              {product.prepTime && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{product.prepTime}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className={product.available ? 'text-emerald-700 font-semibold' : 'text-red-600 font-semibold'}>
                {product.available ? 'Disponible' : 'Agotado'}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="product-modal-title" className="font-display text-3xl font-bold text-neutral-950">
                {product.name}
              </h2>
              <span className="text-xl font-bold text-red-600 tabular-nums shrink-0">
                {formatUSD(product.price)}
              </span>
            </div>
            <p className="text-sm text-zinc-600 leading-relaxed mt-2">
              {product.description}
            </p>
          </div>

          {extrasList.length > 0 && (
            <div className="pt-4 border-t border-zinc-200">
              <h3 className="font-display text-lg font-semibold text-neutral-950 mb-3">
                Ingredientes adicionales (opcional)
              </h3>
              <div className="space-y-2">
                {extrasList.map((extra) => {
                  const active = selectedExtraIds.includes(extra.id);
                  return (
                    <button
                      key={extra.id}
                      type="button"
                      onClick={() => toggleExtra(extra.id)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg border text-sm transition-colors cursor-pointer min-h-[44px] ${
                        active
                          ? 'border-red-600 bg-red-50 text-neutral-950'
                          : 'border-zinc-200 hover:border-zinc-300 text-zinc-800'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 font-medium">
                        <span
                          className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${
                            active ? 'bg-red-600 border-red-600 text-white' : 'border-zinc-300 bg-white'
                          }`}
                        >
                          {active && <Check className="w-3.5 h-3.5" />}
                        </span>
                        {extra.name}
                      </span>
                      <span className="tabular-nums text-zinc-600 font-semibold">
                        {extra.price > 0 ? `+${formatUSD(extra.price)}` : 'Gratis'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-zinc-50 border-t border-zinc-200 flex items-center justify-between gap-4">
          <div className="inline-flex items-center rounded-lg border border-zinc-300 bg-white">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="Reducir cantidad"
              className="w-10 h-10 flex items-center justify-center text-zinc-700 hover:text-neutral-950 cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-9 text-center font-semibold tabular-nums text-sm">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(20, q + 1))}
              aria-label="Aumentar cantidad"
              className="w-10 h-10 flex items-center justify-center text-zinc-700 hover:text-neutral-950 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            disabled={!product.available}
            onClick={handleConfirm}
            className="flex-1 py-2.5 px-5 rounded-lg bg-red-600 hover:bg-red-700 disabled:bg-zinc-300 disabled:text-zinc-500 text-white text-sm font-semibold transition-colors cursor-pointer min-h-[44px] flex items-center justify-center gap-2"
          >
            <span>{product.available ? 'Agregar al carrito' : 'No disponible'}</span>
            {product.available && <span className="tabular-nums">· {formatUSD(lineTotal)}</span>}
          </button>
        </div>
      </div>
    </div>
  );
}
