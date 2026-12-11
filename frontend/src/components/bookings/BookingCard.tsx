import { Calendar, Clock, MapPin, Ticket, XCircle } from 'lucide-react';
import type { BookingItem } from '../../types/booking';
import { getCategoryVisualTheme } from '../../utils/categoryTheme';
import { canCancelBooking, hasEventStarted } from '../../utils/eventStatus';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { EventPoster } from '../events/EventPoster';
import { SpotlightCard } from '../reactbits/SpotlightCard';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface BookingCardProps {
  booking: BookingItem;
  onRequestCancel: (booking: BookingItem) => void;
}

export function BookingCard({ booking, onRequestCancel }: BookingCardProps) {
  const cancellable = canCancelBooking(booking);
  const eventStarted = hasEventStarted({ event_date: booking.event.event_date });
  const isConfirmed = booking.booking_status === 'CONFIRMED';
  const theme = getCategoryVisualTheme(booking.event.category);
  const venueLabel = booking.event.city
    ? `${booking.event.venue}, ${booking.event.city}`
    : booking.event.venue;

  const eligibilityLabel = !isConfirmed
    ? 'Already cancelled'
    : eventStarted
      ? 'Event started (cancellation closed)'
      : 'Eligible for cancellation';

  return (
    <SpotlightCard
      className={`overflow-hidden transition-all hover:border-violet-500/35 hover:shadow-xl hover:shadow-violet-950/25 ${
        isConfirmed ? '' : 'opacity-85'
      }`}
    >
      <div className="relative flex flex-col lg:flex-row">
        <div
          aria-hidden="true"
          className={`h-1.5 w-full lg:h-auto lg:w-1.5 ${
            isConfirmed
              ? `bg-gradient-to-b ${theme.accentBar}`
              : 'bg-rose-500'
          }`}
        />

        <div className="flex flex-1 flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-[#2e2249] bg-[#160e2d] px-2.5 py-1 font-mono text-xs font-semibold text-slate-200">
                {booking.booking_reference}
              </span>
              <Badge variant={isConfirmed ? 'success' : 'danger'}>
                {booking.booking_status}
              </Badge>
              <Badge variant="brand" className="capitalize">
                {booking.event.category}
              </Badge>
            </div>

            <div className="flex items-start gap-3">
              {booking.event.image_url && (
                <EventPoster
                  name={booking.event.name}
                  category={booking.event.category}
                  imageUrl={booking.event.image_url}
                  className="hidden h-14 w-20 shrink-0 rounded-xl border border-[#271e37] sm:block"
                />
              )}
              <div>
                <h2 className="text-lg font-semibold text-white">
                  {booking.event.name}
                </h2>
                <p className="font-mono text-xs text-slate-400">
                  {booking.event.event_code}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 text-sm text-slate-400 sm:grid-cols-3 sm:gap-4">
              <p className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                <span>{venueLabel}</span>
              </p>
              <p className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                <span>Event: {formatDateTime(booking.event.event_date)}</span>
              </p>
              <p className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                <span>Booked: {formatDateTime(booking.created_at)}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 border-t border-dashed border-[#2e2249] pt-4 lg:min-w-[220px] lg:items-end lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
            <div className="flex items-center gap-6 lg:text-right">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Tickets
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-base font-semibold tabular-nums text-white lg:justify-end">
                  <Ticket className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  {booking.quantity}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Total Price
                </p>
                <p className="mt-0.5 text-xl font-bold tabular-nums text-white">
                  {formatCurrency(booking.total_amount)}
                </p>
              </div>
            </div>

            <div className="flex flex-col items-start gap-2 lg:items-end">
              <span className="text-xs font-medium text-slate-400">{eligibilityLabel}</span>
              {cancellable ? (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => onRequestCancel(booking)}
                >
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  Cancel Booking
                </Button>
              ) : (
                <Button variant="outline" size="sm" disabled>
                  {isConfirmed ? 'Cannot Cancel' : 'Cancelled'}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </SpotlightCard>
  );
}
