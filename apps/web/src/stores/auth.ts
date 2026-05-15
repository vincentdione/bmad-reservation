import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, LoginDto, RegisterDto, AuthTokens } from '@/types/auth';
import { api, ApiRequestError } from '@/lib/api';
import { setAuthCookie, removeAuthCookie } from '@/lib/cookies';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  login: (dto: LoginDto) => Promise<void>;
  register: (dto: RegisterDto) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<boolean>;
  updateTokens: (access: string, refresh: string) => void;
  setUser: (user: User) => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      login: async (dto: LoginDto) => {
        set({ isLoading: true, error: null });
        try {
          const data = await api.post<{
            user: User;
            accessToken: string;
            refreshToken: string;
          }>('/auth/login', dto);

          set({
            user: data.user,
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            isAuthenticated: true,
            isLoading: false,
          });
          setAuthCookie(data.accessToken);
        } catch (err) {
          const message = err instanceof ApiRequestError ? err.message : 'Erreur de connexion';
          set({ error: message, isLoading: false });
          throw err;
        }
      },

      register: async (dto: RegisterDto) => {
        set({ isLoading: true, error: null });
        try {
          const data = await api.post<{
            user: User;
            accessToken: string;
            refreshToken: string;
          }>('/auth/register', dto);

          set({
            user: data.user,
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            isAuthenticated: true,
            isLoading: false,
          });
          setAuthCookie(data.accessToken);
        } catch (err) {
          const message = err instanceof ApiRequestError ? err.message : "Erreur d'inscription";
          set({ error: message, isLoading: false });
          throw err;
        }
      },

      logout: async () => {
        const { accessToken, refreshToken } = get();
        try {
          await api.post('/auth/logout', { refreshToken });
        } catch {
          // even if the server call fails, clear local state
        }
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
          error: null,
        });
        removeAuthCookie();
      },

      refreshSession: async () => {
        const { refreshToken } = get();
        if (!refreshToken) return false;

        try {
          const data = await api.post<{ accessToken: string; refreshToken: string }>(
            '/auth/refresh',
            { refreshToken },
          );
          set({
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            isAuthenticated: true,
          });
          return true;
        } catch {
          set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false });
          return false;
        }
      },

      updateTokens: (access: string, refresh: string) => {
        set({ accessToken: access, refreshToken: refresh, isAuthenticated: true });
        setAuthCookie(access);
      },

      setUser: (user: User) => set({ user }),

      clearError: () => set({ error: null }),
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
);
