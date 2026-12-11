import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SpotlightCard } from '../components/reactbits/SpotlightCard';
import { Button } from '../components/ui/Button';
import { useAuth } from '../hooks/useAuth';

export function NotFoundPage() {
  const { isAuthenticated } = useAuth();

  return (
    <section className="mx-auto flex min-h-[60vh] max-w-md flex-col justify-center">
      <SpotlightCard className="p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-500/30">
          <Compass className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="text-xs font-bold uppercase tracking-widest text-violet-400">
          Error 404
        </p>
        <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
          Page not found
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          The page you requested does not exist or has moved.
        </p>
        <div className="mt-6 flex justify-center">
          <Link to={isAuthenticated ? '/events' : '/login'}>
            <Button size="lg">
              {isAuthenticated ? 'Back to Events' : 'Go to Sign In'}
            </Button>
          </Link>
        </div>
      </SpotlightCard>
    </section>
  );
}
