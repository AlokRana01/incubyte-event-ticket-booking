import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import { AuthProvider } from '../src/context/AuthContext';
import { ToastProvider } from '../src/context/ToastContext';
import { EventsPage } from '../src/pages/events/EventsPage';
import * as authService from '../src/services/authService';
import * as bookingService from '../src/services/bookingService';
import * as eventService from '../src/services/eventService';
import type { BookingItem } from '../src/types/booking';
import type { EventItem } from '../src/types/event';
import { setStoredToken } from '../src/utils/tokenStorage';

vi.mock('../src/services/authService');
vi.mock('../src/services/eventService');
vi.mock('../src/services/bookingService');

const FUTURE_DATE = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

const SAMPLE_EVENT: EventItem = {
  id: 'evt-1',
  event_code: 'EVT-BOOK-01',
  name: 'Symphony Night',
  venue: 'Opera House',
  category: 'concert',
  event_date: FUTURE_DATE,
  ticket_price: '50.00',
  available_seats: 5,
  is_active: true,
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T10:00:00Z',
};

function renderBookingFlow() {
  setStoredToken('user-jwt');
  vi.mocked(authService.getCurrentUser).mockResolvedValue({
    id: 'u-1',
    name: 'Alice',
    email: 'alice@example.com',
    role: 'USER',
    created_at: '2026-12-01T00:00:00Z',
  });

  return render(
    <MemoryRouter initialEntries={['/events']}>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/events" element={<EventsPage />} />
            <Route path="/bookings" element={<div>My Bookings Destination</div>} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('Booking Workflow', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.resetAllMocks();
  });

  it('opens modal, updates total immediately, validates quantity, and confirms booking', async () => {
    const user = userEvent.setup();
    vi.mocked(eventService.getUpcomingEvents).mockResolvedValue([SAMPLE_EVENT]);

    const confirmedBooking: BookingItem = {
      id: 'bk-1',
      booking_reference: 'BKG-ABC123DEF456',
      user_id: 'u-1',
      event_id: 'evt-1',
      quantity: 2,
      unit_price: '50.00',
      total_amount: '100.00',
      booking_status: 'CONFIRMED',
      created_at: '2026-12-11T10:00:00Z',
      updated_at: '2026-12-11T10:00:00Z',
      event: {
        id: 'evt-1',
        event_code: 'EVT-BOOK-01',
        name: 'Symphony Night',
        venue: 'Opera House',
        category: 'concert',
        event_date: FUTURE_DATE,
        is_active: true,
      },
    };
    vi.mocked(bookingService.createBooking).mockResolvedValueOnce(confirmedBooking);

    renderBookingFlow();

    await waitFor(() => {
      expect(screen.getByText('Symphony Night')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /book tickets/i }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByText('$50.00')).toBeInTheDocument();

    // Invalid quantity > available seats
    const qtyInput = screen.getByLabelText(/number of tickets/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, '8');
    expect(
      screen.getByText(/only 5 seat\(s\) are currently available/i),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /confirm booking/i })).toBeDisabled();

    // Valid quantity = 2 updates preview total to $100.00
    await user.clear(qtyInput);
    await user.type(qtyInput, '2');
    expect(screen.getByText('$100.00')).toBeInTheDocument();

    vi.mocked(eventService.getUpcomingEvents).mockResolvedValueOnce([
      { ...SAMPLE_EVENT, available_seats: 3 },
    ]);

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(screen.getByText('BKG-ABC123DEF456')).toBeInTheDocument();
    });
    expect(bookingService.createBooking).toHaveBeenCalledWith({
      event_id: 'evt-1',
      quantity: 2,
    });
    expect(screen.getByText('3 seats available')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /view my bookings/i }));
    expect(screen.getByText('My Bookings Destination')).toBeInTheDocument();
  });

  it('prevents duplicate submissions and shows conflict errors without false confirmation', async () => {
    const user = userEvent.setup();
    vi.mocked(eventService.getUpcomingEvents).mockResolvedValue([SAMPLE_EVENT]);

    let rejectBooking!: (err: unknown) => void;
    vi.mocked(bookingService.createBooking).mockImplementationOnce(
      () =>
        new Promise((_, reject) => {
          rejectBooking = reject;
        }),
    );

    renderBookingFlow();

    await waitFor(() => {
      expect(screen.getByText('Symphony Night')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /book tickets/i }));
    const confirmBtn = screen.getByRole('button', { name: /confirm booking/i });
    await user.click(confirmBtn);

    expect(confirmBtn).toBeDisabled();
    expect(bookingService.createBooking).toHaveBeenCalledTimes(1);

    vi.mocked(eventService.getUpcomingEvents).mockResolvedValueOnce([
      { ...SAMPLE_EVENT, available_seats: 0 },
    ]);
    rejectBooking({
      status: 409,
      message: 'Insufficient seats available for this event.',
    });

    await waitFor(() => {
      expect(
        screen.getByText('Insufficient seats available for this event.'),
      ).toBeInTheDocument();
    });
    expect(screen.queryByText(/booking confirmed/i)).not.toBeInTheDocument();
  });
});
