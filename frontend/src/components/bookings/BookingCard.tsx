import { Calendar, Clock, MapPin, Ticket, XCircle } from 'lucide-react';
import type { BookingItem } from '../../types/booking';
import { canCancelBooking, hasEventStarted } from '../../utils/eventStatus';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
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

  const eligibilityLabel = !isConfirmed
    ? 'Already cancelled'
    : eventStarted
      ? 'Event started (cancellation closed)'
      : 'Eligible for cancellation';

  return (
    <SpotlightCard className="p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-800">
              {booking.booking_reference}
            </span>
            <Badge variant={isConfirmed ? 'success' : 'danger'}>
              {booking.booking_status}
            </Badge>
            <Badge variant="brand" className="capitalize">
              {booking.event.category}
            </Badge>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {booking.event.name}
            </h2>
            <p className="font-mono text-xs text-slate-500">
              {booking.event.event_code}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2 text-sm text-slate-600 sm:grid-cols-3 sm:gap-4">
            <p className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
              <span>{booking.event.venue}</span>
            </p>
            <p className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
              <span>Event: {formatDateTime(booking.event.event_date)}</span>
            </p>
            <p className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
              <span>Booked: {formatDateTime(booking.created_at)}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-4 border-t border-slate-100 pt-4 lg:items-end lg:border-t-0 lg:pt-0">
          <div className="flex items-center gap-6 lg:text-right">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Tickets
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-base font-semibold tabular-nums text-slate-900 lg:justify-end">
                <Ticket className="h-4 w-4 text-slate-400" aria-hidden="true" />
                {booking.quantity}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Total Price
              </p>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-slate-900">
                {formatCurrency(booking.total_amount)}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-start gap-2 lg:items-end">
            <span className="text-xs text-slate-500">{eligibilityLabel}</span>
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
    </SpotlightCard>
  );
}
