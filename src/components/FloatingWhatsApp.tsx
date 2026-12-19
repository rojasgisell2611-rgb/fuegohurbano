import { buildWhatsappUrl } from '../lib/utils';

interface FloatingWhatsAppProps {
  phoneNumber: string;
  brandName: string;
}

export function FloatingWhatsApp({ phoneNumber, brandName }: FloatingWhatsAppProps) {
  const effectivePhone = phoneNumber || '+593969112476';
  const href = buildWhatsappUrl(
    effectivePhone,
    `Hola ${brandName}, vengo desde su página web y deseo realizar un pedido.`
  );

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Contactar por WhatsApp al ${effectivePhone}`}
      title={`WhatsApp: ${effectivePhone}`}
      className="fixed bottom-5 right-5 z-50 inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#25D366] text-white shadow-lg shadow-black/25 hover:bg-[#1ebe5a] hover:scale-105 active:scale-95 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950"
    >
      <svg
        viewBox="0 0 32 32"
        className="w-7 h-7 fill-current"
        aria-hidden="true"
      >
        <path d="M16.004 3.2c-7.07 0-12.8 5.73-12.8 12.8 0 2.256.588 4.46 1.706 6.404L3.2 28.8l6.58-1.724a12.74 12.74 0 0 0 6.224 1.604h.005c7.068 0 12.795-5.732 12.795-12.8 0-3.42-1.333-6.635-3.75-9.054A12.716 12.716 0 0 0 16.004 3.2Zm0 23.332h-.004a10.6 10.6 0 0 1-5.402-1.477l-.388-.23-3.904 1.023 1.042-3.806-.252-.392a10.61 10.61 0 0 1-1.63-5.65c0-5.862 4.77-10.632 10.638-10.632 2.84 0 5.51 1.107 7.518 3.116a10.563 10.563 0 0 1 3.114 7.522c0 5.863-4.77 10.526-10.732 10.526Zm5.833-7.96c-.32-.16-1.89-.934-2.183-1.04-.293-.107-.507-.16-.72.16-.213.32-.826 1.04-1.013 1.253-.186.213-.373.24-.693.08-.32-.16-1.35-.498-2.573-1.588-.95-.847-1.592-1.893-1.778-2.213-.187-.32-.02-.493.14-.652.144-.143.32-.373.48-.56.16-.186.213-.32.32-.533.106-.213.053-.4-.027-.56-.08-.16-.72-1.733-.986-2.373-.26-.623-.523-.538-.72-.548l-.613-.01c-.213 0-.56.08-.853.4-.293.32-1.12 1.093-1.12 2.666 0 1.573 1.147 3.093 1.307 3.306.16.213 2.256 3.445 5.466 4.83.763.33 1.36.526 1.824.674.766.244 1.464.21 2.015.127.615-.092 1.89-.773 2.157-1.52.266-.747.266-1.387.186-1.52-.08-.133-.293-.213-.613-.373Z" />
      </svg>
    </a>
  );
}
