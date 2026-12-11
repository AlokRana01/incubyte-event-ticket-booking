import { Calendar, MapPin, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { EventItem } from '../../types/event';
import { getEventStatusMeta, isEventBookable } from '../../utils/eventStatus';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { SpotlightCard } from '../reactbits/SpotlightCard';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface EventCardProps {
  event: EventItem;
  onBookClick: (event: EventItem) => void;
}

export function EventCard({ event, onBookClick }: EventCardProps) {
  const statusMeta = getEventStatusMeta(event);
  const bookable = isEventBookable(event);

  return (
    <SpotlightCard className="flex h-full flex-col justify-between p-6 transition-shadow hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-2">
          <Badge variant="brand" className="capitalize">
            {event.category}
          </Badge>
          <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
        </div>

        <h2 className="mt-3 text-lg font-semibold text-slate-900 line-clamp-2">
          {event.name}
        </h2>
        <p className="mt-0.5 font-mono text-xs text-slate-500">
          {event.event_code}
        </p>

        <dl className="mt-4 space-y-2 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <dt className="sr-only">Venue</dt>
            <dd className="truncate">{event.venue}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <dt className="sr-only">Date and time</dt>
            <dd>{formatDateTime(event.event_date)}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Ticket className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <dt className="sr-only">Available seats</dt>
            <dd className="tabular-nums">
              {event.available_seats}{' '}
              {event.available_seats === 1 ? 'seat' : 'seats'} available
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-6 border-t border-slate-100 pt-4">
        <div className="flex items-baseline justify-between">
          <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Ticket Price
          </span>
          <span className="text-lg font-bold tabular-nums text-slate-900">
            {formatCurrency(event.ticket_price)}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <Link
            to={`/events/${event.id}`}
            state={{ event }}
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            View Details
          </Link>
          <Button
            variant="primary"
            disabled={!bookable}
            onClick={() => onBookClick(event)}
          >
            {bookable ? 'Book Tickets' : statusMeta.label}
          </Button>
        </div>
      </div>
    </SpotlightCard>
  );
}
