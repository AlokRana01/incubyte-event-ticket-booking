import { ImagePlus, RefreshCw, Trash2, UploadCloud } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useToast } from '../../hooks/useToast';
import { createEvent, updateEvent, uploadEventImage } from '../../services/eventService';
import type { ApiError } from '../../types/api';
import type { EventItem } from '../../types/event';
import { resolveEventImageUrl } from '../../utils/categoryTheme';
import { Button } from '../ui/Button';
import { ErrorBanner } from '../ui/ErrorBanner';
import { Input } from '../ui/Input';
import { LoadingSpinner } from '../ui/LoadingSpinner';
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
  description: string;
  category: string;
  event_date: string;
  start_time: string;
  end_time: string;
  venue: string;
  venue_address: string;
  city: string;
  ticket_price: string;
  total_seats: string;
  available_seats: string;
}

type FormErrors = Partial<Record<keyof FormValues | 'image_url', string>>;

const CATEGORY_SUGGESTIONS = [
  'Technology Conference',
  'AI & Machine Learning Workshop',
  'Startup Networking Event',
  'Business Summit',
  'Live Music Concert',
  'Stand-up Comedy Show',
  'Sports Tournament',
  'Data Science Workshop',
  'Photography Exhibition',
  'Entrepreneurship Seminar',
  'Cultural Festival',
  'Web Development Bootcamp',
];

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];
const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

function toDateInputValue(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function toTimeInputValue(timeStr: string | null | undefined, isoFallback?: string): string {
  if (timeStr && timeStr.length >= 5) {
    return timeStr.slice(0, 5);
  }
  if (isoFallback) {
    const date = new Date(isoFallback);
    if (!Number.isNaN(date.getTime())) {
      const pad = (n: number) => String(n).padStart(2, '0');
      return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
    }
  }
  return '';
}

function normalizeTimeForApi(hhmm: string): string {
  const trimmed = hhmm.trim();
  return trimmed.length === 5 ? `${trimmed}:00` : trimmed;
}

const EMPTY_VALUES: FormValues = {
  event_code: '',
  name: '',
  description: '',
  category: '',
  event_date: '',
  start_time: '',
  end_time: '',
  venue: '',
  venue_address: '',
  city: '',
  ticket_price: '',
  total_seats: '',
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
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [values, setValues] = useState<FormValues>(EMPTY_VALUES);
  const [availableEditedManually, setAvailableEditedManually] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl);
      }
    };
  }, [localPreviewUrl]);

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    setSubmitError(null);
    setIsSubmitting(false);
    setIsUploadingImage(false);
    setLocalPreviewUrl(null);

    if (editingEvent) {
      setAvailableEditedManually(true);
      setImageUrl(editingEvent.image_url ?? null);
      setValues({
        event_code: editingEvent.event_code,
        name: editingEvent.name,
        description: editingEvent.description ?? '',
        category: editingEvent.category,
        event_date: toDateInputValue(editingEvent.event_date),
        start_time: toTimeInputValue(editingEvent.start_time, editingEvent.event_date),
        end_time: toTimeInputValue(editingEvent.end_time),
        venue: editingEvent.venue,
        venue_address: editingEvent.venue_address ?? '',
        city: editingEvent.city ?? '',
        ticket_price: String(editingEvent.ticket_price),
        total_seats: String(editingEvent.total_seats ?? editingEvent.available_seats),
        available_seats: String(editingEvent.available_seats),
      });
    } else {
      setAvailableEditedManually(false);
      setImageUrl(null);
      setValues(EMPTY_VALUES);
    }
  }, [isOpen, editingEvent]);

  const updateField = (field: keyof FormValues, value: string) => {
    setValues((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'total_seats' && !isEditing && !availableEditedManually) {
        next.available_seats = value;
      }
      return next;
    });
    if (field === 'available_seats') {
      setAvailableEditedManually(true);
    }
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleImageFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const hasValidExt = ALLOWED_IMAGE_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    const hasValidMime = !file.type || ALLOWED_IMAGE_MIME_TYPES.has(file.type.toLowerCase());

    if (!hasValidExt || !hasValidMime) {
      setErrors((prev) => ({
        ...prev,
        image_url: 'Invalid file type. Only JPG, JPEG, PNG, and WebP images are allowed.',
      }));
      event.target.value = '';
      return;
    }

    if (file.size === 0) {
      setErrors((prev) => ({
        ...prev,
        image_url: 'Selected image file is empty.',
      }));
      event.target.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setErrors((prev) => ({
        ...prev,
        image_url: 'Image file size must not exceed 5 MB.',
      }));
      event.target.value = '';
      return;
    }

    setErrors((prev) => ({ ...prev, image_url: undefined }));
    const preview = URL.createObjectURL(file);
    setLocalPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return preview;
    });

    setIsUploadingImage(true);
    try {
      const uploadedUrl = await uploadEventImage(file);
      setImageUrl(uploadedUrl);
      showToast('Event poster uploaded.', 'success');
    } catch (err) {
      const apiErr = err as ApiError;
      setLocalPreviewUrl(null);
      setErrors((prev) => ({
        ...prev,
        image_url: apiErr.message || 'Unable to upload image.',
      }));
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleRemoveImage = () => {
    setImageUrl(null);
    setLocalPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setErrors((prev) => ({ ...prev, image_url: undefined }));
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const validate = (): boolean => {
    const next: FormErrors = {};

    if (!values.event_code.trim()) next.event_code = 'Event code is required.';
    if (!values.name.trim()) next.name = 'Event name is required.';
    if (!values.description.trim()) next.description = 'Event description is required.';
    if (!values.category.trim()) next.category = 'Event category is required.';
    if (!values.venue.trim()) next.venue = 'Venue name is required.';
    if (!values.venue_address.trim()) {
      next.venue_address = 'Full venue address is required.';
    }
    if (!values.city.trim()) next.city = 'City is required.';

    if (!values.event_date.trim()) {
      next.event_date = 'Event date is required.';
    }
    if (!values.start_time.trim()) {
      next.start_time = 'Start time is required.';
    }
    if (!values.end_time.trim()) {
      next.end_time = 'End time is required.';
    } else if (values.start_time && values.end_time <= values.start_time) {
      next.end_time = 'End time must be later than start time.';
    }

    if (values.event_date.trim() && values.start_time.trim()) {
      const combined = new Date(`${values.event_date}T${values.start_time}`);
      if (Number.isNaN(combined.getTime())) {
        next.event_date = 'Please provide a valid date and time.';
      }
    }

    const priceNum = Number(values.ticket_price);
    if (!values.ticket_price.trim() || Number.isNaN(priceNum) || priceNum < 0) {
      next.ticket_price = 'Ticket price must be 0 or greater.';
    }

    const totalNum = Number(values.total_seats);
    if (!values.total_seats.trim() || !Number.isInteger(totalNum) || totalNum < 1) {
      next.total_seats = 'Total seats must be a whole number of at least 1.';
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
    } else if (Number.isInteger(totalNum) && seatsNum > totalNum) {
      next.available_seats = 'Available seats cannot exceed total seats.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);

    if (!validate() || isSubmitting || isUploadingImage) return;

    const combinedDate = new Date(`${values.event_date}T${values.start_time}`);
    const payload = {
      event_code: values.event_code.trim(),
      name: values.name.trim(),
      description: values.description.trim(),
      category: values.category.trim(),
      event_date: combinedDate.toISOString(),
      start_time: normalizeTimeForApi(values.start_time),
      end_time: normalizeTimeForApi(values.end_time),
      venue: values.venue.trim(),
      venue_address: values.venue_address.trim(),
      city: values.city.trim(),
      ticket_price: Number(values.ticket_price).toFixed(2),
      total_seats: Number(values.total_seats),
      available_seats: Number(values.available_seats),
      image_url: imageUrl,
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

  const previewSrc = localPreviewUrl ?? resolveEventImageUrl(imageUrl);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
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
            placeholder="EVT-2027-001"
            value={values.event_code}
            onChange={(e) => updateField('event_code', e.target.value)}
            error={errors.event_code}
            required
          />
          <div>
            <Input
              label="Event Category"
              name="category"
              list="event-category-presets"
              placeholder="Technology Conference, Concert..."
              value={values.category}
              onChange={(e) => updateField('category', e.target.value)}
              error={errors.category}
              required
            />
            <datalist id="event-category-presets">
              {CATEGORY_SUGGESTIONS.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          </div>
        </div>

        <Input
          label="Event Name"
          name="name"
          placeholder="Gujarat Cloud & Systems Summit"
          value={values.name}
          onChange={(e) => updateField('name', e.target.value)}
          error={errors.name}
          required
        />

        <div className="space-y-1.5">
          <label
            htmlFor="event-description"
            className="block text-sm font-medium text-slate-200"
          >
            Event Description
            <span className="ml-0.5 text-rose-400" aria-hidden="true">
              *
            </span>
          </label>
          <textarea
            id="event-description"
            name="description"
            rows={3}
            required
            aria-invalid={Boolean(errors.description)}
            placeholder="Describe the event schedule, speakers, highlights, and what attendees can expect."
            value={values.description}
            onChange={(e) => updateField('description', e.target.value)}
            className={`block w-full rounded-lg border bg-[#120a24] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 transition-colors focus:outline-none focus:ring-2 ${
              errors.description
                ? 'border-rose-500/80 focus:border-rose-400 focus:ring-rose-500/25'
                : 'border-[#2e2249] focus:border-violet-500 focus:ring-violet-500/25'
            }`}
          />
          {errors.description && (
            <p role="alert" className="text-xs font-medium text-rose-400">
              {errors.description}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            label="Event Date"
            type="date"
            name="event_date"
            value={values.event_date}
            onChange={(e) => updateField('event_date', e.target.value)}
            error={errors.event_date}
            required
          />
          <Input
            label="Start Time"
            type="time"
            name="start_time"
            value={values.start_time}
            onChange={(e) => updateField('start_time', e.target.value)}
            error={errors.start_time}
            required
          />
          <Input
            label="End Time"
            type="time"
            name="end_time"
            value={values.end_time}
            onChange={(e) => updateField('end_time', e.target.value)}
            error={errors.end_time}
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Venue Name"
            name="venue"
            placeholder="Gujarat University Convention Centre"
            value={values.venue}
            onChange={(e) => updateField('venue', e.target.value)}
            error={errors.venue}
            required
          />
          <Input
            label="City"
            name="city"
            placeholder="Ahmedabad"
            value={values.city}
            onChange={(e) => updateField('city', e.target.value)}
            error={errors.city}
            required
          />
        </div>

        <Input
          label="Full Venue Address"
          name="venue_address"
          placeholder="132 Feet Ring Road, Navrangpura, Ahmedabad 380009"
          value={values.venue_address}
          onChange={(e) => updateField('venue_address', e.target.value)}
          error={errors.venue_address}
          required
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            label="Ticket Price (INR)"
            type="number"
            name="ticket_price"
            min="0"
            step="0.01"
            placeholder="0 for free"
            value={values.ticket_price}
            onChange={(e) => updateField('ticket_price', e.target.value)}
            error={errors.ticket_price}
            required
          />
          <Input
            label="Total Seats"
            type="number"
            name="total_seats"
            min={1}
            step={1}
            placeholder="200"
            value={values.total_seats}
            onChange={(e) => updateField('total_seats', e.target.value)}
            error={errors.total_seats}
            required
          />
          <Input
            label="Available Seats"
            type="number"
            name="available_seats"
            min={isEditing ? 0 : 1}
            step={1}
            placeholder="200"
            value={values.available_seats}
            onChange={(e) => updateField('available_seats', e.target.value)}
            error={errors.available_seats}
            required
          />
        </div>

        <div className="rounded-2xl border border-[#271e37] bg-[#130b26] p-4">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="event-poster-upload"
              className="flex items-center gap-2 text-sm font-medium text-slate-100"
            >
              <ImagePlus className="h-4 w-4 text-violet-400" aria-hidden="true" />
              Event Poster / Image Upload
            </label>
            <span className="text-xs text-slate-400">JPG, PNG, WebP • Max 5 MB</span>
          </div>

          <input
            ref={fileInputRef}
            id="event-poster-upload"
            name="poster"
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            onChange={handleImageFileChange}
            className="mt-3 block w-full cursor-pointer rounded-lg border border-[#2e2249] bg-[#0d071b] text-xs text-slate-300 file:mr-3 file:cursor-pointer file:border-0 file:bg-violet-500/20 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-violet-300 hover:file:bg-violet-500/30"
          />

          {isUploadingImage && (
            <div className="mt-3 flex items-center gap-2 text-xs font-medium text-violet-300">
              <LoadingSpinner size="sm" aria-hidden />
              Uploading poster image...
            </div>
          )}

          {errors.image_url && (
            <p role="alert" className="mt-2 text-xs font-medium text-rose-400">
              {errors.image_url}
            </p>
          )}

          {previewSrc ? (
            <div className="mt-3 space-y-2.5">
              <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[#2e2249] bg-[#060010]">
                <img
                  src={previewSrc}
                  alt="Event poster preview"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploadingImage}
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Replace Image
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleRemoveImage}
                  disabled={isUploadingImage}
                  className="text-rose-400 hover:bg-rose-500/15 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Remove Image
                </Button>
              </div>
            </div>
          ) : (
            <div className="mt-3 flex items-center gap-2 text-xs text-slate-400">
              <UploadCloud className="h-4 w-4 text-slate-500" aria-hidden="true" />
              <span>Optional: upload a custom poster, or leave blank to use the category cover.</span>
            </div>
          )}
        </div>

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
            variant="primary"
            isLoading={isSubmitting}
            disabled={isUploadingImage}
            className="w-full sm:w-auto"
          >
            {isEditing ? 'Save Changes' : 'Create Event'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
