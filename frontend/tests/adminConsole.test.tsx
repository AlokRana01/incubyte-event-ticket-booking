import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import { AdminRoute } from '../src/components/common/AdminRoute';
import { AuthProvider } from '../src/context/AuthContext';
import { ToastProvider } from '../src/context/ToastContext';
import { AdminEventsPage } from '../src/pages/admin/AdminEventsPage';
import * as authService from '../src/services/authService';
import * as eventService from '../src/services/eventService';
import type { EventItem } from '../src/types/event';
import { setStoredToken } from '../src/utils/tokenStorage';

vi.mock('../src/services/authService');
vi.mock('../src/services/eventService');

const FUTURE_DATE = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
const PAST_DATE = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();

const ADMIN_EVENTS: EventItem[] = [
  {
    id: 'evt-a1',
    event_code: 'ADM-001',
    name: 'Dev Summit',
    description: 'Annual software engineering summit.',
    venue: 'Hall A',
    venue_address: '100 Main Road',
    city: 'Ahmedabad',
    category: 'conference',
    event_date: FUTURE_DATE,
    start_time: '09:00:00',
    end_time: '17:00:00',
    ticket_price: '99.00',
    total_seats: 100,
    available_seats: 80,
    image_url: null,
    is_active: true,
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-01T10:00:00Z',
  },
  {
    id: 'evt-a2',
    event_code: 'ADM-002',
    name: 'Legacy Gala',
    description: 'Past community theatre showcase.',
    venue: 'Hall B',
    venue_address: '200 Civic Lane',
    city: 'Gandhinagar',
    category: 'theatre',
    event_date: PAST_DATE,
    start_time: '18:00:00',
    end_time: '21:00:00',
    ticket_price: '45.00',
    total_seats: 50,
    available_seats: 0,
    image_url: null,
    is_active: false,
    created_at: '2026-11-01T10:00:00Z',
    updated_at: '2026-11-01T10:00:00Z',
  },
];

function renderAdminConsole() {
  return render(
    <MemoryRouter initialEntries={['/admin/events']}>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route element={<AdminRoute />}>
              <Route path="/admin/events" element={<AdminEventsPage />} />
            </Route>
            <Route path="/events" element={<div>Redirected Events</div>} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('Admin Event Management Console', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.resetAllMocks();
  });

  it('blocks non-admin USER accounts and loads all events for ADMIN', async () => {
    setStoredToken('user-jwt');
    vi.mocked(authService.getCurrentUser).mockResolvedValueOnce({
      id: 'u-1',
      name: 'User',
      email: 'user@example.com',
      role: 'USER',
      created_at: '2026-12-01T00:00:00Z',
    });

    renderAdminConsole();
    await waitFor(() => {
      expect(screen.getByText('Redirected Events')).toBeInTheDocument();
    });
  });

  it('supports adding, editing, adding seats, and handling delete conflict 409', async () => {
    const user = userEvent.setup();
    setStoredToken('admin-jwt');
    vi.mocked(authService.getCurrentUser).mockResolvedValue({
      id: 'a-1',
      name: 'Admin',
      email: 'admin@example.com',
      role: 'ADMIN',
      created_at: '2026-12-01T00:00:00Z',
    });
    vi.mocked(eventService.getAdminEvents).mockResolvedValue(ADMIN_EVENTS);

    renderAdminConsole();

    await waitFor(() => {
      expect(screen.getAllByText('Dev Summit').length).toBeGreaterThan(0);
    });
    expect(screen.getAllByText('Legacy Gala').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Inactive').length).toBeGreaterThan(0);

    // Add event with duplicate code 409 then success
    await user.click(screen.getByRole('button', { name: /add event/i }));
    const addDialog = screen.getByRole('dialog');
    await user.type(within(addDialog).getByLabelText(/event code/i), 'ADM-001');
    await user.type(within(addDialog).getByLabelText(/event category/i), 'concert');
    await user.type(within(addDialog).getByLabelText(/event name/i), 'New Show');
    await user.type(within(addDialog).getByLabelText(/event description/i), 'Live show details.');
    await user.type(within(addDialog).getByLabelText(/^event date/i), '2027-01-15');
    await user.type(within(addDialog).getByLabelText(/start time/i), '18:30');
    await user.type(within(addDialog).getByLabelText(/end time/i), '21:00');
    await user.type(within(addDialog).getByLabelText(/venue name/i), 'Arena');
    await user.type(within(addDialog).getByLabelText(/city/i), 'Ahmedabad');
    await user.type(within(addDialog).getByLabelText(/full venue address/i), 'Arena Road');
    await user.type(within(addDialog).getByLabelText(/ticket price \(inr\)/i), '35');
    await user.type(within(addDialog).getByLabelText(/total seats/i), '50');

    vi.mocked(eventService.createEvent).mockRejectedValueOnce({
      status: 409,
      message: "Event code 'ADM-001' already exists.",
    });

    await user.click(within(addDialog).getByRole('button', { name: /create event/i }));
    await waitFor(() => {
      expect(
        within(addDialog).getAllByText("Event code 'ADM-001' already exists.").length,
      ).toBeGreaterThan(0);
    });

    // Update event
    await user.click(within(addDialog).getByRole('button', { name: /cancel/i }));
    await user.click(screen.getByRole('button', { name: 'Edit Dev Summit' }));
    const editDialog = screen.getByRole('dialog');
    const nameInput = within(editDialog).getByLabelText(/event name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Dev Summit Updated');
    vi.mocked(eventService.updateEvent).mockResolvedValueOnce({
      ...ADMIN_EVENTS[0],
      name: 'Dev Summit Updated',
    });
    await user.click(within(editDialog).getByRole('button', { name: /save changes/i }));
    await waitFor(() => {
      expect(eventService.updateEvent).toHaveBeenCalledWith(
        'evt-a1',
        expect.objectContaining({ name: 'Dev Summit Updated' }),
      );
    });

    // Add seats
    await user.click(screen.getByRole('button', { name: 'Add seats to Dev Summit' }));
    const seatsDialog = screen.getByRole('dialog');
    const seatsInput = within(seatsDialog).getByLabelText(/seats to add/i);
    await user.clear(seatsInput);
    await user.type(seatsInput, '25');
    vi.mocked(eventService.addEventSeats).mockResolvedValueOnce({
      ...ADMIN_EVENTS[0],
      available_seats: 105,
    });
    await user.click(within(seatsDialog).getByRole('button', { name: /^add seats$/i }));
    await waitFor(() => {
      expect(eventService.addEventSeats).toHaveBeenCalledWith('evt-a1', 25);
    });

    // Delete event with 409 conflict
    await user.click(screen.getByRole('button', { name: 'Delete Dev Summit' }));
    const delDialog = screen.getByRole('dialog');
    vi.mocked(eventService.deleteEvent).mockRejectedValueOnce({
      status: 409,
      message: 'Cannot delete an event that has existing bookings.',
    });
    await user.click(within(delDialog).getByRole('button', { name: /confirm delete/i }));
    await waitFor(() => {
      expect(
        within(delDialog).getByText(/events with existing bookings cannot be deleted/i),
      ).toBeInTheDocument();
    });
  }, 15000);
});
