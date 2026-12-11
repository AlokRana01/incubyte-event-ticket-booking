import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { AuthProvider } from '../src/context/AuthContext';
import { ToastProvider } from '../src/context/ToastContext';
import { BookingsPage } from '../src/pages/bookings/BookingsPage';
import * as authService from '../src/services/authService';
import * as bookingService from '../src/services/bookingService';
import type { BookingItem } from '../src/types/booking';
import { setStoredToken } from '../src/utils/tokenStorage';

vi.mock('../src/services/authService');
vi.mock('../src/services/bookingService');

const FUTURE_DATE = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const PAST_DATE = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

const SAMPLE_BOOKINGS: BookingItem[] = [
  {
    id: 'bk-1',
    booking_reference: 'BKG-FUTURE1',
    user_id: 'u-1',
    event_id: 'evt-1',
    quantity: 2,
    unit_price: '50.00',
    total_amount: '100.00',
    booking_status: 'CONFIRMED',
    created_at: '2026-12-10T10:00:00Z',
    updated_at: '2026-12-10T10:00:00Z',
    event: {
      id: 'evt-1',
      event_code: 'EVT-FUT-1',
      name: 'Upcoming Concert',
      venue: 'Main Arena',
      category: 'concert',
      event_date: FUTURE_DATE,
      is_active: true,
    },
  },
  {
    id: 'bk-2',
    booking_reference: 'BKG-PAST1',
    user_id: 'u-1',
    event_id: 'evt-2',
    quantity: 1,
    unit_price: '40.00',
    total_amount: '40.00',
    booking_status: 'CONFIRMED',
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-01T10:00:00Z',
    event: {
      id: 'evt-2',
      event_code: 'EVT-PAST-1',
      name: 'Past Theater Show',
      venue: 'Legacy Hall',
      category: 'theatre',
      event_date: PAST_DATE,
      is_active: true,
    },
  },
  {
    id: 'bk-3',
    booking_reference: 'BKG-CANC1',
    user_id: 'u-1',
    event_id: 'evt-3',
    quantity: 3,
    unit_price: '30.00',
    total_amount: '90.00',
    booking_status: 'CANCELLED',
    created_at: '2026-12-05T10:00:00Z',
    updated_at: '2026-12-06T10:00:00Z',
    event: {
      id: 'evt-3',
      event_code: 'EVT-CANC-1',
      name: 'Cancelled Sports Game',
      venue: 'Stadium',
      category: 'sports',
      event_date: FUTURE_DATE,
      is_active: true,
    },
  },
];

function renderMyBookings() {
  setStoredToken('user-jwt');
  vi.mocked(authService.getCurrentUser).mockResolvedValue({
    id: 'u-1',
    name: 'Alice',
    email: 'alice@example.com',
    role: 'USER',
    created_at: '2026-12-01T00:00:00Z',
  });

  return render(
    <MemoryRouter>
      <ToastProvider>
        <AuthProvider>
          <BookingsPage />
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('My Bookings and Cancellation', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.resetAllMocks();
  });

  it('displays bookings, filters by status tabs, and enforces cancellation eligibility', async () => {
    const user = userEvent.setup();
    vi.mocked(bookingService.getMyBookings).mockResolvedValue(SAMPLE_BOOKINGS);

    renderMyBookings();

    await waitFor(() => {
      expect(screen.getByText('Upcoming Concert')).toBeInTheDocument();
    });
    expect(screen.getByText('Past Theater Show')).toBeInTheDocument();
    expect(screen.getByText('Cancelled Sports Game')).toBeInTheDocument();

    // Only the future CONFIRMED booking has an enabled Cancel Booking button
    const cancelBtns = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelBtns).toHaveLength(1);
    expect(cancelBtns[0]).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Cannot Cancel' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancelled' })).toBeDisabled();

    // Filter tabs
    await user.click(screen.getByRole('tab', { name: /cancelled \(1\)/i }));
    expect(screen.getByText('Cancelled Sports Game')).toBeInTheDocument();
    expect(screen.queryByText('Upcoming Concert')).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /confirmed \(2\)/i }));
    expect(screen.getByText('Upcoming Concert')).toBeInTheDocument();
    expect(screen.queryByText('Cancelled Sports Game')).not.toBeInTheDocument();
  });

  it('cancels an eligible booking and handles 409 already-cancelled conflict cleanly', async () => {
    const user = userEvent.setup();
    vi.mocked(bookingService.getMyBookings).mockResolvedValueOnce([SAMPLE_BOOKINGS[0]]);
    vi.mocked(bookingService.cancelBooking).mockResolvedValueOnce({
      ...SAMPLE_BOOKINGS[0],
      booking_status: 'CANCELLED',
    });
    vi.mocked(bookingService.getMyBookings).mockResolvedValueOnce([
      { ...SAMPLE_BOOKINGS[0], booking_status: 'CANCELLED' },
    ]);

    renderMyBookings();

    await waitFor(() => {
      expect(screen.getByText('Upcoming Concert')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /cancel booking/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm cancellation/i }));

    await waitFor(() => {
      expect(bookingService.cancelBooking).toHaveBeenCalledWith('bk-1');
    });
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
    });
  });

  it('handles cancellation conflict errors and empty state', async () => {
    const user = userEvent.setup();
    vi.mocked(bookingService.getMyBookings).mockResolvedValueOnce([SAMPLE_BOOKINGS[0]]);
    vi.mocked(bookingService.cancelBooking).mockRejectedValueOnce({
      status: 409,
      message: 'Booking is already cancelled.',
    });
    vi.mocked(bookingService.getMyBookings).mockResolvedValueOnce([]);

    renderMyBookings();

    await waitFor(() => {
      expect(screen.getByText('Upcoming Concert')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /cancel booking/i }));
    await user.click(screen.getByRole('button', { name: /confirm cancellation/i }));

    await waitFor(() => {
      expect(screen.getByText('Booking is already cancelled.')).toBeInTheDocument();
    });
  });
});
