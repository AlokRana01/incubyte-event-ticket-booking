import { CheckCircle2, Ticket, XCircle } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookingCard } from '../../components/bookings/BookingCard';
import { CancelBookingDialog } from '../../components/bookings/CancelBookingDialog';
import { PageHeader } from '../../components/layout/PageHeader';
import { AnimatedContent } from '../../components/reactbits/AnimatedContent';
import { AnimatedList } from '../../components/reactbits/AnimatedList';
import { CountUp } from '../../components/reactbits/CountUp';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorBanner } from '../../components/ui/ErrorBanner';
import { LoadingSkeleton } from '../../components/ui/LoadingSkeleton';
import { getMyBookings } from '../../services/bookingService';
import type { ApiError } from '../../types/api';
import type { BookingItem } from '../../types/booking';

type BookingFilterTab = 'ALL' | 'CONFIRMED' | 'CANCELLED';

export function BookingsPage() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [activeTab, setActiveTab] = useState<BookingFilterTab>('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookingToCancel, setBookingToCancel] = useState<BookingItem | null>(null);

  const loadBookings = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getMyBookings();
      setBookings(Array.isArray(data) ? data : []);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr.message || 'Unable to load your bookings.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const counts = useMemo(
    () => ({
      ALL: bookings.length,
      CONFIRMED: bookings.filter((b) => b.booking_status === 'CONFIRMED').length,
      CANCELLED: bookings.filter((b) => b.booking_status === 'CANCELLED').length,
    }),
    [bookings],
  );

  const filteredBookings = useMemo(() => {
    if (activeTab === 'ALL') return bookings;
    return bookings.filter((b) => b.booking_status === activeTab);
  }, [bookings, activeTab]);

  const handleBookingUpdated = () => {
    void loadBookings();
  };

  return (
    <section>
      <PageHeader
        eyebrow="Reservation History"
        title="My Bookings"
        subtitle="Track your confirmed ticket passes, price snapshots, and pre-event cancellations."
        actions={
          <Link to="/events">
            <Button variant="outline">Browse Events</Button>
          </Link>
        }
      />

      <AnimatedContent distance={18} duration={0.4}>
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="flex h-full items-center justify-between rounded-2xl border border-[#271e37] bg-[#0d071b] p-5 shadow-lg shadow-black/25">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Total Bookings
              </p>
              <p className="mt-1 text-3xl font-bold text-white">
                <CountUp to={counts.ALL} />
              </p>
            </div>
            <span
              aria-hidden="true"
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-800/80 text-slate-200 ring-1 ring-slate-700"
            >
              <Ticket className="h-5 w-5" />
            </span>
          </div>

          <div className="flex h-full items-center justify-between rounded-2xl border border-[#271e37] bg-[#0d071b] p-5 shadow-lg shadow-black/25">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Confirmed
              </p>
              <p className="mt-1 text-3xl font-bold text-emerald-400">
                <CountUp to={counts.CONFIRMED} />
              </p>
            </div>
            <span
              aria-hidden="true"
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30"
            >
              <CheckCircle2 className="h-5 w-5" />
            </span>
          </div>

          <div className="flex h-full items-center justify-between rounded-2xl border border-[#271e37] bg-[#0d071b] p-5 shadow-lg shadow-black/25">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Cancelled
              </p>
              <p className="mt-1 text-3xl font-bold text-rose-400">
                <CountUp to={counts.CANCELLED} />
              </p>
            </div>
            <span
              aria-hidden="true"
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30"
            >
              <XCircle className="h-5 w-5" />
            </span>
          </div>
        </div>
      </AnimatedContent>

      <div
        role="tablist"
        aria-label="Filter bookings by status"
        className="mb-6 flex w-full flex-wrap gap-1.5 rounded-2xl border border-[#271e37] bg-[#0d071b] p-1.5 shadow-xs sm:inline-flex sm:w-auto"
      >
        {(
          [
            { key: 'ALL', label: `All (${counts.ALL})` },
            { key: 'CONFIRMED', label: `Confirmed (${counts.CONFIRMED})` },
            { key: 'CANCELLED', label: `Cancelled (${counts.CANCELLED})` },
          ] as const
        ).map((tab) => {
          const selected = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.key)}
              className={`flex-1 cursor-pointer rounded-xl px-4 py-2 text-center text-sm font-medium transition-all sm:flex-initial ${
                selected
                  ? 'bg-violet-600 text-white shadow-xs'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="mb-6">
          <ErrorBanner
            title="Could not load bookings"
            message={error}
            onRetry={loadBookings}
          />
        </div>
      )}

      {isLoading ? (
        <div className="space-y-4">
          <LoadingSkeleton lines={3} />
          <LoadingSkeleton lines={3} />
        </div>
      ) : filteredBookings.length === 0 ? (
        <EmptyState
          icon={<Ticket className="h-6 w-6" />}
          title={
            activeTab === 'ALL'
              ? 'No bookings yet'
              : `No ${activeTab.toLowerCase()} bookings`
          }
          description={
            activeTab === 'ALL'
              ? 'Explore upcoming events and reserve your first tickets.'
              : 'Bookings matching this status will appear here.'
          }
          action={
            activeTab === 'ALL' ? (
              <Link to="/events">
                <Button>Explore Events</Button>
              </Link>
            ) : (
              <Button variant="outline" onClick={() => setActiveTab('ALL')}>
                Show All Bookings
              </Button>
            )
          }
        />
      ) : (
        <AnimatedList
          items={filteredBookings}
          getKey={(b) => b.id}
          className="space-y-4"
          renderItem={(booking) => (
            <BookingCard
              booking={booking}
              onRequestCancel={(item) => setBookingToCancel(item)}
            />
          )}
        />
      )}

      <CancelBookingDialog
        booking={bookingToCancel}
        isOpen={Boolean(bookingToCancel)}
        onClose={() => setBookingToCancel(null)}
        onCancelled={handleBookingUpdated}
      />
    </section>
  );
}
