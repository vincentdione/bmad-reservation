'use client';

import { useState, useMemo, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { usePropertyById, useCheckoutData, useCreateCheckout } from '@/lib/query';
import { useAuthStore } from '@/stores/auth';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/providers/toast-provider';
import { StarIcon, MapPinIcon, ShieldIcon, CalendarIcon } from '@/components/ui/Icons';
import { cn } from '@/lib/utils/cn';

type PaymentMethod = 'BANK_CARD' | 'WAVE' | 'ORANGE_MONEY' | 'FREE_MONEY' | 'PAY_ON_SITE';

interface PaymentOption {
  value: PaymentMethod;
  label: string;
  icon: 'credit' | 'mobile' | 'cash';
  description?: string;
}

const paymentOptions: PaymentOption[] = [
  { value: 'BANK_CARD', label: 'Carte bancaire', icon: 'credit' },
  { value: 'WAVE', label: 'Wave', icon: 'mobile' },
  { value: 'ORANGE_MONEY', label: 'Orange Money', icon: 'mobile' },
  { value: 'FREE_MONEY', label: 'Free Money', icon: 'mobile' },
  { value: 'PAY_ON_SITE', label: 'Payer sur place', icon: 'cash', description: 'Vous payez à votre arrivée' },
];

function CreditCardIcon({ className }: { className?: string }) {
  return (
    <svg className={cn('h-5 w-5', className)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
      <line x1="1" y1="10" x2="23" y2="10" />
    </svg>
  );
}

function MobileIcon({ className }: { className?: string }) {
  return (
    <svg className={cn('h-5 w-5', className)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
      <line x1="12" y1="18" x2="12.01" y2="18" />
    </svg>
  );
}

function CashIcon({ className }: { className?: string }) {
  return (
    <svg className={cn('h-5 w-5', className)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="7" width="20" height="12" rx="2" ry="2" />
      <circle cx="12" cy="13" r="3" />
      <path d="M4 4h16" />
    </svg>
  );
}

function PaymentIcon({ type, className }: { type: 'credit' | 'mobile' | 'cash'; className?: string }) {
  switch (type) {
    case 'credit':
      return <CreditCardIcon className={className} />;
    case 'mobile':
      return <MobileIcon className={className} />;
    case 'cash':
      return <CashIcon className={className} />;
  }
}

function daysBetween(a: Date, b: Date): number {
  return Math.ceil((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

function formatDisplayDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
}

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated } = useAuthStore();
  const { addToast } = useToast();

  const propertyId = searchParams.get('propertyId') || '';
  const checkIn = searchParams.get('checkIn') || '';
  const checkOut = searchParams.get('checkOut') || '';
  const guests = parseInt(searchParams.get('guests') || '1', 10);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('BANK_CARD');

  const { data: property, isLoading: propertyLoading, error: propertyError } = usePropertyById(propertyId);
  const { data: checkoutData, isLoading: pricingLoading } = useCheckoutData({
    propertyId,
    checkIn,
    checkOut,
    guestsCount: guests,
  });
  const createCheckout = useCreateCheckout();

  const nights = useMemo(() => {
    if (!checkIn || !checkOut) return 0;
    return daysBetween(new Date(checkIn), new Date(checkOut));
  }, [checkIn, checkOut]);

  const coverImage = property?.media?.find((m: any) => m.isCover)?.url || property?.media?.[0]?.url || '';
  const ratingAvg = property?.ratingAvg ?? 0;
  const reviewCount = property?.reviewCount ?? 0;
  const location = property ? [property.city, property.country].filter(Boolean).join(', ') : '';

  const priceBreakdown = useMemo(() => {
    if (checkoutData) {
      return {
        nightlyRate: checkoutData.nightlyPrice || Number(property?.basePrice) || 0,
        nights: checkoutData.nightsCount || nights,
        nightTotal: (checkoutData.nightlyPrice || 0) * (checkoutData.nightsCount || nights),
        cleaningFee: checkoutData.cleaningFee || 0,
        serviceFee: checkoutData.serviceFee || 0,
        taxes: checkoutData.taxesAmount || 0,
        total: checkoutData.totalAmount || 0,
      };
    }
    if (property && nights > 0) {
      const basePrice = Number(property.basePrice);
      const nightTotal = basePrice * nights;
      const cleaningFee = Number(property.cleaningFee) || 0;
      const serviceFee = Math.round(nightTotal * 0.08);
      const taxes = Math.round(nightTotal * 0.05);
      return {
        nightlyRate: basePrice,
        nights,
        nightTotal,
        cleaningFee,
        serviceFee,
        taxes,
        total: nightTotal + cleaningFee + serviceFee + taxes,
      };
    }
    return null;
  }, [checkoutData, property, nights]);

  const isPayOnSite = paymentMethod === 'PAY_ON_SITE';

  const ctaLabel = useMemo(() => {
    if (createCheckout.isPending) return '';
    if (isPayOnSite) return 'Réserver';
    return 'Payer maintenant';
  }, [createCheckout.isPending, isPayOnSite]);

  const handleConfirm = async () => {
    if (!isAuthenticated) {
      router.push('/login?redirect=' + encodeURIComponent(`/checkout?${searchParams.toString()}`));
      return;
    }

    if (!checkIn || !checkOut || nights <= 0) {
      addToast({ type: 'error', title: 'Erreur', message: 'Sélectionnez des dates valides' });
      return;
    }

    try {
      await createCheckout.mutateAsync({
        propertyId,
        checkIn,
        checkOut,
        guestsCount: guests,
        paymentMethod,
      });
      addToast({ type: 'success', title: isPayOnSite ? 'Réservation confirmée !' : 'Paiement effectué avec succès !' });
      router.push('/dashboard/bookings');
    } catch (err: any) {
      addToast({ type: 'error', title: 'Erreur', message: err?.message || 'Impossible de finaliser la réservation' });
    }
  };

  if (propertyLoading || pricingLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid lg:grid-cols-5 gap-10">
          <div className="lg:col-span-3 space-y-6">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-48 w-full rounded-2xl" />
            <Skeleton className="h-64 w-full rounded-2xl" />
          </div>
          <div className="lg:col-span-2 space-y-4">
            <Skeleton className="h-48 w-full rounded-2xl" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (propertyError || !property) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-20 text-center">
        <div className="max-w-md mx-auto">
          <div className="w-16 h-16 bg-surface-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">⚠️</span>
          </div>
          <h2 className="text-xl font-semibold text-surface-900 mb-2">Propriété introuvable</h2>
          <p className="text-surface-500 mb-6">La propriété que vous recherchez n&apos;existe pas ou a été supprimée.</p>
          <Button variant="outline" onClick={() => router.push('/properties')}>
            Retour aux propriétés
          </Button>
        </div>
      </div>
    );
  }

  if (!checkIn || !checkOut) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-20 text-center">
        <div className="max-w-md mx-auto">
          <div className="w-16 h-16 bg-surface-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CalendarIcon className="h-8 w-8 text-surface-400" />
          </div>
          <h2 className="text-xl font-semibold text-surface-900 mb-2">Dates manquantes</h2>
          <p className="text-surface-500 mb-6">Veuillez sélectionner des dates pour continuer.</p>
          <Button variant="outline" onClick={() => router.push(`/properties/${property.slug}`)}>
            Retour à la propriété
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-50">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-5 gap-10">

          <div className="lg:col-span-3 space-y-6 animate-fade-in">

            <div>
              <h1 className="font-display text-2xl font-bold text-surface-900">
                Confirmer votre réservation
              </h1>
              <p className="text-surface-500 mt-1">
                {property.title} &middot; {guests} voyageur{guests > 1 ? 's' : ''}
              </p>
            </div>

            <Card className="p-6">
              <h2 className="font-semibold text-surface-900 mb-4">Votre séjour</h2>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-surface-500 mb-1">Arrivée</p>
                  <p className="font-medium text-surface-900">{formatDisplayDate(checkIn)}</p>
                </div>
                <div>
                  <p className="text-surface-500 mb-1">Départ</p>
                  <p className="font-medium text-surface-900">{formatDisplayDate(checkOut)}</p>
                </div>
                <div>
                  <p className="text-surface-500 mb-1">Nombre de nuits</p>
                  <p className="font-medium text-surface-900">{nights} nuit{nights > 1 ? 's' : ''}</p>
                </div>
                <div>
                  <p className="text-surface-500 mb-1">Voyageurs</p>
                  <p className="font-medium text-surface-900">{guests} voyageur{guests > 1 ? 's' : ''}</p>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <h2 className="font-semibold text-surface-900 mb-4">Détail des prix</h2>
              {priceBreakdown ? (
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between text-surface-600">
                    <span>{priceBreakdown.nightlyRate.toLocaleString('fr-FR')} FCFA x {priceBreakdown.nights} nuit{priceBreakdown.nights > 1 ? 's' : ''}</span>
                    <span>{priceBreakdown.nightTotal.toLocaleString('fr-FR')} FCFA</span>
                  </div>
                  {priceBreakdown.cleaningFee > 0 && (
                    <div className="flex justify-between text-surface-600">
                      <span>Frais de ménage</span>
                      <span>{priceBreakdown.cleaningFee.toLocaleString('fr-FR')} FCFA</span>
                    </div>
                  )}
                  <div className="flex justify-between text-surface-600">
                    <span>Frais de service</span>
                    <span>{priceBreakdown.serviceFee.toLocaleString('fr-FR')} FCFA</span>
                  </div>
                  {priceBreakdown.taxes > 0 && (
                    <div className="flex justify-between text-surface-600">
                      <span>Taxes</span>
                      <span>{priceBreakdown.taxes.toLocaleString('fr-FR')} FCFA</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-surface-900 pt-3 border-t border-surface-200 text-base">
                    <span>Total</span>
                    <span>{priceBreakdown.total.toLocaleString('fr-FR')} FCFA</span>
                  </div>
                </div>
              ) : (
                <p className="text-surface-400 text-sm">Calcul du prix...</p>
              )}
            </Card>

            <Card className="p-6">
              <h2 className="font-semibold text-surface-900 mb-4">Mode de paiement</h2>
              <div className="space-y-3">
                {paymentOptions.map((option) => (
                  <label
                    key={option.value}
                    className={cn(
                      'flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all duration-200',
                      paymentMethod === option.value
                        ? 'border-brand-500 bg-brand-50/50 shadow-soft'
                        : 'border-surface-200 bg-white hover:border-surface-300 hover:shadow-sm',
                    )}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={option.value}
                      checked={paymentMethod === option.value}
                      onChange={() => setPaymentMethod(option.value)}
                      className="h-4 w-4 text-brand-500 focus:ring-brand-400 accent-brand-500"
                    />
                    <div className="w-10 h-10 rounded-lg bg-surface-100 flex items-center justify-center flex-shrink-0">
                      <PaymentIcon
                        type={option.icon}
                        className={cn(
                          'h-5 w-5',
                          paymentMethod === option.value ? 'text-brand-600' : 'text-surface-500',
                        )}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={cn(
                        'font-medium',
                        paymentMethod === option.value ? 'text-brand-800' : 'text-surface-900',
                      )}>
                        {option.label}
                      </p>
                      {option.value === 'PAY_ON_SITE' && paymentMethod === 'PAY_ON_SITE' && (
                        <p className="text-sm text-surface-500 mt-0.5">{option.description}</p>
                      )}
                    </div>
                    {paymentMethod === option.value && (
                      <div className="w-2 h-2 rounded-full bg-brand-500" />
                    )}
                  </label>
                ))}
              </div>
            </Card>

            {isPayOnSite && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-700 animate-fade-in">
                <p className="font-medium mb-1">Paiement à l&apos;arrivée</p>
                <p>Vous réglez le montant total directement sur place lors de votre check-in. Aucun paiement en ligne requis.</p>
              </div>
            )}

            <div className="bg-white border border-surface-200 rounded-xl p-6 space-y-4">
              <h3 className="font-semibold text-surface-900 text-sm">Confiance et sécurité</h3>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="flex items-start gap-3">
                  <ShieldIcon className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-surface-900">Paiement sécurisé</p>
                    <p className="text-xs text-surface-500">Vos informations sont chiffrées et protégées</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <svg className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </svg>
                  <div>
                    <p className="text-sm font-medium text-surface-900">Annulation gratuite</p>
                    <p className="text-xs text-surface-500">Annulation flexible jusqu&apos;à 48h avant</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <svg className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                  <div>
                    <p className="text-sm font-medium text-surface-900">Protection réservation</p>
                    <p className="text-xs text-surface-500">Garantie d&apos;annulation et d&apos;assistance 24h/24</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <svg className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <p className="text-sm font-medium text-surface-900">Support disponible</p>
                    <p className="text-xs text-surface-500">Une équipe à votre écoute 7j/7</p>
                  </div>
                </div>
              </div>
            </div>

            <p className="text-xs text-surface-400 text-center">
              En confirmant, vous acceptez les conditions générales de réservation et la politique d&apos;annulation.
            </p>
          </div>

          <div className="lg:col-span-2">
            <div className="lg:sticky lg:top-8 space-y-4 animate-slide-up">
              <Card variant="elevated" className="overflow-hidden">
                {coverImage && (
                  <div className="aspect-[16/9] relative overflow-hidden">
                    <img
                      src={coverImage}
                      alt={property.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-5 space-y-4">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-surface-900 line-clamp-1">
                      {property.title}
                    </h3>
                    <div className="flex items-center gap-1 text-sm text-surface-500 mt-1">
                      <MapPinIcon className="h-3.5 w-3.5" />
                      <span className="truncate">{location}</span>
                    </div>
                    <div className="flex items-center gap-1 mt-1">
                      <StarIcon className="h-3.5 w-3.5 text-yellow-500" />
                      <span className="text-sm font-medium">{ratingAvg > 0 ? ratingAvg.toFixed(1) : 'Nouveau'}</span>
                      {reviewCount > 0 && (
                        <span className="text-sm text-surface-400">({reviewCount} avis)</span>
                      )}
                    </div>
                  </div>

                  <hr className="border-surface-200" />

                  <div className="text-sm space-y-2">
                    <div className="flex justify-between">
                      <span className="text-surface-500">Dates</span>
                      <span className="font-medium text-surface-900">{formatDisplayDate(checkIn)} - {formatDisplayDate(checkOut)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-surface-500">Voyageurs</span>
                      <span className="font-medium text-surface-900">{guests} voyageur{guests > 1 ? 's' : ''}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-surface-500">Nuits</span>
                      <span className="font-medium text-surface-900">{nights}</span>
                    </div>
                  </div>

                  <hr className="border-surface-200" />

                  {priceBreakdown && (
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between text-surface-600">
                        <span>{priceBreakdown.nightlyRate.toLocaleString('fr-FR')} FCFA x {priceBreakdown.nights} nuit{priceBreakdown.nights > 1 ? 's' : ''}</span>
                        <span>{priceBreakdown.nightTotal.toLocaleString('fr-FR')} FCFA</span>
                      </div>
                      {priceBreakdown.cleaningFee > 0 && (
                        <div className="flex justify-between text-surface-600">
                          <span>Frais de ménage</span>
                          <span>{priceBreakdown.cleaningFee.toLocaleString('fr-FR')} FCFA</span>
                        </div>
                      )}
                      <div className="flex justify-between text-surface-600">
                        <span>Frais de service</span>
                        <span>{priceBreakdown.serviceFee.toLocaleString('fr-FR')} FCFA</span>
                      </div>
                      {priceBreakdown.taxes > 0 && (
                        <div className="flex justify-between text-surface-600">
                          <span>Taxes</span>
                          <span>{priceBreakdown.taxes.toLocaleString('fr-FR')} FCFA</span>
                        </div>
                      )}
                    </div>
                  )}

                  <hr className="border-surface-200" />

                  <div className="flex items-baseline justify-between">
                    <span className="text-base font-semibold text-surface-900">Total</span>
                    <span className="text-2xl font-bold text-surface-900">
                      {priceBreakdown
                        ? `${priceBreakdown.total.toLocaleString('fr-FR')} FCFA`
                        : '---'}
                    </span>
                  </div>

                  <Button
                    className="w-full h-14 text-lg font-semibold"
                    size="xl"
                    onClick={handleConfirm}
                    disabled={createCheckout.isPending}
                  >
                    {createCheckout.isPending ? (
                      <span className="flex items-center gap-2">
                        <Spinner size="sm" className="text-white" />
                        Traitement...
                      </span>
                    ) : (
                      ctaLabel
                    )}
                  </Button>

                  {isPayOnSite && (
                    <p className="text-xs text-surface-400 text-center">
                      Aucun débit immédiat. Paiement à l&apos;arrivée.
                    </p>
                  )}
                </div>
              </Card>

              <div className="bg-white border border-surface-200 rounded-xl p-4 text-xs text-surface-500 space-y-2">
                <p className="font-medium text-surface-700">Politique d&apos;annulation</p>
                <p>
                  {property.cancellationPolicy === 'FLEXIBLE' && 'Annulation gratuite jusqu\'à 24h avant l\'arrivée. Remboursement intégral.'}
                  {property.cancellationPolicy === 'MODERATE' && 'Annulation gratuite jusqu\'à 5 jours avant l\'arrivée. Remboursement intégral.'}
                  {property.cancellationPolicy === 'STRICT' && 'Annulation gratuite jusqu\'à 7 jours avant l\'arrivée. Remboursement partiel après.'}
                  {property.cancellationPolicy === 'SUPER_STRICT' && 'Annulation gratuite jusqu\'à 14 jours avant l\'arrivée. Remboursement partiel après.'}
                  {!['FLEXIBLE', 'MODERATE', 'STRICT', 'SUPER_STRICT'].includes(property.cancellationPolicy) && 'Consultez les conditions d\'annulation pour cette réservation.'}
                </p>
                <button className="text-brand-600 hover:text-brand-700 font-medium">
                  En savoir plus
                </button>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid lg:grid-cols-5 gap-10">
          <div className="lg:col-span-3 space-y-6">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-48 w-full rounded-2xl" />
            <Skeleton className="h-64 w-full rounded-2xl" />
          </div>
          <div className="lg:col-span-2 space-y-4">
            <Skeleton className="h-48 w-full rounded-2xl" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </div>
      </div>
    }>
      <CheckoutContent />
    </Suspense>
  );
}
