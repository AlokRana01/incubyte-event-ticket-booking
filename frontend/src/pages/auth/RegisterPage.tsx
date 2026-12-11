import { CheckCircle2, Eye, EyeOff, ShieldCheck, Sparkles, UserPlus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AnimatedContent } from '../../components/reactbits/AnimatedContent';
import { BlurText } from '../../components/reactbits/BlurText';
import { GradientText } from '../../components/reactbits/GradientText';
import { ShinyText } from '../../components/reactbits/ShinyText';
import { SpotlightCard } from '../../components/reactbits/SpotlightCard';
import { Button } from '../../components/ui/Button';
import { ErrorBanner } from '../../components/ui/ErrorBanner';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import type { ApiError } from '../../types/api';

interface RegisterErrors {
  name?: string;
  email?: string;
  password?: string;
}

export function RegisterPage() {
  const { register, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<RegisterErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/events" replace />;
  }

  const validate = (): boolean => {
    const nextErrors: RegisterErrors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      nextErrors.name = 'Full name is required.';
    }

    if (!trimmedEmail) {
      nextErrors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      nextErrors.password = 'Password is required.';
    } else if (password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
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
      const created = await register({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      showToast('Account created successfully. Please sign in.', 'success');
      navigate('/login', {
        replace: true,
        state: { registeredEmail: created.email },
      });
    } catch (err) {
      const apiErr = err as ApiError;
      if (apiErr.fieldErrors) {
        setFieldErrors((prev) => ({ ...prev, ...apiErr.fieldErrors }));
      }
      setSubmitError(apiErr.message || 'Registration could not be completed.');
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
              <Sparkles className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
              <ShinyText>Create Your Attendee Pass</ShinyText>
            </div>

            <h2 className="text-4xl font-bold tracking-tight text-white">
              Join EventPass and book{' '}
              <GradientText>upcoming experiences</GradientText> in seconds.
            </h2>

            <p className="text-base leading-relaxed text-slate-300">
              Set up your personal account to explore upcoming events, track ticket references, and manage pre-event cancellations.
            </p>

            <ul className="space-y-3 text-sm text-slate-300">
              <li className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-500/15 text-teal-300 ring-1 ring-teal-500/30">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                </span>
                Search events easily by venue, category, date range, and price
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-violet-500/15 text-violet-300 ring-1 ring-violet-500/30">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                </span>
                Safe, private account with your booking passes always on hand
              </li>
            </ul>
          </div>
        </AnimatedContent>
      </div>

      <div className="mx-auto w-full max-w-md lg:col-span-6">
        <AnimatedContent distance={20} duration={0.45} delay={0.05} scale={0.98}>
          <SpotlightCard
            className="p-6 shadow-xl sm:p-8"
            spotlightColor="rgba(20, 184, 166, 0.16)"
          >
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-violet-600 text-white shadow-md shadow-violet-950/60">
              <UserPlus className="h-6 w-6" aria-hidden="true" />
            </div>
            <BlurText
              text="Create your account"
              as="h1"
              className="justify-center text-2xl font-bold text-white"
            />
            <p className="mt-1.5 text-sm text-slate-400">
              Register to browse upcoming events and book tickets.
            </p>
          </div>

          {submitError && (
            <div className="mb-5">
              <ErrorBanner title="Registration failed" message={submitError} />
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              label="Full name"
              type="text"
              name="name"
              autoComplete="name"
              placeholder="Alex Morgan"
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={fieldErrors.name}
              required
            />

            <Input
              label="Email address"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="alex@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldErrors.email}
              required
            />

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              helperText="Minimum 8 characters."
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

            <Button
              type="submit"
              variant="secondary"
              isLoading={isSubmitting}
              className="w-full"
              size="lg"
            >
              Create Account
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-400">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-violet-300 hover:text-violet-200"
            >
              Sign in
            </Link>
          </p>
          </SpotlightCard>
        </AnimatedContent>
      </div>
    </div>
  );
}
