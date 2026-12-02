import type { RefreshResponse } from '@oficina/shared';
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '../../store/authStore';
import { tokenStorage } from '../tokenStorage';

export const baseURL = process.env.EXPO_PUBLIC_API_URL;

// Rotas de auth nunca disparam o fluxo de refresh: um 401 aqui é
// "credenciais inválidas"/"token de refresh expirado", não um access token
// expirado que valha a pena tentar renovar.
const AUTH_ROUTES_WITHOUT_REFRESH = ['/auth/login', '/auth/refresh', '/auth/logout'];

export const apiClient = axios.create({ baseURL });

apiClient.interceptors.request.use(async (config) => {
  const accessToken = await tokenStorage.getAccessToken();
  if (accessToken) {
    config.headers.set('Authorization', `Bearer ${accessToken}`);
  }
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = await tokenStorage.getRefreshToken();
  if (!refreshToken) return null;

  try {
    const { data } = await axios.post<RefreshResponse>(`${baseURL}/auth/refresh`, { refreshToken });
    await tokenStorage.setTokens(data.accessToken, data.refreshToken);
    return data.accessToken;
  } catch {
    await tokenStorage.clear();
    useAuthStore.getState().signOut();
    return null;
  }
}

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    const isAuthRoute = AUTH_ROUTES_WITHOUT_REFRESH.some((route) => originalRequest?.url?.includes(route));

    if (error.response?.status === 401 && originalRequest && !isAuthRoute && !originalRequest._retry) {
      originalRequest._retry = true;

      refreshPromise ??= refreshAccessToken().finally(() => {
        refreshPromise = null;
      });
      const newAccessToken = await refreshPromise;

      if (newAccessToken) {
        originalRequest.headers.set('Authorization', `Bearer ${newAccessToken}`);
        return apiClient(originalRequest);
      }
    }

    return Promise.reject(error);
  },
);
