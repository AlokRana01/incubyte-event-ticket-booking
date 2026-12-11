import { Calendar, Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AddSeatsModal } from '../../components/admin/AddSeatsModal';
import { AdminEventTable } from '../../components/admin/AdminEventTable';
import { DeleteEventDialog } from '../../components/admin/DeleteEventDialog';
import { EventFormModal } from '../../components/admin/EventFormModal';
import { PageHeader } from '../../components/layout/PageHeader';
import { CountUp } from '../../components/reactbits/CountUp';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorBanner } from '../../components/ui/ErrorBanner';
import { LoadingSkeleton } from '../../components/ui/LoadingSkeleton';
import { getAdminEvents } from '../../services/eventService';
import type { ApiError } from '../../types/api';
import type { EventItem } from '../../types/event';
import { hasEventStarted } from '../../utils/eventStatus';

export function AdminEventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatsEvent, setSeatsEvent] = useState<EventItem | null>(null);
  const [deletingEvent, setDeletingEvent] = useState<EventItem | null>(null);

  const loadEvents = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getAdminEvents();
      setEvents(Array.isArray(data) ? data : []);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr.message || 'Unable to load admin event list.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const metrics = useMemo(() => {
    const now = new Date();
    const past = events.filter((e) => hasEventStarted(e, now)).length;
    const upcoming = events.length - past;
    const active = events.filter((e) => e.is_active).length;
    const inactive = events.length - active;

    return {
      total: events.length,
      upcoming,
      past,
      active,
      inactive,
    };
  }, [events]);

  const openCreateModal = () => {
    setEditingEvent(null);
    setFormOpen(true);
  };

  const openEditModal = (evt: EventItem) => {
    setEditingEvent(evt);
    setFormOpen(true);
  };

  return (
    <section>
      <PageHeader
        title="Admin Event Management"
        subtitle="Manage all upcoming, past, active, and inactive events along with seat capacity."
        actions={
          <Button variant="primary" onClick={openCreateModal}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Event
          </Button>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Total Events
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            <CountUp to={metrics.total} />
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Upcoming
          </p>
          <p className="mt-1 text-2xl font-bold text-indigo-700">
            <CountUp to={metrics.upcoming} />
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Past
          </p>
          <p className="mt-1 text-2xl font-bold text-amber-700">
            <CountUp to={metrics.past} />
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Active
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">
            <CountUp to={metrics.active} />
          </p>
        </div>
        <div className="col-span-2 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:col-span-1">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Inactive
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-600">
            <CountUp to={metrics.inactive} />
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-6">
          <ErrorBanner
            title="Could not load admin events"
            message={error}
            onRetry={loadEvents}
          />
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          <LoadingSkeleton lines={4} />
          <LoadingSkeleton lines={4} />
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          icon={<Calendar className="h-6 w-6" />}
          title="No events created yet"
          description="Create your first event to start selling tickets."
          action={
            <Button onClick={openCreateModal}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Event
            </Button>
          }
        />
      ) : (
        <AdminEventTable
          events={events}
          onEdit={openEditModal}
          onAddSeats={(evt) => setSeatsEvent(evt)}
          onDelete={(evt) => setDeletingEvent(evt)}
        />
      )}

      <EventFormModal
        isOpen={formOpen}
        editingEvent={editingEvent}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          void loadEvents();
        }}
      />

      <AddSeatsModal
        event={seatsEvent}
        isOpen={Boolean(seatsEvent)}
        onClose={() => setSeatsEvent(null)}
        onSeatsAdded={() => {
          void loadEvents();
        }}
      />

      <DeleteEventDialog
        event={deletingEvent}
        isOpen={Boolean(deletingEvent)}
        onClose={() => setDeletingEvent(null)}
        onDeleted={() => {
          void loadEvents();
        }}
      />
    </section>
  );
}
