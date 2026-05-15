'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/Button';

export default function PropertiesError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-20 text-center">
      <div className="mx-auto max-w-md">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
          <svg className="h-8 w-8 text-red-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>
        <h2 className="text-xl font-semibold text-surface-900 mb-2">
          Une erreur est survenue
        </h2>
        <p className="text-surface-500 mb-6">
          Le chargement des propriétés a échoué. Veuillez réessayer.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Button onClick={reset} variant="primary">
            Réessayer
          </Button>
          <Link href="/">
            <Button variant="outline">Accueil</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}