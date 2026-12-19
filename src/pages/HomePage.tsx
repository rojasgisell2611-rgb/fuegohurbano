import { useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Copy,
  Flame,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { BusinessSettings, PageId, Product, ProductExtra, Promotion } from '../types';
import { DEMO_TESTIMONIALS, IMAGES } from '../data/demoData';
import { buildWhatsappUrl, formatUSD } from '../lib/utils';
import { ProductVisual } from '../components/ProductVisual';

interface HomePageProps {
  settings: BusinessSettings;
  products: Product[];
  promotions: Promotion[];
  onNavigate: (page: PageId) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product, qty: number, extras: ProductExtra[]) => void;
}

export function HomePage({
  settings,
  products,
  promotions,
  onNavigate,
  onSelectProduct,
  onQuickAdd,
}: HomePageProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const featuredProducts = products.filter((p) => p.featured && p.available).slice(0, 6);
  const promoProducts = products.filter((p) => p.isPromo && p.available).slice(0, 2);
  const activePromos = promotions.filter((p) => p.active);

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      setCopiedCode(code);
    }
  };

  const waHref = buildWhatsappUrl(
    settings.whatsappNumber,
    `Hola ${settings.brandName}, quiero realizar un pedido rápido.`
  );

  return (
    <div>
      {/* Hero Banner */}
      <section className="relative bg-neutral-950 text-white overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={IMAGES.hero}
            alt="Hamburguesa smash, papas doradas, alitas y pizza artesanal"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-85"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-neutral-950/95 via-neutral-950/75 to-neutral-950/25"
            aria-hidden="true"
          />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-32">
          <div className="max-w-2xl space-y-6">
            <p className="text-sm font-semibold text-yellow-400 tracking-wide">
              {settings.city} · Precios en dólares (USD)
            </p>
            <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-bold uppercase tracking-tight leading-[1.02] text-balance">
              Fuego real en cada bocado
            </h1>
            <p className="text-base sm:text-lg text-zinc-200 leading-relaxed max-w-xl">
              {settings.tagline} Hamburguesas smash, pizzas a la brasa, alitas glaseadas, hot dogs y salchipapas recién preparadas.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('productos')}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg bg-red-600 hover:bg-red-700 active:scale-[0.98] text-white text-sm font-semibold transition-all cursor-pointer min-h-[48px]"
              >
                <span>Ver menú</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg bg-white text-neutral-950 hover:bg-yellow-400 text-sm font-semibold transition-colors min-h-[48px]"
              >
                Realizar pedido
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Strip */}
      <section className="bg-white border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 sm:grid-cols-3 gap-8">
          <div className="flex items-start gap-4">
            <span className="w-11 h-11 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-neutral-950 uppercase tracking-wide">
                Entrega rápida
              </h2>
              <p className="text-sm text-zinc-600 mt-1">
                Empaques térmicos para que tu pedido llegue caliente. Envío gratis desde {formatUSD(settings.freeDeliveryThreshold)}.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <span className="w-11 h-11 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-neutral-950 uppercase tracking-wide">
                Preparado al instante
              </h2>
              <p className="text-sm text-zinc-600 mt-1">
                Carne fresca sellada en plancha, papas crocantes y salsas de la casa sin recalentados.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <span className="w-11 h-11 rounded-lg bg-zinc-100 text-neutral-900 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-neutral-950 uppercase tracking-wide">
                Higiene y calidad
              </h2>
              <p className="text-sm text-zinc-600 mt-1">
                Procesos limpios, ingredientes seleccionados cada día y atención directa vía WhatsApp.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-sm font-semibold text-orange-600 mb-1">Favoritos de la casa</p>
            <h2 className="font-display text-4xl sm:text-5xl font-bold uppercase text-neutral-950 tracking-tight">
              Productos destacados
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('productos')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-600 hover:text-red-700 transition-colors cursor-pointer self-start sm:self-auto"
          >
            <span>Explorar menú completo</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {featuredProducts.map((product) => (
            <article
              key={product.id}
              className="group bg-white rounded-xl border border-zinc-200 overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <button
                type="button"
                onClick={() => onSelectProduct(product)}
                className="block text-left cursor-pointer"
                aria-label={`Personalizar ${product.name}`}
              >
                <ProductVisual
                  imageUrl={product.imageUrl}
                  name={product.name}
                  categoryName={product.categoryName}
                />
              </button>
              <div className="p-5 flex-1 flex flex-col">
                <p className="text-xs font-medium text-zinc-500">
                  {product.categoryName}
                  {product.prepTime ? ` · ${product.prepTime}` : ''}
                  {product.promoLabel ? ` · ${product.promoLabel}` : ''}
                </p>
                <div className="flex items-baseline justify-between gap-3 mt-1.5">
                  <h3 className="font-display text-2xl font-bold text-neutral-950 leading-tight">
                    {product.name}
                  </h3>
                  <span className="text-lg font-bold text-red-600 tabular-nums shrink-0">
                    {formatUSD(product.price)}
                  </span>
                </div>
                <p className="text-sm text-zinc-600 mt-2 line-clamp-2 flex-1">
                  {product.description}
                </p>
                <div className="mt-5 flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onQuickAdd(product, 1, [])}
                    className="flex-1 py-2.5 px-4 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer min-h-[42px]"
                  >
                    Agregar al carrito
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="py-2.5 px-3.5 rounded-lg border border-zinc-300 hover:border-neutral-950 text-neutral-900 text-sm font-medium transition-colors cursor-pointer min-h-[42px]"
                  >
                    Extras
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Promos & Combos */}
      <section className="bg-neutral-950 text-white py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-sm font-semibold text-yellow-400 mb-1">Ahorra en cada pedido</p>
            <h2 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-tight">
              Promociones y combos especiales
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {promoProducts.map((combo) => (
              <div
                key={combo.id}
                className="group bg-neutral-900 border border-white/10 rounded-xl overflow-hidden grid grid-cols-1 sm:grid-cols-5 items-stretch"
              >
                <div className="sm:col-span-2">
                  <ProductVisual
                    imageUrl={combo.imageUrl}
                    name={combo.name}
                    categoryName={combo.categoryName}
                    aspectClass="aspect-[4/3] sm:aspect-auto sm:h-full"
                  />
                </div>
                <div className="sm:col-span-3 p-6 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-yellow-400">
                      {combo.promoLabel || 'Combo especial'} · {combo.prepTime || '15–20 min'}
                    </p>
                    <h3 className="font-display text-2xl font-bold mt-1">{combo.name}</h3>
                    <p className="text-sm text-zinc-300 mt-2 leading-relaxed">
                      {combo.description}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-4 pt-2 border-t border-white/10">
                    <span className="text-2xl font-bold text-yellow-400 tabular-nums">
                      {formatUSD(combo.price)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onQuickAdd(combo, 1, [])}
                      className="px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer min-h-[42px]"
                    >
                      Pedir combo
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {activePromos.length > 0 && (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
              {activePromos.map((promo) => (
                <div
                  key={promo.id}
                  className="bg-white/5 border border-white/10 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-xs text-orange-400 font-semibold">
                      {promo.discountPercent}% de descuento · Mínimo {formatUSD(promo.minSubtotal)}
                    </p>
                    <h3 className="font-display text-xl font-bold mt-0.5">{promo.title}</h3>
                    <p className="text-sm text-zinc-400 mt-1">{promo.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(promo.code)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-yellow-400 hover:bg-yellow-300 text-neutral-950 font-bold text-sm tabular-nums transition-colors cursor-pointer shrink-0 min-h-[42px]"
                  >
                    {copiedCode === promo.code ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <span>{promo.code}</span>
                        <Copy className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Testimonials & Hours */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-16">
        <div>
          <div className="max-w-xl mb-10">
            <p className="text-sm font-semibold text-orange-600 mb-1">Opiniones reales</p>
            <h2 className="font-display text-4xl font-bold uppercase text-neutral-950 tracking-tight">
              Lo que dicen nuestros clientes
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {DEMO_TESTIMONIALS.map((item) => (
              <figure
                key={item.id}
                className="bg-white border border-zinc-200 rounded-xl p-6 flex flex-col justify-between gap-4"
              >
                <blockquote className="text-sm text-zinc-700 leading-relaxed">
                  “{item.quote}”
                </blockquote>
                <figcaption className="pt-4 border-t border-zinc-100">
                  <p className="font-semibold text-sm text-neutral-950">{item.name}</p>
                  <p className="text-xs text-zinc-500">
                    {item.role} · {item.city}
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>

        {/* Hours Banner */}
        <div className="bg-zinc-100 border border-zinc-200 rounded-2xl p-8 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <span className="w-12 h-12 rounded-xl bg-neutral-950 text-yellow-400 flex items-center justify-center shrink-0">
              <Clock className="w-6 h-6" />
            </span>
            <div>
              <h2 className="font-display text-3xl font-bold uppercase text-neutral-950">
                Horarios de atención
              </h2>
              <p className="text-sm sm:text-base text-zinc-700 mt-1">{settings.schedule}</p>
              <p className="text-xs text-zinc-500 mt-1">
                {settings.address} · {settings.city}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('contacto')}
              className="px-5 py-3 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white text-sm font-semibold transition-colors cursor-pointer min-h-[44px]"
            >
              Ver ubicación
            </button>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-3 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors min-h-[44px] inline-flex items-center"
            >
              Pedir por WhatsApp
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
