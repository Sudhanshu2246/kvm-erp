import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { API_BASE_URL } from '@/utils/constants';
import type { ApiEnvelope, AuthUser } from '@/types';

interface RetryConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

interface AuthBridge {
  getToken: () => string | null;
  onRefreshed: (payload: { accessToken: string; user: AuthUser }) => void;
  onRefreshFailed: () => void;
}

let bridge: AuthBridge = {
  getToken: () => null,
  onRefreshed: () => {},
  onRefreshFailed: () => {},
};

export function registerAuthBridge(nextBridge: AuthBridge) {
  bridge = nextBridge;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = bridge.getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryConfig | undefined;
    if (!originalRequest || error.response?.status !== 401 || originalRequest._retry) {
      return Promise.reject(error);
    }

    const url = originalRequest.url || '';
    if (url.includes('/auth/login') || url.includes('/auth/refresh')) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    if (!refreshPromise) {
      refreshPromise = axios
        .post<ApiEnvelope<{ accessToken: string; user: AuthUser }>>(
          `${API_BASE_URL}/auth/refresh`,
          {},
          { withCredentials: true }
        )
        .then((res) => {
          const { accessToken, user } = res.data.data;
          bridge.onRefreshed({ accessToken, user });
          return accessToken;
        })
        .catch(() => {
          bridge.onRefreshFailed();
          return null;
        })
        .finally(() => {
          refreshPromise = null;
        });
    }

    const newToken = await refreshPromise;
    if (!newToken) {
      return Promise.reject(error);
    }

    originalRequest.headers.Authorization = `Bearer ${newToken}`;
    return apiClient(originalRequest);
  }
);
