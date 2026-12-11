import { Ticket } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { EmptyState } from '../../components/ui/EmptyState';

export function BookingsPage() {
  return (
    <section>
      <PageHeader
        title="My Bookings"
        subtitle="Review your confirmed and cancelled ticket reservations."
      />
      <EmptyState
        icon={<Ticket className="h-6 w-6" />}
        title="My Bookings Ready"
        description="Your booking history and cancellation workflow will be connected in the next step."
      />
    </section>
  );
}
