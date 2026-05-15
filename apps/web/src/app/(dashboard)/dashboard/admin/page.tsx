'use client';

import { useAuthStore } from '@/stores/auth';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { UserIcon, BuildingIcon, ShieldIcon, AlertCircleIcon, CalendarIcon, StarIcon } from '@/components/ui/Icons';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export default function AdminDashboardPage() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';

  const { data: stats } = useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: () => api.get<{
      totalUsers: number; totalHosts: number; totalProperties: number;
      totalBookings: number; pendingProperties: number; openReports: number;
    }>('/admin/stats'),
    enabled: isAdmin,
  });

  if (!isAdmin) {
    return (
      <Card className="p-12 text-center">
        <ShieldIcon className="h-12 w-12 text-surface-300 mx-auto mb-4" />
        <h2 className="text-lg font-semibold text-surface-900 mb-1">Accès restreint</h2>
        <p className="text-surface-500">Vous devez être administrateur pour accéder à cette page.</p>
      </Card>
    );
  }

  const statCards = [
    { label: 'Utilisateurs', value: stats?.totalUsers ?? '—', icon: <UserIcon className="h-5 w-5 text-brand-500" /> },
    { label: 'Hôtes', value: stats?.totalHosts ?? '—', icon: <UserIcon className="h-5 w-5 text-brand-500" /> },
    { label: 'Propriétés', value: stats?.totalProperties ?? '—', icon: <BuildingIcon className="h-5 w-5 text-brand-500" /> },
    { label: 'Réservations', value: stats?.totalBookings ?? '—', icon: <CalendarIcon className="h-5 w-5 text-brand-500" /> },
    { label: 'En attente', value: stats?.pendingProperties ?? '—', icon: <AlertCircleIcon className="h-5 w-5 text-yellow-500" /> },
    { label: 'Signalements', value: stats?.openReports ?? '—', icon: <AlertCircleIcon className="h-5 w-5 text-red-500" /> },
  ];

  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center gap-3">
          <h1 className="font-display text-2xl font-bold text-surface-900">Administration</h1>
          <Badge variant="warning">{user?.role}</Badge>
        </div>
        <p className="text-surface-500 mt-1">Gestion complète de la plateforme</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map((s) => (
          <Card key={s.label} className="p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50">{s.icon}</div>
              <div>
                <p className="text-2xl font-bold text-surface-900">{s.value}</p>
                <p className="text-sm text-surface-500">{s.label}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h2 className="font-display text-lg font-semibold text-surface-900 mb-4">Modération</h2>
          <div className="space-y-3">
            <AdminAction href="#" label="Propriétés en attente" desc={`${stats?.pendingProperties || 0} annonces à valider`} />
            <AdminAction href="#" label="Signalements ouverts" desc={`${stats?.openReports || 0} signalements à traiter`} />
            <AdminAction href="#" label="Litiges" desc="Litiges entre hôtes et voyageurs" />
            <AdminAction href="#" label="Avis signalés" desc="Avis nécessitant une vérification" />
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="font-display text-lg font-semibold text-surface-900 mb-4">Gestion</h2>
          <div className="space-y-3">
            <AdminAction href="#" label="Utilisateurs" desc="Gérer les comptes et les rôles" />
            <AdminAction href="#" label="Hôtes" desc="Vérifier et gérer les hôtes" />
            <AdminAction href="#" label="Propriétés" desc="Toutes les annonces" />
            <AdminAction href="#" label="Transactions" desc="Paiements et remboursements" />
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="font-display text-lg font-semibold text-surface-900 mb-4">Activité récente</h2>
          <div className="space-y-3">
            {[
              { action: 'Connexion admin', time: 'Il y a 5 min' },
              { action: 'Nouvel utilisateur inscrit', time: 'Il y a 15 min' },
              { action: 'Propriété publiée', time: 'Il y a 1h' },
            ].map((a, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-surface-100 last:border-0">
                <p className="text-sm text-surface-700">{a.action}</p>
                <span className="text-xs text-surface-400">{a.time}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="font-display text-lg font-semibold text-surface-900 mb-4">Plateforme</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-surface-500">Version</span><span className="text-surface-700">1.0.0</span></div>
            <div className="flex justify-between"><span className="text-surface-500">Environnement</span><span className="text-surface-700">Développement</span></div>
            <div className="flex justify-between"><span className="text-surface-500">Base de données</span><span className="text-surface-700">PostgreSQL 16</span></div>
            <div className="flex justify-between"><span className="text-surface-500">Cache</span><span className="text-surface-700">Redis 7</span></div>
          </div>
        </Card>
      </div>
    </div>
  );
}

function AdminAction({ href, label, desc }: { href: string; label: string; desc: string }) {
  return (
    <button className="w-full text-left p-3 rounded-xl hover:bg-surface-50 transition-colors">
      <p className="font-medium text-surface-900 text-sm">{label}</p>
      <p className="text-xs text-surface-500 mt-0.5">{desc}</p>
    </button>
  );
}
