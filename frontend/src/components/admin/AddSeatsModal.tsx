import { ArrowRight } from 'lucide-react';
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

  const parsedSeats = Number(seatsInput);
  const isValidPreview =
    seatsInput.trim() !== '' && Number.isInteger(parsedSeats) && parsedSeats >= 1;
  const projectedTotal = isValidPreview
    ? event.available_seats + parsedSeats
    : event.available_seats;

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
        <div className="rounded-xl border border-[#271e37] bg-[#130b26] p-4 text-sm">
          <p className="font-semibold text-white">{event.name}</p>
          <p className="mt-1 font-mono text-xs text-slate-400">{event.event_code}</p>
          <div className="mt-3 flex items-center gap-3 border-t border-[#271e37] pt-3">
            <div>
              <p className="text-xs text-slate-400">Current seats</p>
              <p className="text-base font-bold tabular-nums text-white">
                {event.available_seats}
              </p>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <div>
              <p className="text-xs text-teal-400">New capacity</p>
              <p className="text-base font-bold tabular-nums text-teal-300">
                {projectedTotal}
              </p>
            </div>
          </div>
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
            type="submit"
            variant="secondary"
            isLoading={isSubmitting}
            className="w-full sm:w-auto"
          >
            Add Seats
          </Button>
        </div>
      </form>
    </Modal>
  );
}
