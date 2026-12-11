import { lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminRoute } from '../components/common/AdminRoute';
import { ProtectedRoute } from '../components/common/ProtectedRoute';
import { AppShell } from '../components/layout/AppShell';
import { NotFoundPage } from '../pages/NotFoundPage';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';

const EventsPage = lazy(() =>
  import('../pages/events/EventsPage').then((module) => ({ default: module.EventsPage })),
);
const EventDetailsPage = lazy(() =>
  import('../pages/events/EventDetailsPage').then((module) => ({
    default: module.EventDetailsPage,
  })),
);
const BookingsPage = lazy(() =>
  import('../pages/bookings/BookingsPage').then((module) => ({
    default: module.BookingsPage,
  })),
);
const AdminEventsPage = lazy(() =>
  import('../pages/admin/AdminEventsPage').then((module) => ({
    default: module.AdminEventsPage,
  })),
);

export function AppRouter() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<Navigate to="/events" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/events" element={<EventsPage />} />
          <Route path="/events/:eventId" element={<EventDetailsPage />} />
          <Route path="/bookings" element={<BookingsPage />} />
        </Route>

        <Route element={<AdminRoute />}>
          <Route path="/admin/events" element={<AdminEventsPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
