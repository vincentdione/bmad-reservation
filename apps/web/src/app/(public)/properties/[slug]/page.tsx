'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useProperty } from '@/lib/query';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { PropertyDetailSkeleton } from '@/components/ui/Skeleton';
import { ImageGallery } from '@/components/properties/ImageGallery';
import { BookingCard } from '@/components/properties/BookingCard';
import { ReviewsSection } from '@/components/properties/ReviewsSection';
import {
  StarIcon,
  MapPinIcon,
  ChevronLeftIcon,
  MessageIcon,
  ShareIcon,
} from '@/components/ui/Icons';
import { FavoriteButton } from '@/components/properties/FavoriteButton';

export default function PropertyDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: property, isLoading, error } = useProperty(slug);

  if (isLoading) return <PropertyDetailSkeleton />;

  if (error || !property) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-20 text-center">
        <p className="text-surface-500 text-lg">Propriété introuvable</p>
        <Link href="/properties">
          <Button variant="outline" className="mt-4">Retour aux propriétés</Button>
        </Link>
      </div>
    );
  }

  const isHost = property.owner?.role === 'HOST' || property.owner?.role === 'ADMIN';
  const title = property.title || 'Propriété';
  const city = property.city || 'Ville inconnue';
  const country = property.country || 'Pays inconnu';
  const stateProvince = property.stateProvince || '';
  const description = property.description || 'Aucune description disponible';
  const media = property.media || [];
  const amenities = property.amenities || [];
  const ratingAvg = property.ratingAvg ?? 0;
  const reviewCount = property.reviewCount ?? 0;

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
        <Link
          href="/properties"
          className="inline-flex items-center gap-1 text-sm text-surface-500 hover:text-surface-700"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          Retour
        </Link>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const url = window.location.href;
              if (navigator.share) {
                navigator.share({ title, url }).catch(() => {});
              } else {
                navigator.clipboard.writeText(url).catch(() => {});
              }
            }}
            className="p-2 rounded-full hover:bg-surface-100 transition-colors"
            title="Partager"
          >
            <ShareIcon className="h-5 w-5 text-surface-500" />
          </button>
          <FavoriteButton propertyId={property.id} className="hover:bg-surface-100" />
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ImageGallery
          images={media.map((m) => ({ url: m?.url || '', alt: m?.alt || title, isCover: m?.isCover || false })).filter(img => img.url)}
          title={title}
        />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-3 gap-12">
          <div className="lg:col-span-2 space-y-8">
            <div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h1 className="font-display text-3xl font-bold text-surface-900">
                    {title}
                  </h1>
                  <div className="flex items-center gap-2 mt-2 text-surface-500">
                    <MapPinIcon className="h-4 w-4" />
                    <span>
                      {city}{stateProvince ? `, ${stateProvince}` : ''}, {country}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 mt-4 text-sm flex-wrap">
                {ratingAvg > 0 && (
                  <div className="flex items-center gap-1">
                    <StarIcon className="h-4 w-4 text-yellow-500" />
                    <span className="font-medium">{ratingAvg.toFixed(1)}</span>
                    <span className="text-surface-400">({reviewCount} avis)</span>
                  </div>
                )}
                <Badge variant={property.instantBook ? 'success' : 'default'}>
                  {property.instantBook ? 'Réservation instantanée' : 'Sur demande'}
                </Badge>
                <Badge variant="luxury">{property.propertyType || 'Hébergement'}</Badge>
              </div>
            </div>

            <hr className="border-surface-200" />

            <div>
              <h2 className="font-display text-xl font-semibold text-surface-900 mb-4">
                Hébergement proposé par {property.owner?.profile?.displayName || 'Hôte'}
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: 'Voyageurs', value: `${property.maxGuests || 0} max` },
                  { label: 'Chambres', value: property.bedrooms || 0 },
                  { label: 'Lits', value: property.beds || 0 },
                  { label: 'Salles de bain', value: property.bathrooms || 0 },
                ].map((item) => (
                  <div key={item.label} className="bg-surface-50 rounded-xl p-4 text-center">
                    <p className="text-2xl font-bold text-surface-900">{item.value}</p>
                    <p className="text-sm text-surface-500 mt-1">{item.label}</p>
                  </div>
                ))}
              </div>
            </div>

            <hr className="border-surface-200" />

            <div>
              <h2 className="font-display text-xl font-semibold text-surface-900 mb-4">Description</h2>
              <p className="text-surface-600 leading-relaxed whitespace-pre-line">{description}</p>
            </div>

            {amenities && amenities.length > 0 && (
              <>
                <hr className="border-surface-200" />
                <div>
                  <h2 className="font-display text-xl font-semibold text-surface-900 mb-4">Équipements</h2>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {amenities.map((amenity) => (
                      amenity && amenity.id ? (
                        <div key={amenity.id} className="flex items-center gap-3 text-surface-700">
                          <span className="text-brand-500 text-lg">{amenity.icon || '•'}</span>
                          <span className="text-sm">{amenity.nameFr || amenity.name || 'Équipement'}</span>
                        </div>
                      ) : null
                    ))}
                  </div>
                </div>
              </>
            )}

            <hr className="border-surface-200" />

            <div>
              <h2 className="font-display text-xl font-semibold text-surface-900 mb-4">Règlement intérieur</h2>
              <div className="grid sm:grid-cols-2 gap-3 text-sm">
                <RuleItem label="Animaux acceptés" allowed={property.allowPets ?? false} />
                <RuleItem label="Fumeur" allowed={property.allowSmoking ?? false} />
                <RuleItem label="Événements / fêtes" allowed={property.allowParties ?? false} />
                <RuleItem label="Enfants bienvenus" allowed={property.allowChildren ?? false} />
                <div className="flex items-center gap-2">
                  <span className="text-surface-400">⌚</span> Check-in: {property.checkInTime || 'Non défini'}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-surface-400">⌚</span> Check-out: {property.checkOutTime || 'Non défini'}
                </div>
              </div>
              {property.houseRules && (
                <p className="text-surface-600 mt-3 text-sm">{property.houseRules}</p>
              )}
            </div>

            <hr className="border-surface-200" />

            {property.owner && (
              <div>
                <h2 className="font-display text-xl font-semibold text-surface-900 mb-4">Votre hôte</h2>
                <Card className="p-5 flex items-center gap-4">
                  <Avatar
                    src={property.owner.profile?.avatarUrl || undefined}
                    alt={property.owner.profile?.displayName || ''}
                    size="lg"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-surface-900">
                      {property.owner.profile?.displayName || 'Hôte'}
                    </p>
                    <p className="text-sm text-surface-500">
                      {isHost ? 'Hôte vérifié' : 'Membre'}
                    </p>
                    {property.owner.profile?.hostedSince && (
                      <p className="text-xs text-surface-400 mt-1">
                        Hôte depuis {new Date(property.owner.profile.hostedSince).toLocaleDateString('fr-FR', {
                          year: 'numeric', month: 'long',
                        })}
                      </p>
                    )}
                    <p className="text-xs text-surface-400 mt-0.5">
                      ★ {ratingAvg?.toFixed(1) || 'N/A'}
                    </p>
                  </div>
                </Card>
              </div>
            )}

            <hr className="border-surface-200" />

            <ReviewsSection
              propertyId={property.id}
              ratingAvg={ratingAvg}
              reviewCount={reviewCount}
            />
          </div>

          <div className="lg:col-span-1">
            <div className="lg:sticky lg:top-24 space-y-6">
              <BookingCard property={property} />

              <Card className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <MapPinIcon className="h-4 w-4 text-surface-400" />
                  <h3 className="font-medium text-surface-900 text-sm">Localisation</h3>
                </div>
                <p className="text-sm text-surface-500 mb-3">
                  {property.address || 'Adresse non disponible'}, {city}, {country}
                </p>
                {property.lat && property.lng && (
                  <a
                    href={`https://www.google.com/maps?q=${property.lat},${property.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-brand-600 hover:text-brand-700 font-medium"
                  >
                    Voir sur Google Maps →
                  </a>
                )}
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function RuleItem({ label, allowed }: { label: string; allowed: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <span className={allowed ? 'text-green-500' : 'text-red-400'}>
        {allowed ? '✓' : '✗'}
      </span>
      {label}
    </div>
  );
}
