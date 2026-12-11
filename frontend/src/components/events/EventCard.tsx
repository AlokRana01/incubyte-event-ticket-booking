import { Calendar, Clock, MapPin, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { EventItem } from '../../types/event';
import {
  formatTimeRange,
  getAvailabilityMeter,
} from '../../utils/categoryTheme';
import { getEventStatusMeta, isEventBookable } from '../../utils/eventStatus';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { SpotlightCard } from '../reactbits/SpotlightCard';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { EventPoster } from './EventPoster';

interface EventCardProps {
  event: EventItem;
  onBookClick: (event: EventItem) => void;
  onViewDetails?: (event: EventItem) => void;
}

export function EventCard({ event, onBookClick, onViewDetails }: EventCardProps) {
  const statusMeta = getEventStatusMeta(event);
  const bookable = isEventBookable(event);
  const meter = getAvailabilityMeter(event.available_seats, event.total_seats);
  const timeRange = formatTimeRange(event.start_time, event.end_time);
  const isFree = Number(event.ticket_price) === 0;
  const locationLabel = event.city ? `${event.venue}, ${event.city}` : event.venue;

  return (
    <SpotlightCard className="group flex h-full flex-col justify-between transition-all duration-200 hover:-translate-y-1 hover:border-violet-500/40 hover:shadow-xl hover:shadow-violet-950/30 motion-reduce:hover:translate-y-0">
      <div>
        <div className="relative">
          <EventPoster
            name={event.name}
            category={event.category}
            imageUrl={event.image_url}
            className="h-44 w-full border-b border-[#271e37]"
          />
          <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
            <Badge
              variant="brand"
              className="max-w-[62%] truncate bg-[#0d071b]/85 shadow-xs backdrop-blur-md capitalize"
            >
              {event.category}
            </Badge>
            <Badge
              variant={statusMeta.variant}
              className="shrink-0 bg-[#0d071b]/85 shadow-xs backdrop-blur-md"
            >
              {statusMeta.label}
            </Badge>
          </div>
        </div>

        <div className="px-6 pt-5">
          <h2 className="line-clamp-2 text-lg font-semibold text-white transition-colors group-hover:text-violet-300">
            {event.name}
          </h2>
          <p className="mt-1 inline-block rounded border border-[#271e37] bg-[#160e2d] px-2 py-0.5 font-mono text-xs text-slate-300">
            {event.event_code}
          </p>

          {event.description && (
            <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-400">
              {event.description}
            </p>
          )}

          <dl className="mt-4 space-y-2 text-sm text-slate-400">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
              <dt className="sr-only">Venue</dt>
              <dd className="truncate font-medium text-slate-200">{locationLabel}</dd>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
              <dt className="sr-only">Date and time</dt>
              <dd>{formatDateTime(event.event_date)}</dd>
            </div>
            {timeRange && (
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                <dt className="sr-only">Event hours</dt>
                <dd>{timeRange}</dd>
              </div>
            )}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Ticket className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                <dt className="sr-only">Available seats</dt>
                <dd className="tabular-nums text-slate-300">
                  {event.available_seats}{' '}
                  {event.available_seats === 1 ? 'seat' : 'seats'} available
                </dd>
              </div>
              <span className={`text-xs font-medium ${meter.textColor}`}>
                {meter.hint}
              </span>
            </div>
          </dl>

          <div
            aria-hidden="true"
            className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#1a1033]"
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${meter.barColor}`}
              style={{ width: `${meter.percent}%` }}
            />
          </div>
        </div>
      </div>

      <div className="mt-5 px-6 pb-6">
        <div className="border-t border-[#271e37] pt-4">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Ticket Price
            </span>
            <span
              className={`text-xl font-bold tabular-nums ${
                isFree ? 'text-emerald-400' : 'text-white'
              }`}
            >
              {isFree ? 'Free' : formatCurrency(event.ticket_price)}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {onViewDetails ? (
              <Button
                variant="outline"
                onClick={() => onViewDetails(event)}
              >
                View Details
              </Button>
            ) : (
              <Link
                to={`/events/${event.id}`}
                state={{ event }}
                className="inline-flex items-center justify-center rounded-lg border border-[#2e2249] bg-[#140c28] px-3 py-2 text-sm font-medium text-slate-200 transition-colors hover:border-violet-400/50 hover:bg-[#1b1135] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
              >
                View Details
              </Link>
            )}
            <Button
              variant="primary"
              disabled={!bookable}
              onClick={() => onBookClick(event)}
            >
              {bookable ? 'Book Tickets' : statusMeta.label}
            </Button>
          </div>
        </div>
      </div>
    </SpotlightCard>
  );
}
