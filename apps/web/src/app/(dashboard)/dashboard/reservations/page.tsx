'use client';

import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/auth';
import { api } from '@/lib/api';
import { useHostBookings } from '@/lib/query';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';
import { Input } from '@/components/ui/Input';
import { CalendarIcon, UserIcon, HomeIcon, SearchIcon } from '@/components/ui/Icons';
import { useToast } from '@/providers/toast-provider';
import Link from 'next/link';

const statusBadgeVariant: Record<string, 'warning' | 'primary' | 'success' | 'danger'> = {
  PENDING: 'warning',
  CONFIRMED: 'primary',
  COMPLETED: 'success',
  CANCELLED: 'danger',
};

const statusLabels: Record<string, string> = {
  PENDING: 'En attente',
  CONFIRMED: 'Confirmée',
  COMPLETED: 'Terminée',
  CANCELLED: 'Annulée',
};

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('fr-FR').format(amount) + ' FCFA';
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function TableSkeleton() {
  return (
    <div className="space-y-3">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="bg-white rounded-2xl border border-surface-200 p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2 flex-1">
              <div className="h-5 w-1/2 animate-pulse rounded bg-surface-200" />
              <div className="h-4 w-1/3 animate-pulse rounded bg-surface-200" />
              <div className="h-4 w-1/4 animate-pulse rounded bg-surface-200" />
            </div>
            <div className="text-right space-y-2">
              <div className="h-5 w-20 animate-pulse rounded bg-surface-200" />
              <div className="h-6 w-24 animate-pulse rounded bg-surface-200" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ReservationsPage() {
  const { user } = useAuthStore();
  const { data: bookings, isLoading, isError, refetch } = useHostBookings();
  const qc = useQueryClient();
  const { addToast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const confirmMutation = useMutation({
    mutationFn: (id: string) => api.post(`/bookings/${id}/confirm`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bookings'] });
      addToast({ type: 'success', title: 'Réservation confirmée' });
    },
    onError: () => {
      addToast({ type: 'error', title: 'Erreur', message: 'Impossible de confirmer la réservation' });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => api.post(`/bookings/${id}/cancel`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bookings'] });
      addToast({ type: 'success', title: 'Réservation annulée' });
    },
    onError: () => {
      addToast({ type: 'error', title: 'Erreur', message: 'Impossible d\'annuler la réservation' });
    },
  });

  const filteredBookings = useMemo(() => {
    if (!bookings) return [];
    return bookings.filter((b: any) => {
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        const guestName = b.guest?.profile?.firstName?.toLowerCase() || '';
        const code = b.bookingCode?.toLowerCase() || '';
        if (!guestName.includes(q) && !code.includes(q)) return false;
      }
      if (dateFrom && new Date(b.checkIn) < new Date(dateFrom)) return false;
      if (dateTo && new Date(b.checkOut) > new Date(dateTo)) return false;
      return true;
    });
  }, [bookings, statusFilter, search, dateFrom, dateTo]);

  const analytics = useMemo(() => {
    if (!bookings) return { total: 0, confirmed: 0, pending: 0, completed: 0 };
    return {
      total: bookings.length,
      confirmed: bookings.filter((b: any) => b.status === 'CONFIRMED').length,
      pending: bookings.filter((b: any) => b.status === 'PENDING').length,
      completed: bookings.filter((b: any) => b.status === 'COMPLETED').length,
    };
  }, [bookings]);

  if (!user) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-surface-900">Gestion des réservations</h1>
          <p className="text-surface-500 mt-1">Gérez les réservations de vos propriétés</p>
        </div>
        {bookings && (
          <Badge variant="primary" className="text-sm px-4 py-1.5">
            {bookings.length} réservation{bookings.length !== 1 ? 's' : ''}
          </Badge>
        )}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50">
              <CalendarIcon className="h-5 w-5 text-brand-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-surface-900">{analytics.total}</p>
              <p className="text-sm text-surface-500">Total</p>
            </div>
          </div>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50">
              <CalendarIcon className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-surface-900">{analytics.confirmed}</p>
              <p className="text-sm text-surface-500">Confirmées</p>
            </div>
          </div>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50">
              <CalendarIcon className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-surface-900">{analytics.pending}</p>
              <p className="text-sm text-surface-500">En attente</p>
            </div>
          </div>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50">
              <CalendarIcon className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-surface-900">{analytics.completed}</p>
              <p className="text-sm text-surface-500">Terminées</p>
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-surface-400" />
            <input
              type="text"
              placeholder="Rechercher par nom ou code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="block w-full rounded-lg border border-surface-300 bg-white pl-10 pr-4 py-2.5 text-surface-900 placeholder:text-surface-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-400/20 transition-colors text-sm"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-surface-300 bg-white px-4 py-2.5 text-surface-900 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-400/20"
          >
            <option value="ALL">Tous les statuts</option>
            <option value="PENDING">En attente</option>
            <option value="CONFIRMED">Confirmée</option>
            <option value="COMPLETED">Terminée</option>
            <option value="CANCELLED">Annulée</option>
          </select>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="rounded-lg border border-surface-300 bg-white px-4 py-2.5 text-surface-900 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-400/20"
            title="Date début"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="rounded-lg border border-surface-300 bg-white px-4 py-2.5 text-surface-900 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-400/20"
            title="Date fin"
          />
        </div>
      </Card>

      {isLoading ? (
        <TableSkeleton />
      ) : isError ? (
        <Card className="p-12 text-center">
          <div className="flex flex-col items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
              <svg className="h-6 w-6 text-red-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            </div>
            <h2 className="text-lg font-semibold text-surface-900">Erreur de chargement</h2>
            <p className="text-surface-500">Impossible de charger les réservations.</p>
            <Button variant="outline" onClick={() => refetch()}>Réessayer</Button>
          </div>
        </Card>
      ) : !filteredBookings || filteredBookings.length === 0 ? (
        <Card className="p-12 text-center">
          <CalendarIcon className="h-12 w-12 text-surface-300 mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-surface-900 mb-1">Aucune réservation pour le moment</h2>
          <p className="text-surface-500">Les réservations de vos propriétés apparaîtront ici.</p>
        </Card>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-surface-200">
                <th className="text-left py-3 px-4 font-medium text-surface-500">Code</th>
                <th className="text-left py-3 px-4 font-medium text-surface-500">Voyageur</th>
                <th className="text-left py-3 px-4 font-medium text-surface-500">Propriété</th>
                <th className="text-left py-3 px-4 font-medium text-surface-500">Dates</th>
                <th className="text-left py-3 px-4 font-medium text-surface-500">Statut</th>
                <th className="text-left py-3 px-4 font-medium text-surface-500">Total</th>
                <th className="text-right py-3 px-4 font-medium text-surface-500">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredBookings.map((booking: any) => (
                <tr key={booking.id} className="border-b border-surface-100 hover:bg-surface-50 transition-colors">
                  <td className="py-4 px-4">
                    <span className="font-mono text-xs font-medium text-surface-700">
                      {booking.bookingCode}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2">
                      <UserIcon className="h-4 w-4 text-surface-400" />
                      <span className="text-surface-900">
                        {booking.guest?.profile?.firstName || 'Inconnu'}
                      </span>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2">
                      <HomeIcon className="h-4 w-4 text-surface-400" />
                      <span className="text-surface-700 truncate max-w-[160px] block">
                        {booking.property?.title || '—'}
                      </span>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-1.5 text-surface-700">
                      <CalendarIcon className="h-3.5 w-3.5 text-surface-400" />
                      <span className="whitespace-nowrap text-xs">
                        {formatDate(booking.checkIn)} → {formatDate(booking.checkOut)}
                      </span>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <Badge variant={statusBadgeVariant[booking.status] || 'default'}>
                      {statusLabels[booking.status] || booking.status}
                    </Badge>
                  </td>
                  <td className="py-4 px-4">
                    <span className="font-semibold text-surface-900">
                      {formatCurrency(booking.totalAmount)}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center justify-end gap-2">
                      {booking.status === 'PENDING' && (
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => confirmMutation.mutate(booking.id)}
                          disabled={confirmMutation.isPending}
                        >
                          Confirmer
                        </Button>
                      )}
                      {(booking.status === 'PENDING' || booking.status === 'CONFIRMED') && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => cancelMutation.mutate(booking.id)}
                          disabled={cancelMutation.isPending}
                        >
                          Annuler
                        </Button>
                      )}
                      <Link href={`/dashboard/messages?bookingId=${booking.id}`}>
                        <Button size="sm" variant="ghost">Contacter</Button>
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
