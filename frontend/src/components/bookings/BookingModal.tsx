import { Calendar, CheckCircle2, MapPin, Minus, Plus } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../hooks/useToast';
import { createBooking } from '../../services/bookingService';
import type { ApiError } from '../../types/api';
import type { BookingItem } from '../../types/booking';
import type { EventItem } from '../../types/event';
import { isEventBookable } from '../../utils/eventStatus';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { StarBorder } from '../reactbits/StarBorder';
import { Button } from '../ui/Button';
import { ErrorBanner } from '../ui/ErrorBanner';
import { Modal } from '../ui/Modal';

interface BookingModalProps {
  event: EventItem | null;
  isOpen: boolean;
  onClose: () => void;
  onBookingSuccess: (booking: BookingItem) => void;
  onInventoryConflict: () => void;
}

export function BookingModal({
  event,
  isOpen,
  onClose,
  onBookingSuccess,
  onInventoryConflict,
}: BookingModalProps) {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [quantityInput, setQuantityInput] = useState('1');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(null);

  useEffect(() => {
    if (isOpen) {
      setQuantityInput('1');
      setValidationError(null);
      setSubmitError(null);
      setIsSubmitting(false);
      setConfirmedBooking(null);
    }
  }, [isOpen, event?.id]);

  if (!event) return null;

  const parsedQty = Number(quantityInput);
  const isValidQuantity =
    Number.isInteger(parsedQty) &&
    parsedQty >= 1 &&
    parsedQty <= event.available_seats;
  const bookable = isEventBookable(event);
  const previewTotal = isValidQuantity
    ? Number(event.ticket_price) * parsedQty
    : 0;

  const validateQuantity = (raw: string): number | null => {
    const num = Number(raw);
    if (!raw.trim() || !Number.isInteger(num) || num < 1) {
      setValidationError('Quantity must be a whole number of at least 1.');
      return null;
    }
    if (num > event.available_seats) {
      setValidationError(
        `Only ${event.available_seats} seat(s) are currently available.`,
      );
      return null;
    }
    setValidationError(null);
    return num;
  };

  const handleQuantityChange = (nextRaw: string) => {
    setQuantityInput(nextRaw);
    setSubmitError(null);
    validateQuantity(nextRaw);
  };

  const adjustQuantity = (delta: number) => {
    const base = Number.isInteger(parsedQty) ? parsedQty : 1;
    const next = Math.max(1, Math.min(event.available_seats, base + delta));
    handleQuantityChange(String(next));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    const validQty = validateQuantity(quantityInput);
    if (validQty === null) return;

    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const booking = await createBooking({
        event_id: event.id,
        quantity: validQty,
      });
      setConfirmedBooking(booking);
      showToast(
        `Booking confirmed (${booking.booking_reference})`,
        'success',
      );
      onBookingSuccess(booking);
    } catch (err) {
      const apiErr = err as ApiError;
      setSubmitError(apiErr.message || 'Unable to complete booking.');
      if (apiErr.status === 409 || apiErr.status === 400) {
        onInventoryConflict();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={confirmedBooking ? 'Booking Confirmed' : 'Book Tickets'}
    >
      {confirmedBooking ? (
        <div className="space-y-5">
          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">
                Your tickets have been reserved!
              </p>
              <p className="mt-0.5 text-sm text-emerald-800">
                Reference:{' '}
                <span className="font-mono font-semibold">
                  {confirmedBooking.booking_reference}
                </span>
              </p>
            </div>
          </div>

          <dl className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-slate-600">Event</dt>
              <dd className="font-medium text-slate-900">{event.name}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-600">Tickets</dt>
              <dd className="font-medium tabular-nums text-slate-900">
                {confirmedBooking.quantity}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-600">Unit Price</dt>
              <dd className="font-medium tabular-nums text-slate-900">
                {formatCurrency(confirmedBooking.unit_price)}
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-t border-slate-200 pt-2">
              <dt className="font-semibold text-slate-900">Total Charged</dt>
              <dd className="text-base font-bold tabular-nums text-indigo-700">
                {formatCurrency(confirmedBooking.total_amount)}
              </dd>
            </div>
          </dl>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={onClose}>
              Continue Browsing
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                onClose();
                navigate('/bookings');
              }}
            >
              View My Bookings
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="text-base font-semibold text-slate-900">{event.name}</h3>
            <div className="mt-2 space-y-1 text-sm text-slate-600">
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-slate-400" aria-hidden="true" />
                {event.venue}
              </p>
              <p className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-slate-400" aria-hidden="true" />
                {formatDateTime(event.event_date)}
              </p>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3 text-sm">
              <span className="text-slate-600">
                Available seats:{' '}
                <strong className="tabular-nums text-slate-900">
                  {event.available_seats}
                </strong>
              </span>
              <span className="font-semibold tabular-nums text-slate-900">
                {formatCurrency(event.ticket_price)} / ticket
              </span>
            </div>
          </div>

          {submitError && (
            <ErrorBanner title="Booking could not be completed" message={submitError} />
          )}

          <div>
            <label
              htmlFor="booking-quantity"
              className="block text-sm font-medium text-slate-700"
            >
              Number of tickets
            </label>
            <div className="mt-1.5 flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                aria-label="Decrease ticket quantity"
                disabled={!bookable || parsedQty <= 1 || isSubmitting}
                onClick={() => adjustQuantity(-1)}
              >
                <Minus className="h-4 w-4" />
              </Button>
              <input
                id="booking-quantity"
                type="number"
                min={1}
                max={Math.max(1, event.available_seats)}
                step={1}
                disabled={!bookable || isSubmitting}
                value={quantityInput}
                onChange={(e) => handleQuantityChange(e.target.value)}
                aria-invalid={Boolean(validationError)}
                className="w-24 rounded-lg border border-slate-300 px-3 py-1.5 text-center text-sm font-semibold tabular-nums text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
              <Button
                variant="outline"
                size="sm"
                aria-label="Increase ticket quantity"
                disabled={
                  !bookable ||
                  parsedQty >= event.available_seats ||
                  isSubmitting
                }
                onClick={() => adjustQuantity(1)}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {validationError && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
                {validationError}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3">
            <div>
              <p className="text-sm font-medium text-indigo-950">Estimated Total</p>
              <p className="text-xs text-indigo-700">
                Final total is calculated and verified by the server.
              </p>
            </div>
            <span className="text-xl font-bold tabular-nums text-indigo-700">
              {formatCurrency(previewTotal)}
            </span>
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <StarBorder>
              <Button
                type="submit"
                variant="primary"
                isLoading={isSubmitting}
                disabled={!bookable || !isValidQuantity || isSubmitting}
              >
                Confirm Booking
              </Button>
            </StarBorder>
          </div>
        </form>
      )}
    </Modal>
  );
}
