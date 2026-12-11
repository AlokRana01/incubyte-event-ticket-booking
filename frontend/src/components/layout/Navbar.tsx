import { Calendar, LogOut, Menu, ShieldCheck, Ticket, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

interface NavPillLinkProps {
  to: string;
  active: boolean;
  prefersReducedMotion: boolean | null;
  children: ReactNode;
}

function NavPillLink({
  to,
  active,
  prefersReducedMotion,
  children,
}: NavPillLinkProps) {
  return (
    <NavLink
      to={to}
      className={`relative inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${
        active ? 'text-violet-200' : 'text-slate-300 hover:bg-white/5 hover:text-white'
      }`}
    >
      {active &&
        (prefersReducedMotion ? (
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-lg bg-violet-500/15 ring-1 ring-violet-500/35"
          />
        ) : (
          <motion.span
            layoutId="navbar-active-pill"
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            aria-hidden="true"
            className="absolute inset-0 rounded-lg bg-violet-500/15 ring-1 ring-violet-500/35"
          />
        ))}
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </NavLink>
  );
}

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    setMobileOpen(false);
    navigate('/login', { replace: true, state: null });
    logout();
  };

  const mobileNavLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-violet-500/15 text-violet-200 ring-1 ring-violet-500/35'
        : 'text-slate-300 hover:bg-white/5 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#271e37] bg-[#060010]/85 shadow-md shadow-black/30 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          to={isAuthenticated ? '/events' : '/login'}
          className="group flex items-center gap-2.5 rounded-lg font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-teal-500 text-white shadow-sm shadow-violet-950/50 transition-transform duration-150 group-hover:scale-105 motion-reduce:group-hover:scale-100">
            <Ticket className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-base tracking-tight sm:text-lg">EventPass</span>
        </Link>

        {isAuthenticated && user ? (
          <>
            <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
              <NavPillLink
                to="/events"
                active={location.pathname.startsWith('/events')}
                prefersReducedMotion={prefersReducedMotion}
              >
                <Calendar className="h-4 w-4" aria-hidden="true" />
                Events
              </NavPillLink>
              <NavPillLink
                to="/bookings"
                active={location.pathname.startsWith('/bookings')}
                prefersReducedMotion={prefersReducedMotion}
              >
                <Ticket className="h-4 w-4" aria-hidden="true" />
                My Bookings
              </NavPillLink>
              {isAdmin && (
                <NavPillLink
                  to="/admin/events"
                  active={location.pathname.startsWith('/admin/events')}
                  prefersReducedMotion={prefersReducedMotion}
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Admin Events
                </NavPillLink>
              )}
            </nav>

            <div className="hidden items-center gap-3 md:flex">
              <div className="flex items-center gap-2 rounded-full border border-[#271e37] bg-[#120a24] py-1 pr-3 pl-1.5 shadow-xs">
                <span
                  aria-hidden="true"
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-violet-600 text-[11px] font-bold text-white"
                >
                  {getInitials(user.name)}
                </span>
                <span className="text-sm font-medium text-slate-100">{user.name}</span>
                <Badge variant={isAdmin ? 'brand' : 'secondary'}>{user.role}</Badge>
              </div>
              <Button variant="outline" size="sm" onClick={handleLogout}>
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Logout
              </Button>
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="cursor-pointer rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 md:hidden"
            >
              {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </>
        ) : (
          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="rounded-lg bg-violet-600 px-3.5 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-violet-500"
            >
              Register
            </Link>
          </div>
        )}
      </div>

      {isAuthenticated && user && mobileOpen && (
        <div className="border-t border-[#271e37] bg-[#0d071b] px-4 py-3 md:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            <NavLink
              to="/events"
              className={mobileNavLinkClass}
              onClick={() => setMobileOpen(false)}
            >
              <Calendar className="h-4 w-4" aria-hidden="true" />
              Events
            </NavLink>
            <NavLink
              to="/bookings"
              className={mobileNavLinkClass}
              onClick={() => setMobileOpen(false)}
            >
              <Ticket className="h-4 w-4" aria-hidden="true" />
              My Bookings
            </NavLink>
            {isAdmin && (
              <NavLink
                to="/admin/events"
                className={mobileNavLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Admin Events
              </NavLink>
            )}
          </nav>
          <div className="mt-3 flex items-center justify-between border-t border-[#271e37] pt-3">
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-violet-600 text-xs font-bold text-white"
              >
                {getInitials(user.name)}
              </span>
              <span className="text-sm font-medium text-slate-100">{user.name}</span>
              <Badge variant={isAdmin ? 'brand' : 'secondary'}>{user.role}</Badge>
            </div>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Logout
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
