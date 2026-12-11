import { Calendar, SearchX } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { BookingModal } from '../../components/bookings/BookingModal';
import { EventCard } from '../../components/events/EventCard';
import {
  EventFilters,
  INITIAL_EVENT_FILTERS,
  type EventFilterState,
} from '../../components/events/EventFilters';
import { PageHeader } from '../../components/layout/PageHeader';
import { CountUp } from '../../components/reactbits/CountUp';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorBanner } from '../../components/ui/ErrorBanner';
import { LoadingSkeleton } from '../../components/ui/LoadingSkeleton';
import { useAuth } from '../../hooks/useAuth';
import { useDebounce } from '../../hooks/useDebounce';
import {
  getUpcomingEvents,
  searchUpcomingEvents,
} from '../../services/eventService';
import type { ApiError } from '../../types/api';
import type { BookingItem } from '../../types/booking';
import type { EventItem } from '../../types/event';

interface EventsLocationState {
  unauthorizedMessage?: string;
}

const DEFAULT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

function toUtcRangeIso(dateStr: string, boundary: 'start' | 'end'): string {
  return boundary === 'start'
    ? `${dateStr}T00:00:00Z`
    : `${dateStr}T23:59:59Z`;
}

function validateFilterRange(filters: EventFilterState): string | null {
  if (filters.startDate && filters.endDate && filters.startDate > filters.endDate) {
    return 'Start date must be on or before end date.';
  }
  const minVal = filters.minPrice.trim() ? Number(filters.minPrice) : null;
  const maxVal = filters.maxPrice.trim() ? Number(filters.maxPrice) : null;
  if (minVal !== null && minVal < 0) {
    return 'Minimum price cannot be negative.';
  }
  if (maxVal !== null && maxVal < 0) {
    return 'Maximum price cannot be negative.';
  }
  if (minVal !== null && maxVal !== null && minVal > maxVal) {
    return 'Minimum price cannot exceed maximum price.';
  }
  return null;
}

export function EventsPage() {
  const { user } = useAuth();
  const location = useLocation();
  const state = (location.state as EventsLocationState | null) ?? null;

  const [events, setEvents] = useState<EventItem[]>([]);
  const [knownCategories, setKnownCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [filters, setFilters] = useState<EventFilterState>(INITIAL_EVENT_FILTERS);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const debouncedName = useDebounce(filters.name, 300);
  const debouncedVenue = useDebounce(filters.venue, 300);
  const requestCounter = useRef(0);

  const filterValidationError = useMemo(
    () => validateFilterRange(filters),
    [filters],
  );

  const hasActiveSearch = useMemo(() => {
    return Boolean(
      debouncedName.trim() ||
        debouncedVenue.trim() ||
        filters.category.trim() ||
        filters.startDate.trim() ||
        filters.endDate.trim() ||
        filters.minPrice.trim() ||
        filters.maxPrice.trim(),
    );
  }, [
    debouncedName,
    debouncedVenue,
    filters.category,
    filters.startDate,
    filters.endDate,
    filters.minPrice,
    filters.maxPrice,
  ]);

  const fetchEvents = useCallback(async () => {
    if (filterValidationError) {
      return;
    }

    const reqId = ++requestCounter.current;
    setIsLoading(true);
    setError(null);

    try {
      const data = hasActiveSearch
        ? await searchUpcomingEvents({
            name: debouncedName,
            venue: debouncedVenue,
            category: filters.category,
            start_date: filters.startDate
              ? toUtcRangeIso(filters.startDate, 'start')
              : undefined,
            end_date: filters.endDate
              ? toUtcRangeIso(filters.endDate, 'end')
              : undefined,
            min_price: filters.minPrice,
            max_price: filters.maxPrice,
          })
        : await getUpcomingEvents();

      if (reqId !== requestCounter.current) return;
      const safeEvents = Array.isArray(data) ? data : [];
      setEvents(safeEvents);

      if (!hasActiveSearch) {
        const merged = Array.from(
          new Set([
            ...DEFAULT_CATEGORIES,
            ...safeEvents.map((item) => item.category.toLowerCase()),
          ]),
        ).sort();
        setKnownCategories(merged);
      }
    } catch (err) {
      if (reqId !== requestCounter.current) return;
      const apiErr = err as ApiError;
      setError(apiErr.message || 'Unable to load upcoming events.');
    } finally {
      if (reqId === requestCounter.current) {
        setIsLoading(false);
      }
    }
  }, [
    filterValidationError,
    hasActiveSearch,
    debouncedName,
    debouncedVenue,
    filters.category,
    filters.startDate,
    filters.endDate,
    filters.minPrice,
    filters.maxPrice,
  ]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const totalSeatsAvailable = useMemo(
    () => events.reduce((acc, item) => acc + item.available_seats, 0),
    [events],
  );

  const handleBookingSuccess = (booking: BookingItem) => {
    setEvents((prev) =>
      prev.map((item) =>
        item.id === booking.event_id
          ? {
              ...item,
              available_seats: Math.max(0, item.available_seats - booking.quantity),
            }
          : item,
      ),
    );
    void fetchEvents();
  };

  return (
    <section>
      <PageHeader
        title="Upcoming Events"
        subtitle={
          user
            ? `Welcome back, ${user.name}. Discover upcoming events and book your seats.`
            : 'Discover upcoming events and reserve tickets.'
        }
      />

      {state?.unauthorizedMessage && (
        <div className="mb-6">
          <ErrorBanner title="Access restricted" message={state.unauthorizedMessage} />
        </div>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Upcoming Events
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            <CountUp to={events.length} />
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Seats Available
          </p>
          <p className="mt-1 text-2xl font-bold text-teal-700">
            <CountUp to={totalSeatsAvailable} />
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Active Categories
          </p>
          <p className="mt-1 text-2xl font-bold text-indigo-700">
            <CountUp to={new Set(events.map((e) => e.category.toLowerCase())).size} />
          </p>
        </div>
      </div>

      <EventFilters
        filters={filters}
        categories={knownCategories}
        validationError={filterValidationError}
        onChange={setFilters}
        onReset={() => setFilters(INITIAL_EVENT_FILTERS)}
      />

      {error && (
        <div className="mb-6">
          <ErrorBanner
            title="Could not load events"
            message={error}
            onRetry={fetchEvents}
          />
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          <LoadingSkeleton lines={4} />
          <LoadingSkeleton lines={4} />
          <LoadingSkeleton lines={4} />
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          icon={
            hasActiveSearch ? (
              <SearchX className="h-6 w-6" />
            ) : (
              <Calendar className="h-6 w-6" />
            )
          }
          title={
            hasActiveSearch
              ? 'No matching events found'
              : 'No upcoming events available'
          }
          description={
            hasActiveSearch
              ? 'Try broadening your search terms, price range, or event dates.'
              : 'Check back soon for newly published upcoming events.'
          }
          action={
            hasActiveSearch ? (
              <Button
                variant="outline"
                onClick={() => setFilters(INITIAL_EVENT_FILTERS)}
              >
                Clear Filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((eventItem) => (
            <EventCard
              key={eventItem.id}
              event={eventItem}
              onBookClick={(evt) => setSelectedEvent(evt)}
            />
          ))}
        </div>
      )}

      <BookingModal
        event={selectedEvent}
        isOpen={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        onBookingSuccess={handleBookingSuccess}
        onInventoryConflict={() => {
          void fetchEvents();
        }}
      />
    </section>
  );
}
