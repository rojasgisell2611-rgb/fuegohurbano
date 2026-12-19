import { useState } from 'react';
import { Flame, Menu, ShoppingBag, X } from 'lucide-react';
import { BusinessSettings, PageId } from '../types';

interface HeaderProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  cartCount: number;
  onOpenCart: () => void;
  settings: BusinessSettings;
}

const NAV_ITEMS: { id: PageId; label: string }[] = [
  { id: 'inicio', label: 'Inicio' },
  { id: 'productos', label: 'Productos' },
  { id: 'nosotros', label: 'Quiénes somos' },
  { id: 'contacto', label: 'Contacto' },
  { id: 'admin', label: 'Admin' },
];

export function Header({ activePage, onNavigate, cartCount, onOpenCart, settings }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const handleNav = (id: PageId) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-neutral-950/95 backdrop-blur-md border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand mark (single-line) */}
        <button
          type="button"
          onClick={() => handleNav('inicio')}
          className="inline-flex items-center gap-2.5 text-white whitespace-nowrap shrink-0 cursor-pointer group"
          aria-label={`Ir al inicio de ${settings.brandName}`}
        >
          {settings.logoUrl && !logoError ? (
            <img
              src={settings.logoUrl}
              alt={settings.brandName}
              referrerPolicy="no-referrer"
              onError={() => setLogoError(true)}
              className="w-8 h-8 rounded-md object-cover shrink-0"
            />
          ) : (
            <span className="w-8 h-8 rounded-md bg-red-600 flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
              <Flame className="w-4 h-4 text-yellow-300" aria-hidden="true" />
            </span>
          )}
          <span className="font-display text-xl font-bold tracking-wide uppercase">
            {settings.brandName}
          </span>
        </button>

        {/* Zone 2: Primary navigation links (single-line text) */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Navegación principal">
          {NAV_ITEMS.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive ? 'text-yellow-400' : 'text-zinc-300 hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    className="absolute left-0 right-0 -bottom-[19px] h-0.5 bg-red-600"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action (Cart) */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 active:scale-[0.98] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer min-h-[40px]"
            aria-label={`Abrir carrito con ${cartCount} productos`}
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>Carrito</span>
            {cartCount > 0 && (
              <span className="tabular-nums text-yellow-300 font-bold">
                · {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-zinc-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          className="md:hidden border-t border-white/10 bg-neutral-950 px-4 py-3 space-y-1"
          aria-label="Navegación móvil"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full text-left px-3 py-3 rounded-lg text-base font-medium transition-colors cursor-pointer min-h-[44px] ${
                  isActive
                    ? 'bg-red-600/15 text-yellow-400'
                    : 'text-zinc-200 hover:bg-white/5 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
