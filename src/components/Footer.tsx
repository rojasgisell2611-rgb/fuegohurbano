import { Flame, Instagram, Facebook, Share2 } from 'lucide-react';
import { BusinessSettings, PageId } from '../types';
import { buildWhatsappUrl, isValidHttpUrl } from '../lib/utils';

interface FooterProps {
  settings: BusinessSettings;
  onNavigate: (page: PageId) => void;
}

export function Footer({ settings, onNavigate }: FooterProps) {
  const year = new Date().getFullYear();
  const waHref = buildWhatsappUrl(
    settings.whatsappNumber,
    `Hola ${settings.brandName}, me gustaría hacer una consulta sobre su menú.`
  );

  const safeIg = settings.instagramUrl && isValidHttpUrl(settings.instagramUrl) ? settings.instagramUrl : 'https://instagram.com';
  const safeFb = settings.facebookUrl && isValidHttpUrl(settings.facebookUrl) ? settings.facebookUrl : 'https://facebook.com';
  const safeTt = settings.tiktokUrl && isValidHttpUrl(settings.tiktokUrl) ? settings.tiktokUrl : 'https://tiktok.com';

  return (
    <footer className="bg-neutral-950 text-zinc-300 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand summary */}
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2.5 text-white">
              <span className="w-8 h-8 rounded-md bg-red-600 flex items-center justify-center shrink-0">
                <Flame className="w-4 h-4 text-yellow-300" aria-hidden="true" />
              </span>
              <span className="font-display text-xl font-bold uppercase tracking-wide">
                {settings.brandName}
              </span>
            </div>
            <p className="text-sm text-zinc-400 leading-relaxed max-w-xs">
              {settings.tagline}
            </p>
            <div className="flex items-center gap-3 pt-1">
              <a
                href={safeIg}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-10 h-10 rounded-lg border border-white/15 flex items-center justify-center text-zinc-300 hover:text-yellow-400 hover:border-yellow-400/50 transition-colors"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href={safeFb}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="w-10 h-10 rounded-lg border border-white/15 flex items-center justify-center text-zinc-300 hover:text-yellow-400 hover:border-yellow-400/50 transition-colors"
              >
                <Facebook className="w-4 h-4" />
              </a>
              <a
                href={safeTt}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok"
                className="w-10 h-10 rounded-lg border border-white/15 flex items-center justify-center text-zinc-300 hover:text-yellow-400 hover:border-yellow-400/50 transition-colors"
              >
                <Share2 className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Navigation */}
          <div>
            <h3 className="font-display text-lg font-semibold text-white tracking-wide mb-4">
              Navegación
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button type="button" onClick={() => onNavigate('inicio')} className="hover:text-yellow-400 transition-colors cursor-pointer">
                  Inicio
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('productos')} className="hover:text-yellow-400 transition-colors cursor-pointer">
                  Menú y productos
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('nosotros')} className="hover:text-yellow-400 transition-colors cursor-pointer">
                  Quiénes somos
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('contacto')} className="hover:text-yellow-400 transition-colors cursor-pointer">
                  Contacto y ubicación
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('admin')} className="hover:text-yellow-400 transition-colors cursor-pointer">
                  Panel administrativo
                </button>
              </li>
            </ul>
          </div>

          {/* Schedule */}
          <div>
            <h3 className="font-display text-lg font-semibold text-white tracking-wide mb-4">
              Horarios de atención
            </h3>
            <p className="text-sm text-zinc-300 leading-relaxed mb-3">
              {settings.schedule}
            </p>
            <p className="text-xs text-zinc-400">
              Entrega a domicilio y retiro en local disponibles todos los días de servicio. Precios expresados en USD.
            </p>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-display text-lg font-semibold text-white tracking-wide mb-4">
              Atención directa
            </h3>
            <ul className="space-y-2.5 text-sm text-zinc-300">
              <li>{settings.address}</li>
              <li>{settings.city}</li>
              <li className="tabular-nums">{settings.phone}</li>
              <li>{settings.email}</li>
              <li className="pt-1">
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center font-semibold text-yellow-400 hover:text-yellow-300 transition-colors underline underline-offset-4"
                >
                  Escribir por WhatsApp
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-500">
          <p>
            © {year} {settings.brandName}. Todos los derechos reservados.
          </p>
          <p>
            Datos iniciales de demostración editables desde el panel administrativo.
          </p>
        </div>
      </div>
    </footer>
  );
}
