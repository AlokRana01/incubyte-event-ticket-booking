import {
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Navigation,
  ShieldCheck,
  Tag,
  Ticket,
} from 'lucide-react';
import type { EventItem } from '../../types/event';
import { formatTimeRange, getAvailabilityMeter } from '../../utils/categoryTheme';
import { getEventStatusMeta, isEventBookable } from '../../utils/eventStatus';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { StarBorder } from '../reactbits/StarBorder';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { EventPoster } from './EventPoster';

interface EventDetailsModalProps {
  event: EventItem | null;
  isOpen: boolean;
  onClose: () => void;
  onBookClick: (event: EventItem) => void;
}

export function EventDetailsModal({
  event,
  isOpen,
  onClose,
  onBookClick,
}: EventDetailsModalProps) {
  if (!event) return null;

  const statusMeta = getEventStatusMeta(event);
  const bookable = isEventBookable(event);
  const meter = getAvailabilityMeter(event.available_seats, event.total_seats);
  const timeRange = formatTimeRange(event.start_time, event.end_time);
  const isFree = Number(event.ticket_price) === 0;
  const seatsSummary =
    event.total_seats != null
      ? `${event.available_seats} / ${event.total_seats} seats available`
      : String(event.available_seats);

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" title="Event Details">
      <div className="space-y-5">
        <div className="overflow-hidden rounded-2xl border border-[#271e37] bg-[#130b26]">
          <EventPoster
            name={event.name}
            category={event.category}
            imageUrl={event.image_url}
            className="h-48 w-full border-b border-[#271e37] sm:h-56"
          />

          <div className="space-y-3 p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="brand" className="capitalize">
                {event.category}
              </Badge>
              <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
              {isFree && <Badge variant="success">Free Entry</Badge>}
              <span className="rounded-md bg-[#160e2d] px-2.5 py-0.5 font-mono text-xs font-medium text-slate-200 ring-1 ring-[#2e2249]">
                Event Code: {event.event_code}
              </span>
            </div>

            <h3 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              {event.name}
            </h3>

            {event.description ? (
              <p className="text-sm leading-relaxed text-slate-300">
                {event.description}
              </p>
            ) : (
              <p className="text-sm text-slate-400">
                Verified live event details with real-time seat availability.
              </p>
            )}
          </div>
        </div>

        <dl className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="rounded-xl border border-[#271e37] bg-[#130b26] p-4">
            <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
              <MapPin className="h-4 w-4 text-violet-400" aria-hidden="true" />
              Venue
            </dt>
            <dd className="mt-1.5 text-sm font-semibold text-white">{event.venue}</dd>
            {event.venue_address && (
              <dd className="mt-1 flex items-start gap-1 text-xs text-slate-400">
                <Navigation
                  className="mt-0.5 h-3 w-3 shrink-0 text-slate-500"
                  aria-hidden="true"
                />
                <span>{event.venue_address}</span>
              </dd>
            )}
            {event.city && (
              <dd className="mt-1 text-xs font-medium text-violet-300">{event.city}</dd>
            )}
          </div>

          <div className="rounded-xl border border-[#271e37] bg-[#130b26] p-4">
            <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
              <Calendar className="h-4 w-4 text-violet-400" aria-hidden="true" />
              Event Date &amp; Time
            </dt>
            <dd className="mt-1.5 text-sm font-semibold text-white">
              {formatDateTime(event.event_date)}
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
            <dd className="mt-1.5 text-base font-bold tabular-nums text-white">
              {isFree ? 'Free (₹0.00)' : formatCurrency(event.ticket_price)}
            </dd>
          </div>

          <div className="rounded-xl border border-[#271e37] bg-[#130b26] p-4">
            <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
              <Ticket className="h-4 w-4 text-teal-400" aria-hidden="true" />
              Available Seats
            </dt>
            <dd className="mt-1.5 text-sm font-semibold tabular-nums text-white">
              {seatsSummary}
            </dd>
            <dd className={`mt-1 text-xs font-medium ${meter.textColor}`}>{meter.hint}</dd>
          </div>
        </dl>

        <div className="rounded-xl border border-[#271e37] bg-[#130b26] p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-400">
            <span className="flex items-center gap-1.5 text-white normal-case text-sm">
              <ShieldCheck className="h-4 w-4 text-teal-400" aria-hidden="true" />
              Booking &amp; Cancellation Policy
            </span>
          </div>
          <ul className="mt-2.5 space-y-1.5 text-xs text-slate-300">
            <li className="flex items-center gap-2">
              <CheckCircle2
                className="h-3.5 w-3.5 shrink-0 text-emerald-400"
                aria-hidden="true"
              />
              Final total is verified at checkout with no hidden fees.
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2
                className="h-3.5 w-3.5 shrink-0 text-emerald-400"
                aria-hidden="true"
              />
              Confirmed bookings can be cancelled anytime before event start.
            </li>
          </ul>
        </div>

        <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose} className="w-full sm:w-auto">
            Close
          </Button>
          {bookable ? (
            <StarBorder className="w-full sm:w-auto">
              <Button
                variant="primary"
                onClick={() => onBookClick(event)}
                className="w-full sm:w-auto"
              >
                Book Tickets
              </Button>
            </StarBorder>
          ) : (
            <Button variant="primary" disabled className="w-full sm:w-auto">
              {statusMeta.label}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
