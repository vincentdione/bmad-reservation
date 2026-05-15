'use client';

import Link from 'next/link';
import { Card } from '@/components/ui/Card';
import { StarIcon, ShareIcon } from '@/components/ui/Icons';
import { FavoriteButton } from '@/components/properties/FavoriteButton';
import type { Property } from '@/types';

interface PropertyCardProps {
  property: Property;
}

export function PropertyCard({ property }: PropertyCardProps) {
  if (!property || typeof property !== 'object') {
    return null;
  }

  const media = Array.isArray(property.media) ? property.media : [];
  const cover = media.find((m) => m?.isCover) || media[0];
  const basePrice = property.basePrice ?? 0;
  const price = Number(basePrice).toLocaleString('fr-FR');
  const title = property.title || 'Sans titre';
  const slug = property.slug || '';
  const ratingAvg = property.ratingAvg ?? 0;
  const instantBook = property.instantBook ?? false;

  if (!slug) return null;

  const handleShare = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/properties/${slug}`;
    if (navigator.share) {
      navigator.share({ title, url }).catch(() => {});
    } else {
      navigator.clipboard.writeText(url).catch(() => {});
    }
  };

  return (
    <Link href={`/properties/${slug}`}>
      <Card variant="interactive" className="overflow-hidden group">
        <div className="relative aspect-[4/3] bg-surface-200 overflow-hidden">
          {cover?.url ? (
            <img
              src={cover.url}
              alt={cover.alt || title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-surface-400">
              Pas d&apos;image
            </div>
          )}
          <div className="absolute top-3 right-3 flex items-center gap-1">
            <FavoriteButton propertyId={property.id} className="bg-white/80 hover:bg-white" />
            <button
              onClick={handleShare}
              className="p-2 rounded-full bg-white/80 hover:bg-white transition-colors"
              title="Partager"
            >
              <ShareIcon className="h-4 w-4 text-surface-600" />
            </button>
          </div>
          {instantBook && (
            <span className="absolute top-3 left-3 bg-green-500 text-white text-xs font-medium px-2 py-0.5 rounded-full">
              Réservation instantanée
            </span>
          )}
        </div>
        <div className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-semibold text-surface-900 truncate">{title}</h3>
              <p className="text-sm text-surface-500 mt-0.5">
                {property.city || 'Ville inconnue'}, {property.country || 'Pays inconnu'}
              </p>
            </div>
            {ratingAvg > 0 && (
              <div className="flex items-center gap-1 text-sm shrink-0">
                <StarIcon className="h-4 w-4 text-yellow-500" />
                <span className="font-medium">{ratingAvg.toFixed(1)}</span>
              </div>
            )}
          </div>
          <div className="mt-3 flex items-baseline gap-1">
            <span className="font-semibold text-surface-900">{price} FCFA</span>
            <span className="text-sm text-surface-500">/ nuit</span>
          </div>
        </div>
      </Card>
    </Link>
  );
}
