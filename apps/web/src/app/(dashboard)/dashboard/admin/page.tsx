'use client';

import { useAuthStore } from '@/stores/auth';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { Avatar } from '@/components/ui/Avatar';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAdminStats } from '@/lib/query';
import {
  UserIcon, BuildingIcon, HomeIcon, CalendarIcon,
  StarIcon, EyeIcon, SearchIcon, AlertCircleIcon, ShieldIcon,
} from '@/components/ui/Icons';

function formatFCFA(amount: string | number): string {
  return Number(amount).toLocaleString('fr-FR') + ' FCFA';
}

function CurrencyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="1" x2="12" y2="23" />
      <path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
    </svg>
  );
}

function StatCardSkeleton() {
  return (
    <Card className="p-5">
      <div className="flex items-center gap-4">
        <Skeleton className="h-12 w-12 rounded-xl" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-8 w-16" />
        </div>
      </div>
    </Card>
  );
}

function ChartCardSkeleton() {
  return (
    <Card className="p-6">
      <Skeleton className="h-6 w-48 mb-6" />
      <Skeleton className="h-40 w-full" />
    </Card>
  );
}

export default function AdminDashboardPage() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';
  const { data: stats, isLoading, isError, refetch } = useAdminStats();

  if (!isAdmin) {
    return (
      <Card className="p-12 text-center">
        <ShieldIcon className="h-12 w-12 text-surface-300 mx-auto mb-4" />
        <h2 className="text-lg font-semibold text-surface-900 mb-1">Accès restreint</h2>
        <p className="text-surface-500">Vous devez être administrateur pour accéder à cette page.</p>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-8">
        <div className="flex items-center gap-3">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <StatCardSkeleton key={i} />)}
        </div>
        <div className="grid lg:grid-cols-2 gap-6">
          {[...Array(2)].map((_, i) => <ChartCardSkeleton key={i} />)}
        </div>
        <div className="grid lg:grid-cols-2 gap-6">
          {[...Array(2)].map((_, i) => <ChartCardSkeleton key={i} />)}
        </div>
        <div className="grid lg:grid-cols-2 gap-6">
          {[...Array(2)].map((_, i) => <ChartCardSkeleton key={i} />)}
        </div>
        <ChartCardSkeleton />
      </div>
    );
  }

  if (isError || !stats) {
    return (
      <Card className="p-12 text-center">
        <AlertCircleIcon className="h-12 w-12 text-red-400 mx-auto mb-4" />
        <h2 className="text-lg font-semibold text-surface-900 mb-1">Erreur de chargement</h2>
        <p className="text-surface-500 mb-6">Impossible de charger les statistiques.</p>
        <Button onClick={() => refetch()}>Réessayer</Button>
      </Card>
    );
  }

  const bookingsByStatus = stats.bookingsByStatus || {};
  const totalBookings = stats.totalBookings || 0;
  const confirmedPct = totalBookings ? ((bookingsByStatus.CONFIRMED || 0) / totalBookings) * 100 : 0;
  const pendingPct = totalBookings ? ((bookingsByStatus.PENDING || 0) / totalBookings) * 100 : 0;
  const completedPct = totalBookings ? ((bookingsByStatus.COMPLETED || 0) / totalBookings) * 100 : 0;
  const cancelledPct = totalBookings ? ((bookingsByStatus.CANCELLED || 0) / totalBookings) * 100 : 0;

  const payments = stats.paymentsOverview || {};
  const payTotal = Number(payments.totalCollected || 0) + Number(payments.pending || 0) + Number(payments.failed || 0) + Number(payments.refunded || 0);

  const maxRevenue = stats.revenueByMonth?.length
    ? Math.max(...stats.revenueByMonth.map((m: { revenue: number }) => Number(m.revenue)), 1)
    : 1;

  const occupancyRate = stats.occupancyRate ?? 0;

  const statusConfig: Record<string, { label: string; color: string; bg: string }> = {
    PENDING: { label: 'En attente', color: 'text-yellow-600', bg: 'bg-yellow-500' },
    CONFIRMED: { label: 'Confirmées', color: 'text-green-600', bg: 'bg-green-500' },
    COMPLETED: { label: 'Terminées', color: 'text-blue-600', bg: 'bg-blue-500' },
    CANCELLED: { label: 'Annulées', color: 'text-red-600', bg: 'bg-red-500' },
  };

  const statusEntries = Object.entries(statusConfig) as [string, { label: string; color: string; bg: string }][];

  return (
    <div className="space-y-8 animate-fade-in">
      <div
        className="relative overflow-hidden rounded-3xl p-8"
        style={{
          background: 'linear-gradient(135deg, #1c1917 0%, #292524 50%, #44403c 100%)',
        }}
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(201,169,110,0.15),transparent_60%)]" />
        <div className="relative flex items-center gap-3">
          <div className="flex-1">
            <h1 className="font-display text-3xl font-bold text-white">Tableau de bord administrateur</h1>
            <p className="text-surface-400 mt-1">Vue d&apos;ensemble de la plateforme</p>
          </div>
          <Badge variant="luxury" className="text-sm px-4 py-1.5">{user?.role}</Badge>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent" />
          <div className="relative flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <UserIcon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm text-surface-500">Utilisateurs</p>
              <p className="text-3xl font-bold text-surface-900">{stats.totalUsers}</p>
            </div>
          </div>
        </Card>
        <Card className="p-5 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 to-transparent" />
          <div className="relative flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-100 text-green-600">
              <BuildingIcon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm text-surface-500">Hôtes</p>
              <p className="text-3xl font-bold text-surface-900">{stats.totalHosts}</p>
            </div>
          </div>
        </Card>
        <Card className="p-5 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-brand-500/5 to-transparent" />
          <div className="relative flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100 text-brand-600">
              <HomeIcon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm text-surface-500">Propriétés</p>
              <p className="text-3xl font-bold text-surface-900">{stats.totalProperties}</p>
            </div>
          </div>
        </Card>
        <Card className="p-5 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-transparent" />
          <div className="relative flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
              <CurrencyIcon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm text-surface-500">Revenu total</p>
              <p className="text-3xl font-bold text-surface-900">{formatFCFA(stats.totalRevenue || 0)}</p>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h2 className="font-display text-lg font-semibold text-surface-900 mb-6">Aperçu des réservations</h2>
          <div className="flex flex-col sm:flex-row items-center gap-8">
            <div
              className="relative w-32 h-32 rounded-full shrink-0"
              style={{
                background: `conic-gradient(
                  var(--color-green-500) 0% ${confirmedPct}%,
                  var(--color-yellow-500) ${confirmedPct}% ${confirmedPct + pendingPct}%,
                  var(--color-blue-500) ${confirmedPct + pendingPct}% ${confirmedPct + pendingPct + completedPct}%,
                  var(--color-red-500) ${confirmedPct + pendingPct + completedPct}% 100%
                )`,
              }}
            >
              <div className="absolute inset-3 rounded-full bg-white flex items-center justify-center">
                <span className="text-2xl font-bold text-surface-900">{totalBookings}</span>
              </div>
            </div>
            <div className="flex-1 w-full space-y-2">
              {statusEntries.map(([key, cfg]) => {
                const count = bookingsByStatus[key] || 0;
                const pct = totalBookings ? ((count / totalBookings) * 100).toFixed(1) : '0';
                return (
                  <div key={key} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${cfg.bg}`} />
                      <span className="text-surface-600">{cfg.label}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-medium text-surface-900">{count}</span>
                      <span className="text-surface-400 w-10 text-right">{pct}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="font-display text-lg font-semibold text-surface-900 mb-6">Aperçu des paiements</h2>
          <div className="space-y-5">
            {[
              { label: 'Collecté', value: Number(payments.totalCollected || 0), color: 'bg-green-500' },
              { label: 'En attente', value: Number(payments.pending || 0), color: 'bg-yellow-500' },
              { label: 'Échoué', value: Number(payments.failed || 0), color: 'bg-red-500' },
              { label: 'Remboursé', value: Number(payments.refunded || 0), color: 'bg-blue-500' },
            ].map((item) => {
              const pct = payTotal ? (item.value / payTotal) * 100 : 0;
              return (
                <div key={item.label}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="text-surface-600">{item.label}</span>
                    <span className="font-medium text-surface-900">{formatFCFA(item.value)}</span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${item.color}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h2 className="font-display text-lg font-semibold text-surface-900 mb-4">Meilleures propriétés</h2>
          <div className="space-y-0">
            <div className="grid grid-cols-[2rem_1fr_6rem_7rem] gap-2 text-xs font-medium text-surface-400 uppercase tracking-wider pb-2 border-b border-surface-100">
              <span>#</span>
              <span>Propriété</span>
              <span className="text-right">Réserv.</span>
              <span className="text-right">Revenu</span>
            </div>
            {(stats.topProperties || []).map((prop: { title: string; bookingCount: number; totalRevenue: string }, i: number) => {
              const maxRev = Math.max(...(stats.topProperties || []).map((p: { totalRevenue: string }) => Number(p.totalRevenue)), 1);
              return (
                <div key={i} className="grid grid-cols-[2rem_1fr_6rem_7rem] gap-2 items-center py-3 border-b border-surface-50 last:border-0">
                  <span className="text-sm font-bold text-surface-300">{(i + 1).toString().padStart(2, '0')}</span>
                  <span className="text-sm text-surface-700 truncate">{prop.title}</span>
                  <span className="text-sm text-surface-700 text-right">{prop.bookingCount}</span>
                  <div className="flex items-center gap-2 justify-end">
                    <span className="text-sm font-medium text-surface-900">{formatFCFA(prop.totalRevenue)}</span>
                    <div className="w-12 h-1.5 rounded-full bg-surface-100 overflow-hidden shrink-0">
                      <div className="h-full rounded-full bg-brand-500" style={{ width: `${(Number(prop.totalRevenue) / maxRev) * 100}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
            {(!stats.topProperties || stats.topProperties.length === 0) && (
              <p className="text-sm text-surface-400 py-4 text-center">Aucune donnée</p>
            )}
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="font-display text-lg font-semibold text-surface-900 mb-4">Revenus mensuels</h2>
          <div className="flex items-end gap-2 h-40">
            {(stats.revenueByMonth || []).map((month: { month: string; revenue: number }, i: number) => {
              const heightPct = (Number(month.revenue) / maxRevenue) * 100;
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                  <span className="text-[10px] text-surface-400 leading-tight whitespace-nowrap">
                    {formatFCFA(month.revenue)}
                  </span>
                  <div
                    className="w-full rounded-t-md bg-brand-500 transition-all duration-500 min-h-[4px]"
                    style={{ height: `${Math.max(heightPct, 2)}%` }}
                  />
                  <span className="text-[10px] text-surface-400 font-medium">{month.month.slice(-2)}</span>
                </div>
              );
            })}
            {(!stats.revenueByMonth || stats.revenueByMonth.length === 0) && (
              <div className="flex-1 flex items-center justify-center">
                <p className="text-sm text-surface-400">Aucune donnée</p>
              </div>
            )}
          </div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h2 className="font-display text-lg font-semibold text-surface-900 mb-4">Réservations récentes</h2>
          <div className="space-y-3">
            {(stats.recentBookings || []).slice(0, 5).map((b: {
              id: string;
              property?: { title: string };
              guest?: { firstName: string; lastName: string };
              checkIn: string;
              checkOut: string;
              status: string;
              totalAmount: string;
            }) => (
              <div key={b.id} className="flex items-center justify-between py-2 border-b border-surface-50 last:border-0">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-surface-900 truncate">{b.property?.title || 'N/A'}</p>
                  <p className="text-xs text-surface-500 truncate">
                    {b.guest ? `${b.guest.firstName} ${b.guest.lastName}` : 'N/A'} · {b.checkIn} → {b.checkOut}
                  </p>
                </div>
                <div className="flex items-center gap-3 ml-3 shrink-0">
                  <Badge variant={
                    b.status === 'COMPLETED' ? 'success' :
                    b.status === 'CONFIRMED' ? 'primary' :
                    b.status === 'CANCELLED' ? 'danger' : 'warning'
                  }>
                    {statusConfig[b.status]?.label || b.status}
                  </Badge>
                  <span className="text-sm font-semibold text-surface-900">{formatFCFA(b.totalAmount)}</span>
                </div>
              </div>
            ))}
            {(!stats.recentBookings || stats.recentBookings.length === 0) && (
              <p className="text-sm text-surface-400 text-center py-4">Aucune réservation récente</p>
            )}
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="font-display text-lg font-semibold text-surface-900 mb-4">Utilisateurs récents</h2>
          <div className="space-y-3">
            {(stats.recentUsers || []).slice(0, 5).map((u: {
              id: string;
              firstName: string;
              lastName: string;
              email: string;
              avatarUrl?: string | null;
              role: string;
              createdAt: string;
            }) => (
              <div key={u.id} className="flex items-center gap-3 py-2 border-b border-surface-50 last:border-0">
                <Avatar src={u.avatarUrl} alt={`${u.firstName} ${u.lastName}`} size="sm" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-surface-900 truncate">{u.firstName} {u.lastName}</p>
                  <p className="text-xs text-surface-500 truncate">{u.email}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant={u.role === 'ADMIN' || u.role === 'SUPER_ADMIN' ? 'warning' : 'default'}>
                    {u.role === 'SUPER_ADMIN' ? 'Super admin' :
                     u.role === 'ADMIN' ? 'Admin' :
                     u.role === 'HOST' ? 'Hôte' : 'Voyageur'}
                  </Badge>
                  <span className="text-xs text-surface-400">{new Date(u.createdAt).toLocaleDateString('fr-FR')}</span>
                </div>
              </div>
            ))}
            {(!stats.recentUsers || stats.recentUsers.length === 0) && (
              <p className="text-sm text-surface-400 text-center py-4">Aucun utilisateur récent</p>
            )}
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <h2 className="font-display text-lg font-semibold text-surface-900 mb-4">Taux d&apos;occupation</h2>
        <div className="flex items-center gap-8">
          <div className="relative w-36 h-36 rounded-full shrink-0" style={{
            background: `conic-gradient(var(--color-brand-500) 0% ${occupancyRate}%, var(--color-surface-200) ${occupancyRate}% 100%)`,
          }}>
            <div className="absolute inset-3 rounded-full bg-white flex items-center justify-center flex-col">
              <span className="text-3xl font-bold text-surface-900">{occupancyRate}%</span>
              <span className="text-xs text-surface-400">moyen</span>
            </div>
          </div>
          <div className="text-sm text-surface-600 leading-relaxed">
            <p>Taux d&apos;occupation moyen sur l&apos;ensemble des propriétés.</p>
            <p className="mt-1">
              {occupancyRate >= 70
                ? 'Excellent taux d\'occupation'
                : occupancyRate >= 50
                  ? 'Taux d\'occupation satisfaisant'
                  : 'Taux d\'occupation faible'}
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
