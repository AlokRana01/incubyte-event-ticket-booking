import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Navigation,
  ShieldCheck,
  Tag,
  Ticket,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { BookingModal } from '../../components/bookings/BookingModal';
import { EventPoster } from '../../components/events/EventPoster';
import { AnimatedContent } from '../../components/reactbits/AnimatedContent';
import { BlurText } from '../../components/reactbits/BlurText';
import { SpotlightCard } from '../../components/reactbits/SpotlightCard';
import { StarBorder } from '../../components/reactbits/StarBorder';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorBanner } from '../../components/ui/ErrorBanner';
import { LoadingSkeleton } from '../../components/ui/LoadingSkeleton';
import { getUpcomingEvents } from '../../services/eventService';
import type { ApiError } from '../../types/api';
import type { BookingItem } from '../../types/booking';
import type { EventItem } from '../../types/event';
import {
  formatTimeRange,
  getAvailabilityMeter,
} from '../../utils/categoryTheme';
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

  const renderEventContent = (item: EventItem) => {
    const statusMeta = getEventStatusMeta(item);
    const bookable = isEventBookable(item);
    const meter = getAvailabilityMeter(item.available_seats, item.total_seats);
    const timeRange = formatTimeRange(item.start_time, item.end_time);
    const isFree = Number(item.ticket_price) === 0;
    const seatsSummary =
      item.total_seats != null
        ? `${item.available_seats} / ${item.total_seats} seats available`
        : String(item.available_seats);

    return (
      <>
        <AnimatedContent distance={22} duration={0.45}>
          <SpotlightCard className="mb-6">
          <EventPoster
            name={item.name}
            category={item.category}
            imageUrl={item.image_url}
            className="h-56 w-full border-b border-[#271e37] sm:h-72 lg:h-80"
          />

          <div className="border-b border-[#271e37] bg-[#120a24]/60 p-6 sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="brand" className="capitalize">
                    {item.category}
                  </Badge>
                  <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                  {isFree && <Badge variant="success">Free Entry</Badge>}
                  <span className="rounded-md bg-[#160e2d] px-2.5 py-0.5 font-mono text-xs font-medium text-slate-200 ring-1 ring-[#2e2249]">
                    Event Code: {item.event_code}
                  </span>
                </div>

                <BlurText
                  text={item.name}
                  as="h1"
                  className="text-2xl font-bold tracking-tight text-white sm:text-4xl"
                />

                {item.description ? (
                  <p className="max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
                    {item.description}
                  </p>
                ) : (
                  <p className="text-sm text-slate-400">
                    Verified live event details with real-time seat availability.
                  </p>
                )}
              </div>

              <div className="flex shrink-0 flex-col items-stretch gap-2.5 sm:min-w-[190px]">
                <div className="rounded-2xl border border-[#2e2249] bg-[#140c28] px-4 py-3 text-left shadow-xs sm:text-right">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Ticket Price
                  </p>
                  <p
                    className={`text-2xl font-bold tabular-nums ${
                      isFree ? 'text-emerald-400' : 'text-violet-300'
                    }`}
                  >
                    {isFree ? 'Free' : formatCurrency(item.ticket_price)}
                  </p>
                </div>

                {bookable ? (
                  <StarBorder className="w-full">
                    <Button
                      variant="primary"
                      size="lg"
                      onClick={() => setBookingOpen(true)}
                      className="w-full"
                    >
                      Book Tickets
                    </Button>
                  </StarBorder>
                ) : (
                  <Button variant="primary" size="lg" disabled className="w-full">
                    {statusMeta.label}
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8">
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[#271e37] bg-[#130b26] p-4">
                <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                  <MapPin className="h-4 w-4 text-violet-400" aria-hidden="true" />
                  Venue
                </dt>
                <dd className="mt-1.5 text-base font-semibold text-white">
                  {item.venue}
                </dd>
                {item.venue_address && (
                  <dd className="mt-1 flex items-start gap-1 text-xs text-slate-400">
                    <Navigation className="mt-0.5 h-3 w-3 shrink-0 text-slate-500" aria-hidden="true" />
                    <span>{item.venue_address}</span>
                  </dd>
                )}
                {item.city && (
                  <dd className="mt-1 text-xs font-medium text-violet-300">
                    {item.city}
                  </dd>
                )}
              </div>

              <div className="rounded-xl border border-[#271e37] bg-[#130b26] p-4">
                <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                  <Calendar className="h-4 w-4 text-violet-400" aria-hidden="true" />
                  Event Date &amp; Time
                </dt>
                <dd className="mt-1.5 text-base font-semibold text-white">
                  {formatDateTime(item.event_date)}
                </dd>
                {timeRange && (
                  <dd className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-400">
                    <Clock className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                    <span>{timeRange}</span>
                  </dd>
                )}
              </div>

              <div className="rounded-xl border border-[#271e37] bg-[#130b26] p-4">
                <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                  <Tag className="h-4 w-4 text-violet-400" aria-hidden="true" />
                  Unit Price
                </dt>
                <dd className="mt-1.5 text-base font-semibold tabular-nums text-white">
                  {isFree ? 'Free (₹0.00)' : formatCurrency(item.ticket_price)}
                </dd>
              </div>

              <div className="rounded-xl border border-[#271e37] bg-[#130b26] p-4">
                <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                  <Ticket className="h-4 w-4 text-teal-400" aria-hidden="true" />
                  Available Seats
                </dt>
                <dd className="mt-1.5 text-base font-semibold tabular-nums text-white">
                  {seatsSummary}
                </dd>
              </div>
            </dl>

            <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-[#271e37] bg-[#130b26] p-5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-white">
                    Ticket Availability
                  </span>
                  <span className={`font-semibold ${meter.textColor}`}>
                    {meter.hint}
                  </span>
                </div>
                <div
                  aria-hidden="true"
                  className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#1e1338]"
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${meter.barColor}`}
                    style={{ width: `${meter.percent}%` }}
                  />
                </div>
                <p className="mt-2.5 text-xs text-slate-400">
                  Seats are reserved right away as soon as your booking is confirmed.
                </p>
              </div>

              <div className="rounded-xl border border-[#271e37] bg-[#130b26] p-5">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                  <ShieldCheck className="h-4 w-4 text-teal-400" aria-hidden="true" />
                  Booking &amp; Cancellation Policy
                </h2>
                <ul className="mt-2.5 space-y-1.5 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                    Final total is verified at checkout with no hidden fees.
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                    Confirmed bookings can be cancelled anytime before event start.
                  </li>
                </ul>
              </div>
            </div>
          </div>
          </SpotlightCard>
        </AnimatedContent>

        <BookingModal
          event={item}
          isOpen={bookingOpen}
          onClose={() => setBookingOpen(false)}
          onBookingSuccess={handleBookingSuccess}
          onInventoryConflict={() => {
            void loadEvent();
          }}
        />
      </>
    );
  };

  return (
    <section>
      <div className="mb-4">
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium text-violet-300 transition-colors hover:bg-violet-500/10 hover:text-violet-200"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Events Dashboard
        </Link>
      </div>

      {isLoading ? (
        <LoadingSkeleton variant="eventCard" />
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
        renderEventContent(event)
      )}
    </section>
  );
}
