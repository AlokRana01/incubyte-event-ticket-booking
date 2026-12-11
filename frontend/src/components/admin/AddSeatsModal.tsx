import { useEffect, useState, type FormEvent } from 'react';
import { useToast } from '../../hooks/useToast';
import { addEventSeats } from '../../services/eventService';
import type { ApiError } from '../../types/api';
import type { EventItem } from '../../types/event';
import { Button } from '../ui/Button';
import { ErrorBanner } from '../ui/ErrorBanner';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';

interface AddSeatsModalProps {
  event: EventItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSeatsAdded: (updated: EventItem) => void;
}

export function AddSeatsModal({
  event,
  isOpen,
  onClose,
  onSeatsAdded,
}: AddSeatsModalProps) {
  const { showToast } = useToast();
  const [seatsInput, setSeatsInput] = useState('10');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSeatsInput('10');
      setValidationError(null);
      setSubmitError(null);
      setIsSubmitting(false);
    }
  }, [isOpen, event?.id]);

  if (!event) return null;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);

    const parsed = Number(seatsInput);
    if (!seatsInput.trim() || !Number.isInteger(parsed) || parsed < 1) {
      setValidationError('Additional seats must be a whole number of at least 1.');
      return;
    }

    if (isSubmitting) return;
    setValidationError(null);
    setIsSubmitting(true);

    try {
      const updated = await addEventSeats(event.id, parsed);
      showToast(
        `Added ${parsed} seat(s) to "${updated.name}".`,
        'success',
      );
      onSeatsAdded(updated);
      onClose();
    } catch (err) {
      const apiErr = err as ApiError;
      setSubmitError(apiErr.message || 'Unable to add seats.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add Event Seats">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
          <p className="font-semibold text-slate-900">{event.name}</p>
          <p className="mt-1 text-slate-600">
            Current available seats:{' '}
            <strong className="tabular-nums text-slate-900">
              {event.available_seats}
            </strong>
          </p>
        </div>

        {submitError && (
          <ErrorBanner title="Could not add seats" message={submitError} />
        )}

        <Input
          label="Seats to add"
          type="number"
          name="seats"
          min={1}
          step={1}
          value={seatsInput}
          onChange={(e) => {
            setSeatsInput(e.target.value);
            setValidationError(null);
          }}
          error={validationError ?? undefined}
          required
        />

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="secondary" isLoading={isSubmitting}>
            Add Seats
          </Button>
        </div>
      </form>
    </Modal>
  );
}
