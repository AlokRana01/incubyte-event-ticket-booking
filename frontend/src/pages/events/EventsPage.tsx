import { Calendar } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { PageHeader } from '../../components/layout/PageHeader';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorBanner } from '../../components/ui/ErrorBanner';

interface EventsLocationState {
  unauthorizedMessage?: string;
}

export function EventsPage() {
  const location = useLocation();
  const state = (location.state as EventsLocationState | null) ?? null;

  return (
    <section>
      <PageHeader
        title="Upcoming Events"
        subtitle="Browse, search, and reserve tickets for upcoming live events."
      />
      {state?.unauthorizedMessage && (
        <div className="mb-6">
          <ErrorBanner title="Access restricted" message={state.unauthorizedMessage} />
        </div>
      )}
      <EmptyState
        icon={<Calendar className="h-6 w-6" />}
        title="Events Dashboard Ready"
        description="The full upcoming events catalog, search filters, and booking workflow will be implemented in the next step."
      />
    </section>
  );
}
