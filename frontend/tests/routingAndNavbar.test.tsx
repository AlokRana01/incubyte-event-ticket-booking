import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { AuthProvider } from '../src/context/AuthContext';
import { ToastProvider } from '../src/context/ToastContext';
import { AppRouter } from '../src/routes/AppRouter';
import * as authService from '../src/services/authService';
import * as eventService from '../src/services/eventService';
import { setStoredToken } from '../src/utils/tokenStorage';

vi.mock('../src/services/authService');
vi.mock('../src/services/eventService');

function renderAppAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ToastProvider>
        <AuthProvider>
          <AppRouter />
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('Routing, Guards, and Navbar', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.resetAllMocks();
    vi.mocked(eventService.getUpcomingEvents).mockResolvedValue([]);
    vi.mocked(eventService.getAdminEvents).mockResolvedValue([]);
  });

  it('redirects unauthenticated users from protected and admin routes to /login', async () => {
    renderAppAt('/events');
    expect(
      await screen.findByRole('heading', { name: /sign in to eventpass/i }),
    ).toBeInTheDocument();

    renderAppAt('/admin/events');
    expect(
      screen.getAllByRole('heading', { name: /sign in to eventpass/i }).length,
    ).toBeGreaterThan(0);
  });

  it('blocks USER accounts from /admin/events and hides admin navigation', async () => {
    const user = userEvent.setup();
    setStoredToken('user-jwt');
    vi.mocked(authService.getCurrentUser).mockResolvedValue({
      id: 'u-1',
      name: 'Normal User',
      email: 'user@example.com',
      role: 'USER',
      created_at: '2026-12-11T00:00:00Z',
    });

    renderAppAt('/admin/events');

    await waitFor(
      () => {
        expect(
          screen.getByRole('heading', { name: /upcoming events/i }),
        ).toBeInTheDocument();
      },
      { timeout: 5000 },
    );
    expect(
      screen.getByText(/administrator access is required/i),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /admin events/i })).not.toBeInTheDocument();

    // Mobile menu also omits Admin Events and supports logout
    await user.click(screen.getByRole('button', { name: /open navigation menu/i }));
    expect(screen.getByRole('navigation', { name: /mobile navigation/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /admin events/i })).not.toBeInTheDocument();
  });

  it('allows ADMIN accounts onto /admin/events, shows Admin link, and logs out', async () => {
    const user = userEvent.setup();
    setStoredToken('admin-jwt');
    vi.mocked(authService.getCurrentUser).mockResolvedValue({
      id: 'a-1',
      name: 'Site Admin',
      email: 'admin@example.com',
      role: 'ADMIN',
      created_at: '2026-12-11T00:00:00Z',
    });

    renderAppAt('/admin/events');

    await waitFor(
      () => {
        expect(
          screen.getByRole('heading', { name: /admin event management/i }),
        ).toBeInTheDocument();
      },
      { timeout: 5000 },
    );
    expect(screen.getByRole('link', { name: /admin events/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /logout/i }));
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /sign in to eventpass/i }),
      ).toBeInTheDocument();
    });
  });

  it('renders NotFoundPage for unknown routes', () => {
    renderAppAt('/does-not-exist');
    expect(screen.getByRole('heading', { name: /page not found/i })).toBeInTheDocument();
  });
});
