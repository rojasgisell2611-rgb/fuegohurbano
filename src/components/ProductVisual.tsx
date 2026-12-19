import { useState } from 'react';
import { CupSoda, Flame, Pizza, Sandwich, Utensils } from 'lucide-react';

interface ProductVisualProps {
  imageUrl?: string;
  name: string;
  categoryName: string;
  aspectClass?: string;
  className?: string;
}

export function ProductVisual({
  imageUrl,
  name,
  categoryName,
  aspectClass = 'aspect-[4/3]',
  className = '',
}: ProductVisualProps) {
  const [failed, setFailed] = useState(false);

  const showImage = Boolean(imageUrl && !failed);
  const lowerCat = categoryName.toLowerCase();

  const renderFallbackIcon = () => {
    if (lowerCat.includes('bebida')) return <CupSoda className="w-12 h-12 text-yellow-400" />;
    if (lowerCat.includes('hot')) return <Sandwich className="w-12 h-12 text-orange-400" />;
    if (lowerCat.includes('pizza')) return <Pizza className="w-12 h-12 text-red-400" />;
    if (lowerCat.includes('combo') || lowerCat.includes('alita')) return <Flame className="w-12 h-12 text-orange-400" />;
    return <Utensils className="w-12 h-12 text-yellow-400" />;
  };

  return (
    <div className={`relative w-full ${aspectClass} overflow-hidden bg-neutral-900 ${className}`}>
      {showImage ? (
        <img
          src={imageUrl}
          alt={name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-neutral-900 via-neutral-900 to-red-950/80">
          <div className="w-20 h-20 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-3">
            {renderFallbackIcon()}
          </div>
          <span className="font-display text-lg font-semibold text-white tracking-wide line-clamp-1">
            {categoryName}
          </span>
          <span className="text-xs text-zinc-400 mt-1 line-clamp-1">
            Preparación fresca al momento
          </span>
        </div>
      )}
    </div>
  );
}
