import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import { AuthProvider } from '../src/context/AuthContext';
import { ToastProvider } from '../src/context/ToastContext';
import { LoginPage } from '../src/pages/auth/LoginPage';
import { RegisterPage } from '../src/pages/auth/RegisterPage';
import * as authService from '../src/services/authService';

vi.mock('../src/services/authService');

function renderWithProviders(initialPath: string) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/events" element={<div>Events Destination</div>} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('LoginPage and RegisterPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.resetAllMocks();
  });

  it('validates required login inputs and toggles password visibility', async () => {
    const user = userEvent.setup();
    renderWithProviders('/login');

    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(screen.getByText('Email is required.')).toBeInTheDocument();
    expect(screen.getByText('Password is required.')).toBeInTheDocument();

    const passwordInput = screen.getByLabelText(/password/i, { selector: 'input' });
    expect(passwordInput).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: /show password/i }));
    expect(passwordInput).toHaveAttribute('type', 'text');
  });

  it('submits login credentials and displays API errors on failure', async () => {
    const user = userEvent.setup();
    vi.mocked(authService.loginUser).mockRejectedValueOnce({
      status: 401,
      message: 'Invalid email or password.',
    });

    renderWithProviders('/login');

    await user.type(screen.getByLabelText(/email address/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/password/i, { selector: 'input' }), 'WrongPass1!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText('Invalid email or password.')).toBeInTheDocument();
    });

    vi.mocked(authService.loginUser).mockResolvedValueOnce({
      access_token: 'token-ok',
      token_type: 'bearer',
    });
    vi.mocked(authService.getCurrentUser).mockResolvedValueOnce({
      id: 'u-1',
      name: 'Alice',
      email: 'alice@example.com',
      role: 'USER',
      created_at: '2026-12-11T00:00:00Z',
    });

    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText('Events Destination')).toBeInTheDocument();
    });
  });

  it('validates registration fields and redirects to login after registration', async () => {
    const user = userEvent.setup();
    vi.mocked(authService.registerUser).mockResolvedValueOnce({
      id: 'u-9',
      name: 'Bob',
      email: 'bob@example.com',
      role: 'USER',
      created_at: '2026-12-11T00:00:00Z',
    });

    renderWithProviders('/register');

    await user.type(screen.getByLabelText(/full name/i), 'Bob');
    await user.type(screen.getByLabelText(/email address/i), 'bob@example.com');
    await user.type(screen.getByLabelText(/password/i, { selector: 'input' }), 'short');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(
      screen.getByText('Password must be at least 8 characters.'),
    ).toBeInTheDocument();

    const pwdInput = screen.getByLabelText(/password/i, { selector: 'input' });
    await user.clear(pwdInput);
    await user.type(pwdInput, 'StrongPass123!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /sign in to eventpass/i }),
      ).toBeInTheDocument();
    });
    expect(authService.registerUser).toHaveBeenCalledWith({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'StrongPass123!',
    });
  });
});
