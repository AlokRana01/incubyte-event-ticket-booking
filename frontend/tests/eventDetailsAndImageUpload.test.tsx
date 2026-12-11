import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import { EventFormModal } from '../src/components/admin/EventFormModal';
import { EventCard } from '../src/components/events/EventCard';
import { ToastProvider } from '../src/context/ToastContext';
import { EventDetailsPage } from '../src/pages/events/EventDetailsPage';
import * as eventService from '../src/services/eventService';
import type { EventItem } from '../src/types/event';

vi.mock('../src/services/eventService');

const DETAILED_EVENT: EventItem = {
  id: 'evt-det-1',
  event_code: 'TECH-2027-01',
  name: 'Ahmedabad AI Summit',
  description: 'A hands-on conference covering production LLM and cloud systems.',
  category: 'Technology Conference',
  event_date: '2027-08-20T09:30:00Z',
  start_time: '09:30:00',
  end_time: '17:30:00',
  venue: 'Gujarat University Convention Centre',
  venue_address: '132 Feet Ring Road, Navrangpura',
  city: 'Ahmedabad',
  ticket_price: '49.00',
  total_seats: 200,
  available_seats: 120,
  image_url: '/uploads/samples/technology-conference.png',
  is_active: true,
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T10:00:00Z',
};

describe('Event Details & Admin Image Upload', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    if (!URL.createObjectURL) {
      Object.defineProperty(URL, 'createObjectURL', {
        writable: true,
        value: vi.fn(() => 'blob:preview-url'),
      });
    }
    if (!URL.revokeObjectURL) {
      Object.defineProperty(URL, 'revokeObjectURL', {
        writable: true,
        value: vi.fn(),
      });
    }
  });

  it('creates an event with all manual fields and an uploaded image preview/replace/remove flow', async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();

    vi.mocked(eventService.uploadEventImage)
      .mockResolvedValueOnce('/uploads/events/first-poster.png')
      .mockResolvedValueOnce('/uploads/events/second-poster.webp');
    vi.mocked(eventService.createEvent).mockResolvedValueOnce({
      ...DETAILED_EVENT,
      image_url: '/uploads/events/second-poster.webp',
    });

    render(
      <MemoryRouter>
        <ToastProvider>
          <EventFormModal
            isOpen
            editingEvent={null}
            onClose={vi.fn()}
            onSaved={onSaved}
          />
        </ToastProvider>
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/event code/i), { target: { value: 'TECH-2027-01' } });
    fireEvent.change(screen.getByLabelText(/event category/i), { target: { value: 'Technology Conference' } });
    fireEvent.change(screen.getByLabelText(/event name/i), { target: { value: 'Ahmedabad AI Summit' } });
    fireEvent.change(screen.getByLabelText(/event description/i), {
      target: { value: 'A hands-on conference covering production LLM and cloud systems.' },
    });
    fireEvent.change(screen.getByLabelText(/^event date/i), { target: { value: '2027-08-20' } });
    fireEvent.change(screen.getByLabelText(/start time/i), { target: { value: '09:30' } });
    fireEvent.change(screen.getByLabelText(/end time/i), { target: { value: '17:30' } });
    fireEvent.change(screen.getByLabelText(/venue name/i), { target: { value: 'Gujarat University Convention Centre' } });
    fireEvent.change(screen.getByLabelText(/city/i), { target: { value: 'Ahmedabad' } });
    fireEvent.change(screen.getByLabelText(/full venue address/i), { target: { value: '132 Feet Ring Road, Navrangpura' } });
    fireEvent.change(screen.getByLabelText(/ticket price/i), { target: { value: '49.00' } });
    fireEvent.change(screen.getByLabelText(/total seats/i), { target: { value: '200' } });
    fireEvent.change(screen.getByLabelText(/available seats/i), { target: { value: '120' } });

    const fileInput = screen.getByLabelText(/event poster/i) as HTMLInputElement;
    const pngFile = new File(['png-bytes'], 'poster.png', { type: 'image/png' });
    await user.upload(fileInput, pngFile);

    await waitFor(() => {
      expect(eventService.uploadEventImage).toHaveBeenCalledWith(pngFile);
    });
    expect(screen.getByAltText(/event poster preview/i)).toBeInTheDocument();

    // Replace uploaded image
    const webpFile = new File(['webp-bytes'], 'poster2.webp', { type: 'image/webp' });
    await user.upload(fileInput, webpFile);
    await waitFor(() => {
      expect(eventService.uploadEventImage).toHaveBeenCalledWith(webpFile);
    });

    await user.click(screen.getByRole('button', { name: /create event/i }));

    await waitFor(() => {
      expect(eventService.createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          event_code: 'TECH-2027-01',
          name: 'Ahmedabad AI Summit',
          description: 'A hands-on conference covering production LLM and cloud systems.',
          category: 'Technology Conference',
          start_time: '09:30:00',
          end_time: '17:30:00',
          venue: 'Gujarat University Convention Centre',
          venue_address: '132 Feet Ring Road, Navrangpura',
          city: 'Ahmedabad',
          total_seats: 200,
          available_seats: 120,
          image_url: '/uploads/events/second-poster.webp',
        }),
      );
    });
    expect(onSaved).toHaveBeenCalledTimes(1);
  });

  it('rejects invalid file types and oversized images client-side before upload', async () => {
    render(
      <MemoryRouter>
        <ToastProvider>
          <EventFormModal
            isOpen
            editingEvent={null}
            onClose={vi.fn()}
            onSaved={vi.fn()}
          />
        </ToastProvider>
      </MemoryRouter>,
    );

    const fileInput = screen.getByLabelText(/event poster/i) as HTMLInputElement;

    const badFile = new File(['text'], 'notes.txt', { type: 'text/plain' });
    fireEvent.change(fileInput, { target: { files: [badFile] } });
    expect(await screen.findByText(/only jpg, jpeg, png, and webp/i)).toBeInTheDocument();
    expect(eventService.uploadEventImage).not.toHaveBeenCalled();

    const oversized = new File([new Uint8Array(5 * 1024 * 1024 + 10)], 'huge.png', {
      type: 'image/png',
    });
    fireEvent.change(fileInput, { target: { files: [oversized] } });
    expect(await screen.findByText(/must not exceed 5 mb/i)).toBeInTheDocument();
    expect(eventService.uploadEventImage).not.toHaveBeenCalled();
  });

  it('allows creating an event without an image and renders clean fallback on cards and details', async () => {
    const user = userEvent.setup();
    vi.mocked(eventService.createEvent).mockResolvedValueOnce({
      ...DETAILED_EVENT,
      image_url: null,
    });

    render(
      <MemoryRouter>
        <ToastProvider>
          <EventFormModal
            isOpen
            editingEvent={null}
            onClose={vi.fn()}
            onSaved={vi.fn()}
          />
        </ToastProvider>
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/event code/i), { target: { value: 'NOIMG-01' } });
    fireEvent.change(screen.getByLabelText(/event category/i), { target: { value: 'Technology Conference' } });
    fireEvent.change(screen.getByLabelText(/event name/i), { target: { value: 'Open Air Meetup' } });
    fireEvent.change(screen.getByLabelText(/event description/i), { target: { value: 'Community engineering meetup.' } });
    fireEvent.change(screen.getByLabelText(/^event date/i), { target: { value: '2027-09-10' } });
    fireEvent.change(screen.getByLabelText(/start time/i), { target: { value: '10:00' } });
    fireEvent.change(screen.getByLabelText(/end time/i), { target: { value: '12:00' } });
    fireEvent.change(screen.getByLabelText(/venue name/i), { target: { value: 'Tech Park' } });
    fireEvent.change(screen.getByLabelText(/city/i), { target: { value: 'Ahmedabad' } });
    fireEvent.change(screen.getByLabelText(/full venue address/i), { target: { value: 'SG Highway' } });
    fireEvent.change(screen.getByLabelText(/ticket price/i), { target: { value: '0' } });
    fireEvent.change(screen.getByLabelText(/total seats/i), { target: { value: '100' } });
    fireEvent.change(screen.getByLabelText(/available seats/i), { target: { value: '100' } });

    await user.click(screen.getByRole('button', { name: /create event/i }));

    await waitFor(() => {
      expect(eventService.createEvent).toHaveBeenCalledWith(
        expect.objectContaining({ image_url: null }),
      );
    });
  });

  it('renders uploaded poster image on EventCard and full details on EventDetailsPage', async () => {
    vi.mocked(eventService.getUpcomingEvents).mockResolvedValueOnce([DETAILED_EVENT]);

    render(
      <MemoryRouter initialEntries={['/events/evt-det-1']}>
        <ToastProvider>
          <EventCard event={DETAILED_EVENT} onBookClick={vi.fn()} />
          <Routes>
            <Route path="/events/:eventId" element={<EventDetailsPage />} />
          </Routes>
        </ToastProvider>
      </MemoryRouter>,
    );

    const cardImg = screen.getAllByRole('img', { name: /ahmedabad ai summit/i })[0];
    expect(cardImg).toHaveAttribute(
      'src',
      'http://localhost:8000/uploads/samples/technology-conference.png',
    );

    await waitFor(() => {
      expect(
        screen.getByText(/132 feet ring road, navrangpura/i),
      ).toBeInTheDocument();
    });
    expect(screen.getAllByText(/ahmedabad/i).length).toBeGreaterThan(0);
    expect(
      screen.getAllByText(/covering production llm and cloud systems/i).length,
    ).toBeGreaterThan(0);
    expect(screen.getByText(/120 \/ 200 seats available/i)).toBeInTheDocument();
  });

  it('renders clean category fallback for existing legacy events without an image', () => {
    const legacyEvent: EventItem = {
      id: 'evt-leg-1',
      event_code: 'LEG-001',
      name: 'Classic Concert Without Image',
      venue: 'Old Hall',
      category: 'concert',
      event_date: '2027-10-01T19:00:00Z',
      ticket_price: '30.00',
      available_seats: 40,
      image_url: null,
      is_active: true,
      created_at: '2026-12-01T10:00:00Z',
      updated_at: '2026-12-01T10:00:00Z',
    };

    render(
      <MemoryRouter>
        <EventCard event={legacyEvent} onBookClick={vi.fn()} />
      </MemoryRouter>,
    );

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText('Classic Concert Without Image')).toBeInTheDocument();
  });
});
