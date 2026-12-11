import type { BookingItem } from '../types/booking';
import type { EventItem } from '../types/event';

export function isEventSoldOut(event: Pick<EventItem, 'available_seats'>): boolean {
  return event.available_seats <= 0;
}

export function hasEventStarted(
  event: Pick<EventItem, 'event_date'>,
  now: Date = new Date(),
): boolean {
  const start = new Date(event.event_date);
  if (Number.isNaN(start.getTime())) return false;
  return start.getTime() <= now.getTime();
}

export function isEventBookable(
  event: Pick<EventItem, 'available_seats' | 'event_date' | 'is_active'>,
  now: Date = new Date(),
): boolean {
  return event.is_active && !isEventSoldOut(event) && !hasEventStarted(event, now);
}

export interface EventStatusMeta {
  label: string;
  variant: 'success' | 'warning' | 'danger' | 'neutral';
}

export function getEventStatusMeta(
  event: Pick<EventItem, 'available_seats' | 'event_date' | 'is_active'>,
  now: Date = new Date(),
): EventStatusMeta {
  if (!event.is_active) {
    return { label: 'Inactive', variant: 'neutral' };
  }
  if (hasEventStarted(event, now)) {
    return { label: 'Started', variant: 'neutral' };
  }
  if (isEventSoldOut(event)) {
    return { label: 'Sold Out', variant: 'danger' };
  }
  if (event.available_seats <= 10) {
    return { label: 'Low Seats', variant: 'warning' };
  }
  return { label: 'Available', variant: 'success' };
}

export function canCancelBooking(
  booking: Pick<BookingItem, 'booking_status' | 'event'>,
  now: Date = new Date(),
): boolean {
  if (booking.booking_status !== 'CONFIRMED') {
    return false;
  }
  const eventStart = new Date(booking.event.event_date);
  if (Number.isNaN(eventStart.getTime())) {
    return false;
  }
  return eventStart.getTime() > now.getTime();
}
