import { useEffect, useState, type FormEvent } from 'react';
import { useToast } from '../../hooks/useToast';
import { createEvent, updateEvent } from '../../services/eventService';
import type { ApiError } from '../../types/api';
import type { EventItem } from '../../types/event';
import { Button } from '../ui/Button';
import { ErrorBanner } from '../ui/ErrorBanner';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';

interface EventFormModalProps {
  isOpen: boolean;
  editingEvent: EventItem | null;
  onClose: () => void;
  onSaved: (event: EventItem) => void;
}

interface FormValues {
  event_code: string;
  name: string;
  venue: string;
  category: string;
  event_date: string;
  ticket_price: string;
  available_seats: string;
}

type FormErrors = Partial<Record<keyof FormValues, string>>;

function toDatetimeLocalValue(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const EMPTY_VALUES: FormValues = {
  event_code: '',
  name: '',
  venue: '',
  category: 'concert',
  event_date: '',
  ticket_price: '',
  available_seats: '',
};

export function EventFormModal({
  isOpen,
  editingEvent,
  onClose,
  onSaved,
}: EventFormModalProps) {
  const { showToast } = useToast();
  const isEditing = Boolean(editingEvent);

  const [values, setValues] = useState<FormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    setSubmitError(null);
    setIsSubmitting(false);

    if (editingEvent) {
      setValues({
        event_code: editingEvent.event_code,
        name: editingEvent.name,
        venue: editingEvent.venue,
        category: editingEvent.category,
        event_date: toDatetimeLocalValue(editingEvent.event_date),
        ticket_price: String(editingEvent.ticket_price),
        available_seats: String(editingEvent.available_seats),
      });
    } else {
      setValues(EMPTY_VALUES);
    }
  }, [isOpen, editingEvent]);

  const updateField = (field: keyof FormValues, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validate = (): boolean => {
    const next: FormErrors = {};

    if (!values.event_code.trim()) next.event_code = 'Event code is required.';
    if (!values.name.trim()) next.name = 'Event name is required.';
    if (!values.venue.trim()) next.venue = 'Venue is required.';
    if (!values.category.trim()) next.category = 'Category is required.';

    if (!values.event_date.trim()) {
      next.event_date = 'Event date and time are required.';
    } else if (Number.isNaN(new Date(values.event_date).getTime())) {
      next.event_date = 'Please provide a valid date and time.';
    }

    const priceNum = Number(values.ticket_price);
    if (!values.ticket_price.trim() || Number.isNaN(priceNum) || priceNum < 0) {
      next.ticket_price = 'Ticket price must be 0 or greater.';
    }

    const seatsNum = Number(values.available_seats);
    const minSeats = isEditing ? 0 : 1;
    if (
      !values.available_seats.trim() ||
      !Number.isInteger(seatsNum) ||
      seatsNum < minSeats
    ) {
      next.available_seats = isEditing
        ? 'Available seats must be a whole number of 0 or more.'
        : 'Available seats must be a whole number of at least 1.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate() || isSubmitting) return;

    const payload = {
      event_code: values.event_code.trim(),
      name: values.name.trim(),
      venue: values.venue.trim(),
      category: values.category.trim(),
      event_date: new Date(values.event_date).toISOString(),
      ticket_price: Number(values.ticket_price).toFixed(2),
      available_seats: Number(values.available_seats),
    };

    setIsSubmitting(true);
    try {
      const saved = editingEvent
        ? await updateEvent(editingEvent.id, payload)
        : await createEvent(payload);

      showToast(
        editingEvent
          ? `Event "${saved.name}" updated.`
          : `Event "${saved.name}" created.`,
        'success',
      );
      onSaved(saved);
      onClose();
    } catch (err) {
      const apiErr = err as ApiError;
      if (apiErr.fieldErrors) {
        setErrors((prev) => ({ ...prev, ...apiErr.fieldErrors }));
      }
      if (apiErr.status === 409 && apiErr.message.toLowerCase().includes('code')) {
        setErrors((prev) => ({ ...prev, event_code: apiErr.message }));
      }
      setSubmitError(apiErr.message || 'Unable to save event.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Event' : 'Add New Event'}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {submitError && (
          <ErrorBanner title="Could not save event" message={submitError} />
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Event Code"
            name="event_code"
            placeholder="EVT-2026-001"
            value={values.event_code}
            onChange={(e) => updateField('event_code', e.target.value)}
            error={errors.event_code}
            required
          />
          <Input
            label="Category"
            name="category"
            placeholder="concert, conference, sports..."
            value={values.category}
            onChange={(e) => updateField('category', e.target.value)}
            error={errors.category}
            required
          />
        </div>

        <Input
          label="Event Name"
          name="name"
          placeholder="Annual Tech Summit"
          value={values.name}
          onChange={(e) => updateField('name', e.target.value)}
          error={errors.name}
          required
        />

        <Input
          label="Venue"
          name="venue"
          placeholder="Convention Center"
          value={values.venue}
          onChange={(e) => updateField('venue', e.target.value)}
          error={errors.venue}
          required
        />

        <Input
          label="Event Date & Time"
          type="datetime-local"
          name="event_date"
          value={values.event_date}
          onChange={(e) => updateField('event_date', e.target.value)}
          error={errors.event_date}
          required
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Ticket Price (USD)"
            type="number"
            name="ticket_price"
            min="0"
            step="0.01"
            placeholder="49.99"
            value={values.ticket_price}
            onChange={(e) => updateField('ticket_price', e.target.value)}
            error={errors.ticket_price}
            required
          />
          <Input
            label="Available Seats"
            type="number"
            name="available_seats"
            min={isEditing ? 0 : 1}
            step={1}
            placeholder="100"
            value={values.available_seats}
            onChange={(e) => updateField('available_seats', e.target.value)}
            error={errors.available_seats}
            required
          />
        </div>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting}>
            {isEditing ? 'Save Changes' : 'Create Event'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
