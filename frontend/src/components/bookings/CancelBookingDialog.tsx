import { AlertTriangle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useToast } from '../../hooks/useToast';
import { cancelBooking } from '../../services/bookingService';
import type { ApiError } from '../../types/api';
import type { BookingItem } from '../../types/booking';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { Button } from '../ui/Button';
import { ErrorBanner } from '../ui/ErrorBanner';
import { Modal } from '../ui/Modal';

interface CancelBookingDialogProps {
  booking: BookingItem | null;
  isOpen: boolean;
  onClose: () => void;
  onCancelled: (updated: BookingItem) => void;
}

export function CancelBookingDialog({
  booking,
  isOpen,
  onClose,
  onCancelled,
}: CancelBookingDialogProps) {
  const { showToast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setIsSubmitting(false);
      setError(null);
    }
  }, [isOpen, booking?.id]);

  if (!booking) return null;

  const handleConfirm = async () => {
    if (isSubmitting) return;
    setError(null);
    setIsSubmitting(true);

    try {
      const updated = await cancelBooking(booking.id);
      showToast(
        `Booking ${updated.booking_reference} cancelled and seats restored.`,
        'success',
      );
      onCancelled(updated);
      onClose();
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr.message || 'Unable to cancel booking.');
      if (apiErr.status === 409) {
        onCancelled(booking);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Cancel Booking">
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950">
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-amber-600"
            aria-hidden="true"
          />
          <div className="text-sm">
            <p className="font-semibold">Are you sure you want to cancel?</p>
            <p className="mt-0.5 text-amber-900">
              Cancelling this booking restores {booking.quantity}{' '}
              {booking.quantity === 1 ? 'ticket' : 'tickets'} back to event availability
              and cannot be undone.
            </p>
          </div>
        </div>

        <dl className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
          <div className="flex justify-between gap-2">
            <dt className="text-slate-600">Reference</dt>
            <dd className="font-mono font-semibold text-slate-900">
              {booking.booking_reference}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-600">Event</dt>
            <dd className="font-medium text-slate-900">{booking.event.name}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-600">Date</dt>
            <dd className="text-slate-900">
              {formatDateTime(booking.event.event_date)}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-600">Total Amount</dt>
            <dd className="font-semibold tabular-nums text-slate-900">
              {formatCurrency(booking.total_amount)}
            </dd>
          </div>
        </dl>

        {error && <ErrorBanner title="Cancellation failed" message={error} />}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Keep Booking
          </Button>
          <Button
            variant="danger"
            isLoading={isSubmitting}
            onClick={handleConfirm}
          >
            Confirm Cancellation
          </Button>
        </div>
      </div>
    </Modal>
  );
}
