'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/auth';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';

export default function HostPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (isHydrated && isAuthenticated) {
      router.push('/dashboard/properties/new');
    }
  }, [isHydrated, isAuthenticated, router]);

  if (!isHydrated) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Spinner size="lg" />
      </div>
    );
  }

  if (isAuthenticated) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-50">
      <div className="bg-gradient-to-br from-brand-600 to-brand-800 text-white">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 text-center">
          <h1 className="font-display text-4xl sm:text-5xl font-bold">
            Devenir hôte sur Réservation
          </h1>
          <p className="mt-4 text-lg text-brand-200 max-w-2xl mx-auto">
            Partagez votre espace et générez des revenus en accueillant des voyageurs du monde entier.
          </p>
          <div className="mt-8">
            <Link href="/register?role=HOST">
              <Button size="xl" variant="luxury">
                Commencer
              </Button>
            </Link>
          </div>
          <p className="mt-4 text-sm text-brand-300">
            Déjà inscrit ?{' '}
            <Link href="/login" className="text-white underline hover:no-underline">
              Connectez-vous
            </Link>
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="font-display text-3xl font-bold text-surface-900 text-center mb-12">
          Pourquoi devenir hôte ?
        </h2>
        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              title: 'Gagnez de l\'argent',
              desc: 'Fixez vos propres tarifs et générez un revenu complémentaire en accueillant des voyageurs.',
              icon: '💰',
            },
            {
              title: 'Flexibilité totale',
              desc: 'Vous gérez votre calendrier comme vous le souhaitez. Réservez quand vous voulez.',
              icon: '📅',
            },
            {
              title: 'Protection incluse',
              desc: 'Bénéficiez d\'une assurance responsabilité civile et d\'une protection contre les dommages.',
              icon: '🛡️',
            },
          ].map((item) => (
            <Card key={item.title} variant="elevated" className="p-8 text-center">
              <div className="text-4xl mb-4">{item.icon}</div>
              <h3 className="font-display text-xl font-semibold text-surface-900 mb-2">{item.title}</h3>
              <p className="text-surface-500">{item.desc}</p>
            </Card>
          ))}
        </div>
      </div>

      <div className="flex justify-center gap-4 px-4 -mt-4">
        <Link
          href="/host/guide"
          className="inline-flex items-center gap-2 px-6 py-3 bg-white rounded-full shadow-sm border border-surface-200 text-surface-700 hover:border-brand-300 hover:text-brand-600 transition-all text-sm font-medium"
        >
          Guide de l&apos;hôte
          <span aria-hidden="true">&rarr;</span>
        </Link>
        <Link
          href="/host/insurance"
          className="inline-flex items-center gap-2 px-6 py-3 bg-white rounded-full shadow-sm border border-surface-200 text-surface-700 hover:border-brand-300 hover:text-brand-600 transition-all text-sm font-medium"
        >
          Assurance
          <span aria-hidden="true">&rarr;</span>
        </Link>
      </div>

      <div className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold text-surface-900 text-center mb-12">
            Comment ça marche
          </h2>
          <div className="grid md:grid-cols-4 gap-8">
            {[
              { step: '1', title: 'Inscrivez-vous', desc: 'Créez votre compte hôte en quelques minutes.' },
              { step: '2', title: 'Ajoutez votre bien', desc: 'Décrivez votre propriété, ajoutez des photos et fixez votre prix.' },
              { step: '3', title: 'Recevez des voyageurs', desc: 'Acceptez les réservations et accueillez vos hôtes.' },
              { step: '4', title: 'Soyez payé', desc: 'Recevez vos paiements rapidement et en toute sécurité.' },
            ].map((item) => (
              <div key={item.step} className="text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-brand-600 text-2xl font-bold">
                  {item.step}
                </div>
                <h3 className="font-display text-lg font-semibold text-surface-900 mb-1">{item.title}</h3>
                <p className="text-sm text-surface-500">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-surface-50 py-16 text-center">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold text-surface-900 mb-4">
            Prêt à commencer ?
          </h2>
          <p className="text-surface-500 mb-8 max-w-lg mx-auto">
            Rejoignez notre communauté d&apos;hôtes et commencez à accueillir des voyageurs dès aujourd&apos;hui.
          </p>
          <Link href="/register">
            <Button size="xl" variant="primary">
              Créer un compte hôte
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
