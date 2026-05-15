'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/auth';
import { Spinner } from '@/components/ui/Spinner';
import { Card } from '@/components/ui/Card';
import { BuildingIcon, CalendarIcon, HeartIcon, StarIcon } from '@/components/ui/Icons';

export default function DashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  if (!user) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  const role = user.role;
  const isHost = role === 'HOST' || role === 'ADMIN' || role === 'SUPER_ADMIN';

  const stats = [
    { label: 'Réservations', value: '0', icon: <CalendarIcon className="h-5 w-5 text-brand-500" /> },
    ...(isHost ? [{ label: 'Propriétés', value: '0', icon: <BuildingIcon className="h-5 w-5 text-brand-500" /> }] : []),
    { label: 'Favoris', value: '0', icon: <HeartIcon className="h-5 w-5 text-brand-500" /> },
    { label: 'Avis', value: '0', icon: <StarIcon className="h-5 w-5 text-brand-500" /> },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-surface-900">
          Bonjour, {user.profile?.displayName || user.email}
        </h1>
        <p className="text-surface-500 mt-1">Bienvenue sur votre tableau de bord</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50">
                {stat.icon}
              </div>
              <div>
                <p className="text-2xl font-bold text-surface-900">{stat.value}</p>
                <p className="text-sm text-surface-500">{stat.label}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Card className="p-8 text-center">
        <h2 className="font-display text-xl font-semibold text-surface-900 mb-2">
          {isHost ? 'Gérez vos propriétés et réservations' : 'Explorez et réservez'}
        </h2>
        <p className="text-surface-500">
          Utilisez le menu de navigation pour accéder à vos différentes sections.
        </p>
      </Card>
    </div>
  );
}
