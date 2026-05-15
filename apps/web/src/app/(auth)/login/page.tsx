'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/stores/auth';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, isLoading, error, clearError } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setValidationErrors({});

    const errors: Record<string, string> = {};
    if (!email) errors.email = 'Email requis';
    if (!password) errors.password = 'Mot de passe requis';

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    try {
      await login({ email, password });
      const redirect = searchParams.get('redirect') || '/';
      router.push(redirect);
    } catch {
      // error is set in the store
    }
  };

  return (
    <Card className="p-8">
      <div className="text-center mb-8">
        <h1 className="text-2xl font-display font-bold text-surface-900">Connexion</h1>
        <p className="text-surface-500 mt-1">Connectez-vous à votre compte</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3">
            {error}
          </div>
        )}

        <Input
          id="email"
          type="email"
          label="Email"
          placeholder="vous@exemple.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={validationErrors.email}
          autoComplete="email"
        />

        <Input
          id="password"
          type="password"
          label="Mot de passe"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={validationErrors.password}
          autoComplete="current-password"
        />

        <Button type="submit" className="w-full" size="lg" disabled={isLoading}>
          {isLoading ? <Spinner size="sm" /> : 'Se connecter'}
        </Button>
      </form>

      <p className="text-center text-sm text-surface-500 mt-6">
        Pas encore de compte ?{' '}
        <Link href="/register" className="text-brand-600 hover:text-brand-700 font-medium">
          Créer un compte
        </Link>
      </p>
    </Card>
  );
}
