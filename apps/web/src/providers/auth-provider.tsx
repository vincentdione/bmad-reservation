'use client';

import { useEffect, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/auth';
import { api } from '@/lib/api';

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const qc = useQueryClient();
  const { accessToken, refreshToken, updateTokens, refreshSession, logout } =
    useAuthStore();

  useEffect(() => {
    api.setTokenGetter(
      () => useAuthStore.getState().accessToken,
      () => useAuthStore.getState().refreshToken,
    );
    api.setTokenRefreshHandler((access, refresh) => {
      useAuthStore.getState().updateTokens(access, refresh);
    });
    api.setAuthErrorHandler(() => {
      useAuthStore.getState().logout();
    });
  }, []);

  useEffect(() => {
    if (refreshToken && !accessToken) {
      refreshSession();
    }
  }, []);

  // Clear cached queries on login/logout
  useEffect(() => {
    qc.clear();
  }, [accessToken ? 'authenticated' : 'anonymous']);

  return <>{children}</>;
}
