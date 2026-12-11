import type {
  LoginRequest,
  RegisterRequest,
  TokenResponse,
  User,
} from '../types/auth';
import { apiClient } from './apiClient';

export async function registerUser(payload: RegisterRequest): Promise<User> {
  const { data } = await apiClient.post<User>('/api/auth/register', {
    name: payload.name,
    email: payload.email,
    password: payload.password,
  });
  return data;
}

export async function loginUser(payload: LoginRequest): Promise<TokenResponse> {
  const { data } = await apiClient.post<TokenResponse>('/api/auth/login', {
    email: payload.email,
    password: payload.password,
  });
  return data;
}

export async function getCurrentUser(): Promise<User> {
  const { data } = await apiClient.get<User>('/api/auth/me');
  return data;
}
