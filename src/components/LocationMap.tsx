import { useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
} from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin } from 'lucide-react';
import { BusinessSettings } from '../types';

interface LocationMapProps {
  settings: BusinessSettings;
}

export function LocationMap({ settings }: LocationMapProps) {
  const [infoOpen, setInfoOpen] = useState(true);
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const center = { lat: Number(settings.lat) || -0.180653, lng: Number(settings.lng) || -78.467834 };
  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${center.lat},${center.lng}`)}`;

  if (!apiKey) {
    return (
      <div className="w-full h-[360px] rounded-xl border border-zinc-200 bg-zinc-100 flex flex-col items-center justify-center p-6 text-center">
        <MapPin className="w-10 h-10 text-red-600 mb-3" />
        <h3 className="font-display text-xl font-bold text-neutral-950">
          Mapa de ubicación
        </h3>
        <p className="text-sm text-zinc-600 mt-1 max-w-sm">
          {settings.address} · {settings.city}. Configura <code className="text-xs bg-zinc-200 px-1.5 py-0.5 rounded">VITE_GOOGLE_MAPS_API_KEY</code> para habilitar el mapa interactivo.
        </p>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 transition-colors"
        >
          Abrir en Google Maps
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="w-full h-[380px] rounded-xl overflow-hidden border border-zinc-200 shadow-sm">
        <APIProvider apiKey={apiKey} language="es" region="EC">
          <GoogleMap
            mapId="DEMO_MAP_ID"
            defaultCenter={center}
            defaultZoom={15}
            gestureHandling="cooperative"
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            className="w-full h-full"
          >
            <AdvancedMarker
              position={center}
              title={settings.brandName}
              onClick={() => setInfoOpen(true)}
            >
              <Pin background="#dc2626" borderColor="#991b1b" glyphColor="#facc15" />
            </AdvancedMarker>
            {infoOpen && (
              <InfoWindow
                position={center}
                onCloseClick={() => setInfoOpen(false)}
              >
                <div className="p-1 text-neutral-950 max-w-[220px]">
                  <p className="font-bold text-sm">{settings.brandName}</p>
                  <p className="text-xs text-zinc-600 mt-0.5">{settings.address}</p>
                  <a
                    href={directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-xs font-semibold text-red-600 underline mt-1.5"
                  >
                    Cómo llegar
                  </a>
                </div>
              </InfoWindow>
            )}
          </GoogleMap>
        </APIProvider>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
        <span>Coordenadas de demostración editables en el panel administrativo.</span>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-neutral-900 hover:text-red-600 transition-colors"
        >
          Ver ruta en Google Maps
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
}
