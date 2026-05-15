'use client';

import { useState, useMemo, useEffect } from 'react';
import { useAuthStore } from '@/stores/auth';
import { useCreateBooking } from '@/lib/query';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Spinner } from '@/components/ui/Spinner';
import { useToast } from '@/providers/toast-provider';
import { useRouter } from 'next/navigation';
import type { Property } from '@/types';

interface BookingCardProps {
  property: Property;
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function daysBetween(a: Date, b: Date): number {
  return Math.ceil((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

function formatDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

export function BookingCard({ property }: BookingCardProps) {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const { addToast } = useToast();
  const [isHydrated, setIsHydrated] = useState(false);
  useEffect(() => { setIsHydrated(true); }, []);
  const createBooking = useCreateBooking();

  const today = formatDate(new Date());
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [guests, setGuests] = useState(1);

  const nights = useMemo(() => {
    if (!checkIn || !checkOut) return 0;
    return daysBetween(new Date(checkIn), new Date(checkOut));
  }, [checkIn, checkOut]);

  const priceBreakdown = useMemo(() => {
    if (nights <= 0) return null;

    const basePrice = Number(property.basePrice);
    const nightlyTotal = basePrice * nights;
    const cleaningFee = property.cleaningFee ? Number(property.cleaningFee) : 0;
    const serviceFee = Math.round(nightlyTotal * 0.08);
    const total = nightlyTotal + cleaningFee + serviceFee;

    return { basePrice, nightlyTotal, cleaningFee, serviceFee, total };
  }, [nights, property]);

  const handleSubmit = async () => {
    if (!isAuthenticated) {
      router.push('/login?redirect=' + encodeURIComponent(`/properties/${property.slug}`));
      return;
    }

    if (!checkIn || !checkOut || nights <= 0) {
      addToast({ type: 'error', title: 'Erreur', message: 'Sélectionnez des dates valides' });
      return;
    }

    try {
      await createBooking.mutateAsync({
        propertyId: property.id,
        checkIn,
        checkOut,
        guests,
      });
      addToast({ type: 'success', title: 'Réservation confirmée !' });
      router.push('/dashboard/bookings');
    } catch (err: any) {
      addToast({ type: 'error', title: 'Erreur', message: err.message || 'Impossible de réserver' });
    }
  };

  return (
    <Card variant="elevated" className="p-6">
      <div className="flex items-baseline gap-1 mb-6">
        <span className="text-2xl font-bold text-surface-900">
          {Number(property.basePrice).toLocaleString('fr-FR')} FCFA
        </span>
        <span className="text-surface-500">/ nuit</span>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          <Input
            id="ci"
            label="Arrivée"
            type="date"
            min={today}
            value={checkIn}
            onChange={(e) => {
              setCheckIn(e.target.value);
              if (checkOut && e.target.value >= checkOut) setCheckOut('');
            }}
          />
          <Input
            id="co"
            label="Départ"
            type="date"
            min={checkIn || today}
            value={checkOut}
            onChange={(e) => setCheckOut(e.target.value)}
          />
        </div>

        <Input
          id="guests"
          label="Voyageurs"
          type="number"
          min={1}
          max={property.maxGuests}
          value={String(guests)}
          onChange={(e) => setGuests(Math.min(Number(e.target.value) || 1, property.maxGuests))}
        />
      </div>

      {priceBreakdown && nights > 0 && (
        <div className="mt-6 space-y-3 pt-4 border-t border-surface-200">
          <div className="flex justify-between text-sm text-surface-600">
            <span>{Number(property.basePrice).toLocaleString('fr-FR')} FCFA x {nights} nuits</span>
            <span>{priceBreakdown.nightlyTotal.toLocaleString('fr-FR')} FCFA</span>
          </div>
          {priceBreakdown.cleaningFee > 0 && (
            <div className="flex justify-between text-sm text-surface-600">
              <span>Frais de ménage</span>
              <span>{priceBreakdown.cleaningFee.toLocaleString('fr-FR')} FCFA</span>
            </div>
          )}
          <div className="flex justify-between text-sm text-surface-600">
            <span>Frais de service</span>
            <span>{priceBreakdown.serviceFee.toLocaleString('fr-FR')} FCFA</span>
          </div>
          <div className="flex justify-between font-bold text-surface-900 pt-3 border-t border-surface-200">
            <span>Total</span>
            <span>{priceBreakdown.total.toLocaleString('fr-FR')} FCFA</span>
          </div>
        </div>
      )}

      <Button
        className="w-full mt-6"
        size="lg"
        onClick={handleSubmit}
        disabled={createBooking.isPending}
      >
        {createBooking.isPending ? <Spinner size="sm" /> : 'Réserver'}
      </Button>

      {isHydrated && !isAuthenticated && (
        <p className="text-center text-xs text-surface-400 mt-3">
          Connectez-vous pour réserver
        </p>
      )}

      {property.instantBook && (
        <p className="text-center text-xs text-green-600 mt-2">
          ✓ Réservation instantanée
        </p>
      )}
    </Card>
  );
}
