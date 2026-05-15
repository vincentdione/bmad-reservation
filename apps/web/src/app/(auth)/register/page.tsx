'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/stores/auth';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';

export default function RegisterPage() {
  const router = useRouter();
  const { register, isLoading, error, clearError } = useAuthStore();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setValidationErrors({});

    const errors: Record<string, string> = {};
    if (!firstName.trim()) errors.firstName = 'Prénom requis';
    if (!lastName.trim()) errors.lastName = 'Nom requis';
    if (!email) errors.email = 'Email requis';
    if (password.length < 8) errors.password = '8 caractères minimum';
    if (password !== confirmPassword) errors.confirmPassword = 'Les mots de passe ne correspondent pas';

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    try {
      await register({ email, password, confirmPassword, firstName, lastName });
      router.push('/');
    } catch {
      // error is set in the store
    }
  };

  return (
    <Card className="p-8">
      <div className="text-center mb-8">
        <h1 className="text-2xl font-display font-bold text-surface-900">Inscription</h1>
        <p className="text-surface-500 mt-1">Créez votre compte</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <Input
            id="firstName"
            label="Prénom"
            placeholder="Jean"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            error={validationErrors.firstName}
            autoComplete="given-name"
          />
          <Input
            id="lastName"
            label="Nom"
            placeholder="Dupont"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            error={validationErrors.lastName}
            autoComplete="family-name"
          />
        </div>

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
          placeholder="8 caractères minimum"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={validationErrors.password}
          autoComplete="new-password"
        />

        <Input
          id="confirmPassword"
          type="password"
          label="Confirmer le mot de passe"
          placeholder="••••••••"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          error={validationErrors.confirmPassword}
          autoComplete="new-password"
        />

        <Button type="submit" className="w-full" size="lg" disabled={isLoading}>
          {isLoading ? <Spinner size="sm" /> : 'Créer mon compte'}
        </Button>
      </form>

      <p className="text-center text-sm text-surface-500 mt-6">
        Déjà un compte ?{' '}
        <Link href="/login" className="text-brand-600 hover:text-brand-700 font-medium">
          Se connecter
        </Link>
      </p>
    </Card>
  );
}
