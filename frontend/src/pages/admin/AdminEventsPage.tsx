import { ShieldCheck } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { EmptyState } from '../../components/ui/EmptyState';

export function AdminEventsPage() {
  return (
    <section>
      <PageHeader
        title="Admin Event Management"
        subtitle="Create, update, delete, and manage seat inventory across all events."
      />
      <EmptyState
        icon={<ShieldCheck className="h-6 w-6" />}
        title="Admin Console Ready"
        description="Event management forms and seat inventory controls will be connected in the next step."
      />
    </section>
  );
}
