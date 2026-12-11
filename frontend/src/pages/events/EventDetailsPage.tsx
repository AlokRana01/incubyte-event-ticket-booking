import { ArrowLeft, Calendar, MapPin, Tag, Ticket } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { BookingModal } from '../../components/bookings/BookingModal';
import { PageHeader } from '../../components/layout/PageHeader';
import { SpotlightCard } from '../../components/reactbits/SpotlightCard';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorBanner } from '../../components/ui/ErrorBanner';
import { LoadingSkeleton } from '../../components/ui/LoadingSkeleton';
import { getUpcomingEvents } from '../../services/eventService';
import type { ApiError } from '../../types/api';
import type { BookingItem } from '../../types/booking';
import type { EventItem } from '../../types/event';
import { getEventStatusMeta, isEventBookable } from '../../utils/eventStatus';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

interface EventDetailsLocationState {
  event?: EventItem;
}

export function EventDetailsPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const location = useLocation();
  const routeState = (location.state as EventDetailsLocationState | null) ?? null;

  const [event, setEvent] = useState<EventItem | null>(routeState?.event ?? null);
  const [isLoading, setIsLoading] = useState<boolean>(!routeState?.event);
  const [error, setError] = useState<string | null>(null);
  const [bookingOpen, setBookingOpen] = useState(false);

  const loadEvent = useCallback(async () => {
    if (!eventId) return;
    setIsLoading(true);
    setError(null);
    try {
      const list = await getUpcomingEvents();
      const found = list.find((item) => item.id === eventId) ?? null;
      setEvent(found);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr.message || 'Unable to load event details.');
    } finally {
      setIsLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    if (!routeState?.event) {
      void loadEvent();
    }
  }, [routeState?.event, loadEvent]);

  const handleBookingSuccess = (booking: BookingItem) => {
    setEvent((prev) =>
      prev
        ? {
            ...prev,
            available_seats: Math.max(0, prev.available_seats - booking.quantity),
          }
        : prev,
    );
  };

  return (
    <section>
      <div className="mb-4">
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Events Dashboard
        </Link>
      </div>

      {isLoading ? (
        <LoadingSkeleton lines={5} />
      ) : error ? (
        <ErrorBanner title="Failed to load event" message={error} onRetry={loadEvent} />
      ) : !event ? (
        <EmptyState
          title="Event not found"
          description="This event may have already started, been removed, or is no longer active."
          action={
            <Link to="/events">
              <Button>Browse Upcoming Events</Button>
            </Link>
          }
        />
      ) : (
        <>
          <PageHeader
            title={event.name}
            subtitle={`Event Code: ${event.event_code}`}
            actions={
              <Button
                variant="primary"
                size="lg"
                disabled={!isEventBookable(event)}
                onClick={() => setBookingOpen(true)}
              >
                {isEventBookable(event)
                  ? 'Book Tickets'
                  : getEventStatusMeta(event).label}
              </Button>
            }
          />

          <SpotlightCard className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="brand" className="capitalize">
                {event.category}
              </Badge>
              <Badge variant={getEventStatusMeta(event).variant}>
                {getEventStatusMeta(event).label}
              </Badge>
            </div>

            <dl className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <dt className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  Venue
                </dt>
                <dd className="mt-1.5 text-base font-semibold text-slate-900">
                  {event.venue}
                </dd>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <dt className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                  <Calendar className="h-4 w-4" aria-hidden="true" />
                  Event Date &amp; Time
                </dt>
                <dd className="mt-1.5 text-base font-semibold text-slate-900">
                  {formatDateTime(event.event_date)}
                </dd>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <dt className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                  <Tag className="h-4 w-4" aria-hidden="true" />
                  Ticket Price
                </dt>
                <dd className="mt-1.5 text-base font-semibold tabular-nums text-slate-900">
                  {formatCurrency(event.ticket_price)}
                </dd>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <dt className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                  <Ticket className="h-4 w-4" aria-hidden="true" />
                  Available Seats
                </dt>
                <dd className="mt-1.5 text-base font-semibold tabular-nums text-slate-900">
                  {event.available_seats}
                </dd>
              </div>
            </dl>
          </SpotlightCard>

          <BookingModal
            event={event}
            isOpen={bookingOpen}
            onClose={() => setBookingOpen(false)}
            onBookingSuccess={handleBookingSuccess}
            onInventoryConflict={() => {
              void loadEvent();
            }}
          />
        </>
      )}
    </section>
  );
}
