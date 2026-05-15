'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useAuthStore } from '@/stores/auth';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';

export default function ProfilePage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();
  const [isHydrated, setIsHydrated] = useState(false);
  const [firstName, setFirstName] = useState(user?.profile?.firstName || '');
  const [lastName, setLastName] = useState(user?.profile?.lastName || '');
  const [bio, setBio] = useState(user?.profile?.bio || '');

  // Hydration and auth check
  useEffect(() => {
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.push('/login?redirect=/dashboard/profile');
    }
  }, [isHydrated, isAuthenticated, router]);

  if (!isHydrated || !isAuthenticated || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-surface-900">Mon profil</h1>
        <p className="text-surface-500 mt-1">Gérez vos informations personnelles</p>
      </div>

      <Card className="p-6">
        <div className="flex items-center gap-6 mb-8">
          <Avatar
            src={user.profile?.avatarUrl || undefined}
            alt={user.profile?.displayName || user.email}
            size="xl"
          />
          <div>
            <h2 className="text-xl font-semibold text-surface-900">
              {user.profile?.displayName || 'Utilisateur'}
            </h2>
            <p className="text-surface-500 text-sm">{user.email}</p>
            <div className="flex gap-2 mt-2">
              <Badge variant={user.role === 'ADMIN' || user.role === 'SUPER_ADMIN' ? 'warning' : 'primary'}>
                {user.role}
              </Badge>
              <Badge variant={user.isVerified ? 'success' : 'default'}>
                {user.isVerified ? 'Vérifié' : 'Non vérifié'}
              </Badge>
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <Input
            id="firstName"
            label="Prénom"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
          />
          <Input
            id="lastName"
            label="Nom"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
          />
        </div>

        <div className="mt-4">
          <label htmlFor="bio" className="block text-sm font-medium text-surface-700 mb-1">
            Bio
          </label>
          <textarea
            id="bio"
            className="block w-full rounded-lg border border-surface-300 bg-white px-4 py-2.5 text-surface-900 placeholder:text-surface-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-400/20 transition-colors resize-none"
            rows={4}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          />
        </div>

        <div className="mt-6 flex justify-end">
          <Button>Enregistrer</Button>
        </div>
      </Card>
    </div>
  );
}
