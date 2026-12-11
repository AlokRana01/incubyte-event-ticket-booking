import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { vi } from 'vitest';
import {
  apiClient,
  setUnauthorizedHandler,
} from '../src/services/apiClient';
import { getStoredToken, setStoredToken } from '../src/utils/tokenStorage';

describe('apiClient', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setUnauthorizedHandler(null);
  });

  it('attaches Bearer JWT token from storage to outgoing requests', () => {
    setStoredToken('jwt-sample-token');

    const handlers = (
      apiClient.interceptors.request as unknown as {
        handlers: Array<{
          fulfilled: (config: InternalAxiosRequestConfig) => InternalAxiosRequestConfig;
        }>;
      }
    ).handlers;

    const config: InternalAxiosRequestConfig = {
      headers: new AxiosHeaders(),
      url: '/api/events',
    };
    const result = handlers[0].fulfilled(config);

    expect(result.headers.Authorization).toBe('Bearer jwt-sample-token');
  });

  it('clears token and triggers unauthorized handler on 401 from protected endpoints', async () => {
    setStoredToken('expired-token');
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);

    const handlers = (
      apiClient.interceptors.response as unknown as {
        handlers: Array<{
          rejected: (error: unknown) => Promise<never>;
        }>;
      }
    ).handlers;

    const axiosError = new AxiosError(
      'Unauthorized',
      'ERR_BAD_REQUEST',
      { headers: new AxiosHeaders(), url: '/api/events' },
      null,
      {
        status: 401,
        statusText: 'Unauthorized',
        headers: new AxiosHeaders(),
        config: { headers: new AxiosHeaders(), url: '/api/events' },
        data: { detail: 'Could not validate credentials.' },
      },
    );

    await expect(handlers[0].rejected(axiosError)).rejects.toMatchObject({
      status: 401,
      message: 'Could not validate credentials.',
    });

    expect(getStoredToken()).toBeNull();
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('does not trigger unauthorized handler on 401 from /api/auth/login', async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);

    const handlers = (
      apiClient.interceptors.response as unknown as {
        handlers: Array<{
          rejected: (error: unknown) => Promise<never>;
        }>;
      }
    ).handlers;

    const axiosError = new AxiosError(
      'Unauthorized',
      'ERR_BAD_REQUEST',
      { headers: new AxiosHeaders(), url: '/api/auth/login' },
      null,
      {
        status: 401,
        statusText: 'Unauthorized',
        headers: new AxiosHeaders(),
        config: { headers: new AxiosHeaders(), url: '/api/auth/login' },
        data: { detail: 'Invalid email or password.' },
      },
    );

    await expect(handlers[0].rejected(axiosError)).rejects.toMatchObject({
      status: 401,
      message: 'Invalid email or password.',
    });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('normalizes 422 validation errors and network failures gracefully', async () => {
    const handlers = (
      apiClient.interceptors.response as unknown as {
        handlers: Array<{
          rejected: (error: unknown) => Promise<never>;
        }>;
      }
    ).handlers;

    const validationError = new AxiosError(
      'Unprocessable Entity',
      'ERR_BAD_REQUEST',
      { headers: new AxiosHeaders(), url: '/api/auth/register' },
      null,
      {
        status: 422,
        statusText: 'Unprocessable Entity',
        headers: new AxiosHeaders(),
        config: { headers: new AxiosHeaders(), url: '/api/auth/register' },
        data: {
          detail: [
            { loc: ['body', 'email'], msg: 'value is not a valid email address' },
          ],
        },
      },
    );

    await expect(handlers[0].rejected(validationError)).rejects.toMatchObject({
      status: 422,
      fieldErrors: { email: 'value is not a valid email address' },
    });

    const networkError = new AxiosError(
      'Network Error',
      'ERR_NETWORK',
      { headers: new AxiosHeaders(), url: '/api/auth/me' },
    );

    await expect(handlers[0].rejected(networkError)).rejects.toMatchObject({
      status: 0,
      isNetworkError: true,
    });
  });
});
