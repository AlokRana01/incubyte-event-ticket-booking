import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { normalizeApiError } from '../utils/errorParser';
import { clearStoredToken, getStoredToken } from '../utils/tokenStorage';

const DEFAULT_API_BASE_URL = 'http://localhost:8000';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.trim() || DEFAULT_API_BASE_URL;

type UnauthorizedHandler = () => void;

let unauthorizedHandler: UnauthorizedHandler | null = null;
let isHandlingUnauthorized = false;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

const AUTH_PUBLIC_PATHS = ['/api/auth/login', '/api/auth/register'];

function isPublicAuthRequest(url?: string): boolean {
  if (!url) return false;
  return AUTH_PUBLIC_PATHS.some((path) => url.includes(path));
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url;

    if (status === 401 && !isPublicAuthRequest(requestUrl)) {
      clearStoredToken();
      if (unauthorizedHandler && !isHandlingUnauthorized) {
        isHandlingUnauthorized = true;
        try {
          unauthorizedHandler();
        } finally {
          queueMicrotask(() => {
            isHandlingUnauthorized = false;
          });
        }
      }
    }

    return Promise.reject(normalizeApiError(error));
  },
);
