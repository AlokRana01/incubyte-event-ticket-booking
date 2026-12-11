import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { AuthProvider } from '../src/context/AuthContext';
import { useAuth } from '../src/hooks/useAuth';
import * as authService from '../src/services/authService';
import { getStoredToken, setStoredToken } from '../src/utils/tokenStorage';

vi.mock('../src/services/authService');

function AuthProbe() {
  const { user, isAuthenticated, isAdmin, isLoading, login, register, logout } =
    useAuth();

  if (isLoading) return <div>Hydrating session...</div>;

  return (
    <div>
      <div data-testid="status">
        {isAuthenticated ? `logged-in:${user?.email}:${user?.role}` : 'logged-out'}
      </div>
      <div data-testid="is-admin">{String(isAdmin)}</div>
      <button
        type="button"
        onClick={() => login({ email: 'user@example.com', password: 'Password123!' })}
      >
        Do Login
      </button>
      <button
        type="button"
        onClick={() =>
          register({
            name: 'New User',
            email: 'new@example.com',
            password: 'Password123!',
          })
        }
      >
        Do Register
      </button>
      <button type="button" onClick={logout}>
        Do Logout
      </button>
    </div>
  );
}

describe('AuthContext', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.resetAllMocks();
  });

  it('hydrates authenticated user on mount when a valid token exists', async () => {
    setStoredToken('valid-token');
    vi.mocked(authService.getCurrentUser).mockResolvedValue({
      id: 'u-1',
      name: 'Admin User',
      email: 'admin@example.com',
      role: 'ADMIN',
      created_at: '2026-12-11T00:00:00Z',
    });

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent(
        'logged-in:admin@example.com:ADMIN',
      );
    });
    expect(screen.getByTestId('is-admin')).toHaveTextContent('true');
  });

  it('clears invalid stored token when /api/auth/me fails on hydration', async () => {
    setStoredToken('stale-token');
    vi.mocked(authService.getCurrentUser).mockRejectedValue({
      status: 401,
      message: 'Expired token',
    });

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('logged-out');
    });
    expect(getStoredToken()).toBeNull();
  });

  it('logs in, registers without role escalation, and logs out cleanly', async () => {
    const user = userEvent.setup();
    vi.mocked(authService.loginUser).mockResolvedValue({
      access_token: 'fresh-jwt',
      token_type: 'bearer',
    });
    vi.mocked(authService.getCurrentUser).mockResolvedValue({
      id: 'u-2',
      name: 'Regular User',
      email: 'user@example.com',
      role: 'USER',
      created_at: '2026-12-11T00:00:00Z',
    });
    vi.mocked(authService.registerUser).mockResolvedValue({
      id: 'u-3',
      name: 'New User',
      email: 'new@example.com',
      role: 'USER',
      created_at: '2026-12-11T00:00:00Z',
    });

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Do Register' }));
    expect(authService.registerUser).toHaveBeenCalledWith({
      name: 'New User',
      email: 'new@example.com',
      password: 'Password123!',
    });

    await user.click(screen.getByRole('button', { name: 'Do Login' }));
    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent(
        'logged-in:user@example.com:USER',
      );
    });
    expect(getStoredToken()).toBe('fresh-jwt');
    expect(screen.getByTestId('is-admin')).toHaveTextContent('false');

    await user.click(screen.getByRole('button', { name: 'Do Logout' }));
    expect(screen.getByTestId('status')).toHaveTextContent('logged-out');
    expect(getStoredToken()).toBeNull();
  });
});
