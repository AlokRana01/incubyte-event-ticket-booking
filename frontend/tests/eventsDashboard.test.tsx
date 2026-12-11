import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import { AuthProvider } from '../src/context/AuthContext';
import { ToastProvider } from '../src/context/ToastContext';
import { EventDetailsPage } from '../src/pages/events/EventDetailsPage';
import { EventsPage } from '../src/pages/events/EventsPage';
import * as authService from '../src/services/authService';
import * as eventService from '../src/services/eventService';
import type { EventItem } from '../src/types/event';
import { setStoredToken } from '../src/utils/tokenStorage';

vi.mock('../src/services/authService');
vi.mock('../src/services/eventService');

const FUTURE_DATE = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const PAST_DATE = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

const SAMPLE_EVENTS: EventItem[] = [
  {
    id: 'evt-1',
    event_code: 'EVT-ROCK-01',
    name: 'Rock Symphony Live',
    venue: 'Grand Arena',
    category: 'concert',
    event_date: FUTURE_DATE,
    ticket_price: '75.00',
    available_seats: 25,
    is_active: true,
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-01T10:00:00Z',
  },
  {
    id: 'evt-2',
    event_code: 'EVT-SOLD-02',
    name: 'Sold Out Tech Conf',
    venue: 'Expo Center',
    category: 'conference',
    event_date: FUTURE_DATE,
    ticket_price: '120.00',
    available_seats: 0,
    is_active: true,
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-01T10:00:00Z',
  },
  {
    id: 'evt-3',
    event_code: 'EVT-PAST-03',
    name: 'Started Derby Match',
    venue: 'City Stadium',
    category: 'sports',
    event_date: PAST_DATE,
    ticket_price: '45.00',
    available_seats: 15,
    is_active: true,
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-01T10:00:00Z',
  },
];

function renderEventsApp(initialPath: string = '/events') {
  setStoredToken('user-jwt');
  vi.mocked(authService.getCurrentUser).mockResolvedValue({
    id: 'u-1',
    name: 'Alice',
    email: 'alice@example.com',
    role: 'USER',
    created_at: '2026-12-01T00:00:00Z',
  });

  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/events" element={<EventsPage />} />
            <Route path="/events/:eventId" element={<EventDetailsPage />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('Events Dashboard and Event Details', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.resetAllMocks();
  });

  it('loads upcoming events, shows eligibility states, and disables booking for sold-out/started events', async () => {
    vi.mocked(eventService.getUpcomingEvents).mockResolvedValue(SAMPLE_EVENTS);

    renderEventsApp();

    await waitFor(() => {
      expect(screen.getByText('Rock Symphony Live')).toBeInTheDocument();
    });
    expect(screen.getByText('Sold Out Tech Conf')).toBeInTheDocument();
    expect(screen.getByText('Started Derby Match')).toBeInTheDocument();

    const bookButtons = screen.getAllByRole('button', { name: /book tickets/i });
    expect(bookButtons).toHaveLength(1);
    expect(bookButtons[0]).toBeEnabled();

    expect(screen.getByRole('button', { name: 'Sold Out' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Started' })).toBeDisabled();
  });

  it('supports search, category, price, date range filtering, and clearing filters', async () => {
    const user = userEvent.setup();
    vi.mocked(eventService.getUpcomingEvents).mockResolvedValue(SAMPLE_EVENTS);
    vi.mocked(eventService.searchUpcomingEvents).mockResolvedValue([SAMPLE_EVENTS[0]]);

    renderEventsApp();

    await waitFor(() => {
      expect(screen.getByText('Rock Symphony Live')).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/search event/i), 'Symphony');
    await waitFor(() => {
      expect(eventService.searchUpcomingEvents).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Symphony' }),
      );
    });

    await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
    await waitFor(() => {
      expect(eventService.searchUpcomingEvents).toHaveBeenCalledWith(
        expect.objectContaining({ category: 'concert' }),
      );
    });

    await user.type(screen.getByLabelText(/min price/i), '50');
    await user.type(screen.getByLabelText(/max price/i), '100');
    expect(screen.getByText('Min: ₹50')).toBeInTheDocument();
    expect(screen.getByText('Max: ₹100')).toBeInTheDocument();
    await waitFor(() => {
      expect(eventService.searchUpcomingEvents).toHaveBeenCalledWith(
        expect.objectContaining({ min_price: '50', max_price: '100' }),
      );
    });

    await user.type(screen.getByLabelText(/from date/i), '2026-12-12');
    await user.type(screen.getByLabelText(/to date/i), '2026-12-20');
    await waitFor(() => {
      expect(eventService.searchUpcomingEvents).toHaveBeenCalledWith(
        expect.objectContaining({
          start_date: '2026-12-12T00:00:00Z',
          end_date: '2026-12-20T23:59:59Z',
        }),
      );
    });

    // Clear filters triggers fresh upcoming events call
    await user.click(screen.getByRole('button', { name: /clear filters/i }));
    await waitFor(() => {
      expect(eventService.getUpcomingEvents).toHaveBeenCalledTimes(2);
    });
  }, 15000);

  it('validates inverted date ranges and renders empty and error states cleanly', async () => {
    const user = userEvent.setup();
    vi.mocked(eventService.getUpcomingEvents).mockRejectedValueOnce({
      status: 500,
      message: 'Backend unavailable',
    });

    renderEventsApp();

    await waitFor(() => {
      expect(screen.getByText('Backend unavailable')).toBeInTheDocument();
    });

    vi.mocked(eventService.getUpcomingEvents).mockResolvedValueOnce([]);
    vi.mocked(eventService.searchUpcomingEvents).mockResolvedValue([]);
    await user.click(screen.getByRole('button', { name: /try again/i }));

    await waitFor(() => {
      expect(screen.getByText(/no upcoming events available/i)).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/from date/i), '2026-12-25');
    await user.type(screen.getByLabelText(/to date/i), '2026-12-20');
    expect(
      screen.getByText('Start date must be on or before end date.'),
    ).toBeInTheDocument();
  });

  it('opens floating event details modal and preserves search filter state on close', async () => {
    const user = userEvent.setup();
    vi.mocked(eventService.getUpcomingEvents).mockResolvedValue(SAMPLE_EVENTS);
    vi.mocked(eventService.searchUpcomingEvents).mockResolvedValue([SAMPLE_EVENTS[0]]);

    renderEventsApp();

    await waitFor(() => {
      expect(screen.getByText('Rock Symphony Live')).toBeInTheDocument();
    });

    const searchInput = screen.getByLabelText(/search event/i);
    await user.type(searchInput, 'Rock');

    await waitFor(() => {
      expect(eventService.searchUpcomingEvents).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Rock' }),
      );
    });

    await user.click(screen.getAllByRole('button', { name: /view details/i })[0]);

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/event code: evt-rock-01/i)).toBeInTheDocument();
    expect(within(dialog).getByText('Grand Arena')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: /^close$/i }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    expect(screen.getByLabelText(/search event/i)).toHaveValue('Rock');
    expect(screen.getByText('Rock Symphony Live')).toBeInTheDocument();
    expect(eventService.getUpcomingEvents).toHaveBeenCalledTimes(1);
  });

  it('supports direct Event Details route and navigation back to the dashboard', async () => {
    const user = userEvent.setup();
    vi.mocked(eventService.getUpcomingEvents).mockResolvedValue([SAMPLE_EVENTS[0]]);

    renderEventsApp('/events/evt-1');

    await waitFor(() => {
      expect(
        screen.getByText(/event code: evt-rock-01/i),
      ).toBeInTheDocument();
    });
    expect(screen.getByText('Grand Arena')).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: /back to events dashboard/i }));
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /upcoming events/i }),
      ).toBeInTheDocument();
    });
  });
});
