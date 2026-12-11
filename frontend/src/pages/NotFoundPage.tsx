import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { useAuth } from '../hooks/useAuth';

export function NotFoundPage() {
  const { isAuthenticated } = useAuth();

  return (
    <section className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center text-center">
      <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">
        404
      </p>
      <h1 className="mt-2 text-3xl font-bold text-slate-900">Page not found</h1>
      <p className="mt-2 text-sm text-slate-600">
        The page you requested does not exist or has moved.
      </p>
      <div className="mt-6">
        <Link to={isAuthenticated ? '/events' : '/login'}>
          <Button>{isAuthenticated ? 'Back to Events' : 'Go to Sign In'}</Button>
        </Link>
      </div>
    </section>
  );
}
