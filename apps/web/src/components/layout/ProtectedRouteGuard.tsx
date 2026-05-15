'use client';

import { useEffect, useState, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/auth';
import { Spinner } from '@/components/ui/Spinner';

interface ProtectedRouteGuardProps {
  children: ReactNode;
  fallback?: ReactNode;
}

/**
 * Client-side guard for protected routes.
 * Ensures user is authenticated before rendering children.
 * If not authenticated, redirects to login.
 */
export function ProtectedRouteGuard({ children, fallback }: ProtectedRouteGuardProps) {
  const router = useRouter();
  const { isAuthenticated, accessToken } = useAuthStore();
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    // Check authentication status after hydration
    const checkAuth = async () => {
      // Mark as hydrated
      setIsHydrated(true);
      
      // Give Zustand a moment to hydrate from localStorage
      await new Promise((resolve) => setTimeout(resolve, 50));
      
      const state = useAuthStore.getState();
      if (!state.isAuthenticated || !state.accessToken) {
        // Not authenticated, redirect to login
        router.push('/login?redirect=' + window.location.pathname);
      }
    };

    checkAuth();
  }, [router]);

  // While checking auth status, show fallback or spinner
  if (!isHydrated || !isAuthenticated || !accessToken) {
    return fallback || (
      <div className="flex items-center justify-center min-h-screen">
        <Spinner size="lg" />
      </div>
    );
  }

  return <>{children}</>;
}
