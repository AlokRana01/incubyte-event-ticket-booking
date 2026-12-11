import { AlertTriangle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useToast } from '../../hooks/useToast';
import { deleteEvent } from '../../services/eventService';
import type { ApiError } from '../../types/api';
import type { EventItem } from '../../types/event';
import { formatDateTime } from '../../utils/formatters';
import { Button } from '../ui/Button';
import { ErrorBanner } from '../ui/ErrorBanner';
import { Modal } from '../ui/Modal';

interface DeleteEventDialogProps {
  event: EventItem | null;
  isOpen: boolean;
  onClose: () => void;
  onDeleted: (eventId: string) => void;
}

export function DeleteEventDialog({
  event,
  isOpen,
  onClose,
  onDeleted,
}: DeleteEventDialogProps) {
  const { showToast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setIsSubmitting(false);
      setError(null);
    }
  }, [isOpen, event?.id]);

  if (!event) return null;

  const handleConfirm = async () => {
    if (isSubmitting) return;
    setError(null);
    setIsSubmitting(true);

    try {
      await deleteEvent(event.id);
      showToast(`Event "${event.name}" deleted.`, 'success');
      onDeleted(event.id);
      onClose();
    } catch (err) {
      const apiErr = err as ApiError;
      if (apiErr.status === 409) {
        setError(
          `${apiErr.message} Events with existing bookings cannot be deleted to preserve booking history.`,
        );
      } else {
        setError(apiErr.message || 'Unable to delete event.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Delete Event">
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-rose-500/35 bg-rose-950/40 p-4 text-rose-100">
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-rose-400"
            aria-hidden="true"
          />
          <div className="text-sm">
            <p className="font-semibold text-white">Confirm event deletion</p>
            <p className="mt-0.5 text-rose-200/90">
              You are about to permanently remove{' '}
              <strong>{event.name}</strong> ({event.event_code}). Events that
              already have bookings cannot be deleted.
            </p>
          </div>
        </div>

        <p className="text-sm text-slate-400">
          Scheduled for {formatDateTime(event.event_date)} at {event.venue}.
        </p>

        {error && <ErrorBanner title="Delete blocked" message={error} />}

        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            isLoading={isSubmitting}
            onClick={handleConfirm}
            className="w-full sm:w-auto"
          >
            Confirm Delete
          </Button>
        </div>
      </div>
    </Modal>
  );
}
