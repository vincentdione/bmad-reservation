import type { ApiResponse, ApiError, PaginatedData } from '@/types/api';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';

class ApiClient {
  private baseUrl: string;
  private getAccessToken: () => string | null;
  private getRefreshToken: () => string | null;
  private onTokenRefresh: ((access: string, refresh: string) => void) | null;
  private onAuthError: (() => void) | null;

  constructor() {
    this.baseUrl = BASE_URL;
    this.getAccessToken = () => null;
    this.getRefreshToken = () => null;
    this.onTokenRefresh = null;
    this.onAuthError = null;
  }

  setTokenGetter(
    access: () => string | null,
    refresh: () => string | null,
  ) {
    this.getAccessToken = access;
    this.getRefreshToken = refresh;
  }

  setTokenRefreshHandler(handler: (access: string, refresh: string) => void) {
    this.onTokenRefresh = handler;
  }

  setAuthErrorHandler(handler: () => void) {
    this.onAuthError = handler;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
  ): Promise<T> {
    const accessToken = this.getAccessToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (accessToken) {
      headers['Authorization'] = `Bearer ${accessToken}`;
    }

    let res = await fetch(`${this.baseUrl}${endpoint}`, { ...options, headers });

    if (res.status === 401 && this.getRefreshToken()) {
      const refreshed = await this.tryRefresh();
      if (refreshed) {
        headers['Authorization'] = `Bearer ${this.getAccessToken()}`;
        res = await fetch(`${this.baseUrl}${endpoint}`, { ...options, headers });
      } else {
        this.onAuthError?.();
        throw new ApiRequestError(401, 'SESSION_EXPIRED', 'Session expirée');
      }
    }

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      const err = body.error || body;
      throw new ApiRequestError(res.status, err.code, err.message || 'Erreur serveur', err.details);
    }

    if (res.status === 204) return undefined as T;

    const json: ApiResponse<T> = await res.json();
    return json.data;
  }

  private async tryRefresh(): Promise<boolean> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) return false;

    try {
      const res = await fetch(`${this.baseUrl}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (!res.ok) return false;

      const json: ApiResponse<{ accessToken: string; refreshToken: string }> = await res.json();
      this.onTokenRefresh?.(json.data.accessToken, json.data.refreshToken);
      return true;
    } catch {
      return false;
    }
  }

  get<T>(endpoint: string, params?: Record<string, string | number | boolean | string[] | undefined>) {
    return this.request<T>(this.buildUrl(endpoint, params));
  }

  async getPaginated<T>(
    endpoint: string,
    params?: Record<string, string | number | boolean | string[] | undefined>,
  ): Promise<PaginatedData<T>> {
    const res = await this.fetchRaw(this.buildUrl(endpoint, params));
    const json: ApiResponse<T[]> & { meta?: { cursor?: string; hasMore: boolean; total: number } } = await res.json();
    return {
      items: json.data || [],
      total: json.meta?.total ?? 0,
      hasMore: json.meta?.hasMore ?? false,
      cursor: json.meta?.cursor ?? undefined,
    };
  }

  private buildUrl(endpoint: string, params?: Record<string, string | number | boolean | string[] | undefined>): string {
    if (!params) return endpoint;
    const searchParams = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined) {
        if (Array.isArray(v)) {
          v.forEach((val) => searchParams.append(k, val));
        } else {
          searchParams.set(k, String(v));
        }
      }
    }
    const qs = searchParams.toString();
    return qs ? `${endpoint}?${qs}` : endpoint;
  }

  private async fetchRaw(url: string, options?: RequestInit): Promise<Response> {
    const accessToken = this.getAccessToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options?.headers as Record<string, string>),
    };
    if (accessToken) headers['Authorization'] = `Bearer ${accessToken}`;

    let res = await fetch(`${this.baseUrl}${url}`, { ...options, headers });

    if (res.status === 401 && this.getRefreshToken()) {
      const refreshed = await this.tryRefresh();
      if (refreshed) {
        headers['Authorization'] = `Bearer ${this.getAccessToken()}`;
        res = await fetch(`${this.baseUrl}${url}`, { ...options, headers });
      } else {
        this.onAuthError?.();
        throw new ApiRequestError(401, 'SESSION_EXPIRED', 'Session expirée');
      }
    }

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      const err = body.error || body;
      throw new ApiRequestError(res.status, err.code, err.message || 'Erreur serveur', err.details);
    }

    return res;
  }

  async upload<T>(endpoint: string, formData: FormData): Promise<T> {
    const accessToken = this.getAccessToken();
    const headers: Record<string, string> = {};
    if (accessToken) headers['Authorization'] = `Bearer ${accessToken}`;

    let res = await fetch(`${this.baseUrl}${endpoint}`, { method: 'POST', headers, body: formData });

    if (res.status === 401 && this.getRefreshToken()) {
      const refreshed = await this.tryRefresh();
      if (refreshed) {
        headers['Authorization'] = `Bearer ${this.getAccessToken()}`;
        res = await fetch(`${this.baseUrl}${endpoint}`, { method: 'POST', headers, body: formData });
      } else {
        this.onAuthError?.();
        throw new ApiRequestError(401, 'SESSION_EXPIRED', 'Session expirée');
      }
    }

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      const err = body.error || body;
      throw new ApiRequestError(res.status, err.code, err.message || 'Erreur upload', err.details);
    }

    if (res.status === 204) return undefined as T;

    const json: ApiResponse<T> = await res.json();
    return json.data;
  }

  post<T>(endpoint: string, body?: unknown) {
    return this.request<T>(endpoint, { method: 'POST', body: body ? JSON.stringify(body) : undefined });
  }

  patch<T>(endpoint: string, body?: unknown) {
    return this.request<T>(endpoint, { method: 'PATCH', body: body ? JSON.stringify(body) : undefined });
  }

  put<T>(endpoint: string, body?: unknown) {
    return this.request<T>(endpoint, { method: 'PUT', body: body ? JSON.stringify(body) : undefined });
  }

  delete<T = void>(endpoint: string) {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }
}

export class ApiRequestError extends Error {
  constructor(
    public statusCode: number,
    public code?: string,
    message?: string,
    public details?: string[],
  ) {
    super(message || 'Erreur de requête');
    this.name = 'ApiRequestError';
  }
}

export const api = new ApiClient();
