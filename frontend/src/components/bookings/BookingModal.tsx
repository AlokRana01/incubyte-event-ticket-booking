import {
  Calendar,
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  Sparkles,
  Ticket,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../hooks/useToast';
import { createBooking } from '../../services/bookingService';
import type { ApiError } from '../../types/api';
import type { BookingItem } from '../../types/booking';
import type { EventItem } from '../../types/event';
import {
  getAvailabilityMeter,
  getCategoryVisualTheme,
} from '../../utils/categoryTheme';
import { isEventBookable } from '../../utils/eventStatus';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { StarBorder } from '../reactbits/StarBorder';
import { Badge } from '../ui/Badge';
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
  const prefersReducedMotion = useReducedMotion();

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
  const theme = getCategoryVisualTheme(event.category);
  const meter = getAvailabilityMeter(event.available_seats, event.total_seats);
  const CategoryIcon = theme.icon;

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
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
          animate={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className="space-y-5"
        >
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/35 bg-gradient-to-br from-emerald-950/60 to-teal-950/40 p-4 text-emerald-100">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-white">
                Your tickets have been reserved!
              </p>
              <p className="mt-1 text-sm text-emerald-200">
                Reference:{' '}
                <span className="rounded bg-[#0d071b] px-2 py-0.5 font-mono font-semibold text-emerald-300 ring-1 ring-emerald-500/40">
                  {confirmedBooking.booking_reference}
                </span>
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#271e37] bg-[#130b26]">
            <div className="flex items-center justify-between border-b border-dashed border-[#2e2249] bg-[#180f30] px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-300">
              <span className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-violet-400" aria-hidden="true" />
                E-Ticket Receipt
              </span>
              <Badge variant="success">CONFIRMED</Badge>
            </div>
            <dl className="space-y-2.5 p-4 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Event</dt>
                <dd className="text-right font-semibold text-white">{event.name}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Tickets</dt>
                <dd className="font-medium tabular-nums text-white">
                  {confirmedBooking.quantity}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Unit Price</dt>
                <dd className="font-medium tabular-nums text-white">
                  {formatCurrency(confirmedBooking.unit_price)}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-t border-[#271e37] pt-2.5">
                <dt className="font-semibold text-white">Total Charged</dt>
                <dd className="text-base font-bold tabular-nums text-violet-300">
                  {formatCurrency(confirmedBooking.total_amount)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={onClose} className="w-full sm:w-auto">
              Continue Browsing
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                onClose();
                navigate('/bookings');
              }}
              className="w-full sm:w-auto"
            >
              View My Bookings
            </Button>
          </div>
        </motion.div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div
            className={`rounded-2xl border border-[#271e37] bg-gradient-to-br ${theme.bannerGradient} p-4`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${theme.iconBg}`}
                >
                  <CategoryIcon className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-base font-semibold text-white">{event.name}</h3>
                  <div className="mt-1 space-y-1 text-xs text-slate-300">
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      {event.venue}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      {formatDateTime(event.event_date)}
                    </p>
                  </div>
                </div>
              </div>
              <Badge variant="brand" className="capitalize">
                {event.category}
              </Badge>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-[#2e2249] pt-3 text-sm">
              <span className="flex items-center gap-1.5 text-slate-300">
                <Ticket className="h-4 w-4 text-teal-400" aria-hidden="true" />
                Available seats:{' '}
                <strong className="tabular-nums text-white">
                  {event.available_seats}
                </strong>
                <span className={`ml-1 text-xs font-medium ${meter.textColor}`}>
                  ({meter.hint})
                </span>
              </span>
              <span className="font-semibold tabular-nums text-white">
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
              className="block text-sm font-medium text-slate-200"
            >
              Number of tickets
            </label>
            <div className="mt-2 flex items-center gap-2.5">
              <Button
                variant="outline"
                size="sm"
                aria-label="Decrease ticket quantity"
                disabled={!bookable || parsedQty <= 1 || isSubmitting}
                onClick={() => adjustQuantity(-1)}
                className="h-10 w-10 p-0"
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
                className="h-10 w-24 rounded-lg border border-[#2e2249] bg-[#120a24] px-3 text-center text-base font-semibold tabular-nums text-white focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/25"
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
                className="h-10 w-10 p-0"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {validationError && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-rose-400">
                {validationError}
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-violet-500/30 bg-violet-950/35 p-4">
            <div className="flex items-center justify-between text-xs text-violet-200">
              <span>Price Breakdown</span>
              <span className="tabular-nums">
                {formatCurrency(event.ticket_price)} × {isValidQuantity ? parsedQty : 0}
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-violet-500/25 pt-2">
              <div>
                <p className="text-sm font-semibold text-white">Estimated Total</p>
                <p className="text-xs text-violet-300">
                  Final total is confirmed at checkout.
                </p>
              </div>
              <motion.span
                key={previewTotal}
                initial={prefersReducedMotion ? false : { opacity: 0.6, y: -2 }}
                animate={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
                transition={{ duration: 0.16 }}
                className="text-2xl font-bold tabular-nums text-violet-300"
              >
                {formatCurrency(previewTotal)}
              </motion.span>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <StarBorder className="w-full sm:w-auto">
              <Button
                type="submit"
                variant="primary"
                isLoading={isSubmitting}
                disabled={!bookable || !isValidQuantity || isSubmitting}
                className="w-full sm:w-auto"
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
