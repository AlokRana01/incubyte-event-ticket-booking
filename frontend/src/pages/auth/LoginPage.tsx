import { CheckCircle2, Eye, EyeOff, Lock, Sparkles, Ticket } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AnimatedContent } from '../../components/reactbits/AnimatedContent';
import { BlurText } from '../../components/reactbits/BlurText';
import { GradientText } from '../../components/reactbits/GradientText';
import { ShinyText } from '../../components/reactbits/ShinyText';
import { SpotlightCard } from '../../components/reactbits/SpotlightCard';
import { StarBorder } from '../../components/reactbits/StarBorder';
import { Button } from '../../components/ui/Button';
import { ErrorBanner } from '../../components/ui/ErrorBanner';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import type { ApiError } from '../../types/api';

interface LocationState {
  from?: { pathname?: string };
  registeredEmail?: string;
}

function getPostLoginDestination(
  fromPath: string | undefined,
  role: 'USER' | 'ADMIN' | undefined,
): string {
  if (!fromPath || fromPath === '/login') {
    return '/events';
  }
  if (fromPath.startsWith('/admin') && role !== 'ADMIN') {
    return '/events';
  }
  return fromPath;
}

export function LoginPage() {
  const { login, user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as LocationState | null) ?? null;

  const [email, setEmail] = useState(state?.registeredEmail ?? '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isAuthenticated) {
    return (
      <Navigate
        to={getPostLoginDestination(state?.from?.pathname, user?.role)}
        replace
      />
    );
  }

  const validate = (): boolean => {
    const nextErrors: { email?: string; password?: string } = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      nextErrors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      nextErrors.password = 'Password is required.';
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    if (!validate() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const signedInUser = await login({ email: email.trim(), password });
      showToast(`Welcome back, ${signedInUser.name}!`, 'success');
      const destination = getPostLoginDestination(
        state?.from?.pathname,
        signedInUser.role,
      );
      navigate(destination, { replace: true });
    } catch (err) {
      const apiErr = err as ApiError;
      if (apiErr.fieldErrors) {
        setFieldErrors((prev) => ({ ...prev, ...apiErr.fieldErrors }));
      }
      setSubmitError(apiErr.message || 'Unable to sign in.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto grid min-h-[calc(100vh-8rem)] max-w-5xl items-center gap-8 py-4 lg:grid-cols-12 lg:gap-12">
      <div className="hidden lg:col-span-6 lg:block">
        <AnimatedContent direction="horizontal" reverse distance={24} duration={0.45}>
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#2e2249] bg-[#120a24] px-3.5 py-1.5 text-xs font-semibold shadow-xs">
              <Sparkles className="h-3.5 w-3.5 text-violet-400" aria-hidden="true" />
              <ShinyText>EventPass Ticketing Platform</ShinyText>
            </div>

            <h2 className="text-4xl font-bold tracking-tight text-white">
              Reserve seats for{' '}
              <GradientText>live events</GradientText> with zero double-booking.
            </h2>

            <p className="text-base leading-relaxed text-slate-300">
              Browse upcoming concerts, conferences, sports, and theatre shows with real-time seat inventory and instant booking references.
            </p>

            <ul className="space-y-3 text-sm text-slate-300">
              <li className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                </span>
                Real-time seat availability updates the moment you book
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-violet-500/15 text-violet-300 ring-1 ring-violet-500/30">
                  <Ticket className="h-4 w-4" aria-hidden="true" />
                </span>
                Manage reservations and cancel anytime before the event starts
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-500/15 text-teal-300 ring-1 ring-teal-500/30">
                  <Lock className="h-4 w-4" aria-hidden="true" />
                </span>
                Clear ticket pricing with instant booking confirmation
              </li>
            </ul>
          </div>
        </AnimatedContent>
      </div>

      <div className="mx-auto w-full max-w-md lg:col-span-6">
        <AnimatedContent distance={20} duration={0.45} delay={0.05} scale={0.98}>
          <SpotlightCard className="p-6 shadow-xl sm:p-8">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-teal-500 text-white shadow-md shadow-violet-950/60">
              <Ticket className="h-6 w-6" aria-hidden="true" />
            </div>
            <BlurText
              text="Sign in to EventPass"
              as="h1"
              className="justify-center text-2xl font-bold text-white"
            />
            <p className="mt-1.5 text-sm text-slate-400">
              Access upcoming events, reservations, and your tickets.
            </p>
          </div>

          {submitError && (
            <div className="mb-5">
              <ErrorBanner title="Sign in failed" message={submitError} />
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              label="Email address"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldErrors.email}
              required
            />

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={fieldErrors.password}
              required
              rightElement={
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="cursor-pointer rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
            />

            <StarBorder className="w-full">
              <Button
                type="submit"
                isLoading={isSubmitting}
                className="w-full"
                size="lg"
              >
                Sign In
              </Button>
            </StarBorder>
          </form>

          <p className="mt-6 text-center text-sm text-slate-400">
            Don&apos;t have an account?{' '}
            <Link
              to="/register"
              className="font-semibold text-violet-300 hover:text-violet-200"
            >
              Create one
            </Link>
          </p>
          </SpotlightCard>
        </AnimatedContent>
      </div>
    </div>
  );
}
