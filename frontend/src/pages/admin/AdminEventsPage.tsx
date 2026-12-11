import {
  Calendar,
  CheckCircle2,
  Clock,
  PauseCircle,
  Plus,
  Sparkles,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AddSeatsModal } from '../../components/admin/AddSeatsModal';
import { AdminEventTable } from '../../components/admin/AdminEventTable';
import { DeleteEventDialog } from '../../components/admin/DeleteEventDialog';
import { EventFormModal } from '../../components/admin/EventFormModal';
import { PageHeader } from '../../components/layout/PageHeader';
import { AnimatedContent } from '../../components/reactbits/AnimatedContent';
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
        eyebrow="Operations Console"
        title="Admin Event Management"
        subtitle="Manage all upcoming, past, active, and inactive events along with seat capacity."
        actions={
          <Button variant="primary" size="lg" onClick={openCreateModal}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Event
          </Button>
        }
      />

      <AnimatedContent distance={18} duration={0.4}>
        <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <div className="flex h-full items-center justify-between rounded-2xl border border-[#271e37] bg-[#0d071b] p-4 shadow-lg shadow-black/25">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Total Events
            </p>
            <p className="mt-1 text-2xl font-bold text-white">
              <CountUp to={metrics.total} />
            </p>
          </div>
          <span
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800/80 text-slate-200 ring-1 ring-slate-700"
          >
            <Calendar className="h-4 w-4" />
          </span>
        </div>

        <div className="flex h-full items-center justify-between rounded-2xl border border-[#271e37] bg-[#0d071b] p-4 shadow-lg shadow-black/25">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Upcoming
            </p>
            <p className="mt-1 text-2xl font-bold text-violet-300">
              <CountUp to={metrics.upcoming} />
            </p>
          </div>
          <span
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-500/30"
          >
            <Sparkles className="h-4 w-4" />
          </span>
        </div>

        <div className="flex h-full items-center justify-between rounded-2xl border border-[#271e37] bg-[#0d071b] p-4 shadow-lg shadow-black/25">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Past
            </p>
            <p className="mt-1 text-2xl font-bold text-amber-300">
              <CountUp to={metrics.past} />
            </p>
          </div>
          <span
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30"
          >
            <Clock className="h-4 w-4" />
          </span>
        </div>

        <div className="flex h-full items-center justify-between rounded-2xl border border-[#271e37] bg-[#0d071b] p-4 shadow-lg shadow-black/25">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Active
            </p>
            <p className="mt-1 text-2xl font-bold text-emerald-300">
              <CountUp to={metrics.active} />
            </p>
          </div>
          <span
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30"
          >
            <CheckCircle2 className="h-4 w-4" />
          </span>
        </div>

        <div className="col-span-2 flex h-full items-center justify-between rounded-2xl border border-[#271e37] bg-[#0d071b] p-4 shadow-lg shadow-black/25 sm:col-span-1">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Inactive
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-300">
              <CountUp to={metrics.inactive} />
            </p>
          </div>
          <span
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800/80 text-slate-400 ring-1 ring-slate-700"
          >
            <PauseCircle className="h-4 w-4" />
          </span>
          </div>
        </div>
      </AnimatedContent>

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
        <AnimatedContent distance={20} duration={0.42} delay={0.06}>
          <AdminEventTable
            events={events}
            onEdit={openEditModal}
            onAddSeats={(evt) => setSeatsEvent(evt)}
            onDelete={(evt) => setDeletingEvent(evt)}
          />
        </AnimatedContent>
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
