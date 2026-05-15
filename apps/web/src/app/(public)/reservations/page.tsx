'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useAuthStore } from '@/stores/auth';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';
import { CalendarIcon } from '@/components/ui/Icons';
import { useBookings } from '@/lib/query';

const statusVariant: Record<string, 'default' | 'primary' | 'success' | 'warning' | 'danger'> = {
  PENDING: 'warning',
  CONFIRMED: 'primary',
  COMPLETED: 'success',
  CANCELLED: 'danger',
};

const statusLabel: Record<string, string> = {
  PENDING: 'En attente',
  CONFIRMED: 'Confirmée',
  COMPLETED: 'Complétée',
  CANCELLED: 'Annulée',
};

export default function ReservationsPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [isHydrated, setIsHydrated] = useState(false);
  const { data, isLoading, error } = useBookings({ limit: 20 });
  const bookings = data?.pages?.flatMap((p) => p?.items || []) || [];

  // Hydration and auth check
  useEffect(() => {
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.push('/login?redirect=/reservations');
    }
  }, [isHydrated, isAuthenticated, router]);

  if (!isHydrated || !isAuthenticated) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-50">
      <div className="bg-white border-b border-surface-200">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl font-bold text-surface-900">Mes réservations</h1>
          <p className="text-surface-500 mt-1">Consultez et gérez vos réservations</p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {isLoading ? (
          <div className="flex justify-center py-20">
            <Spinner size="lg" />
          </div>
        ) : error ? (
          <Card className="p-8 text-center">
            <p className="text-red-600 mb-4">Erreur lors du chargement des réservations</p>
            <p className="text-surface-500 text-sm">{error.message}</p>
          </Card>
        ) : bookings.length === 0 ? (
          <Card className="p-12 text-center">
            <CalendarIcon className="h-12 w-12 text-surface-300 mx-auto mb-4" />
            <h2 className="text-lg font-semibold text-surface-900 mb-1">Aucune réservation</h2>
            <p className="text-surface-500">Vous n&apos;avez pas encore de réservation.</p>
            <p className="text-surface-400 text-sm mt-3">
              Parcourez nos propriétés et réservez votre prochaine destination !
            </p>
          </Card>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => {
              if (!booking || !booking.id) return null;

              const checkIn = booking.checkIn ? new Date(booking.checkIn) : null;
              const checkOut = booking.checkOut ? new Date(booking.checkOut) : null;
              const totalAmount = booking.totalAmount ? Number(booking.totalAmount) : 0;

              return (
                <Card key={booking.id} className="p-5 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-surface-900">
                        Réservation #{booking.bookingCode || booking.id.slice(0, 8)}
                      </p>
                      {checkIn && checkOut && (
                        <p className="text-sm text-surface-500 mt-1">
                          {checkIn.toLocaleDateString('fr-FR')} — {checkOut.toLocaleDateString('fr-FR')}
                        </p>
                      )}
                      <p className="text-sm text-surface-500">
                        {booking.nightsCount || 0} nuit(s) · {booking.guestsCount || 1} voyageur(s)
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <Badge variant={statusVariant[booking.status] || 'default'}>
                        {statusLabel[booking.status] || booking.status}
                      </Badge>
                      <p className="text-lg font-bold text-surface-900 mt-2">
                        {totalAmount.toLocaleString('fr-FR')} FCFA
                      </p>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
