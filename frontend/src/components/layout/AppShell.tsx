import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { ToastContainer } from '../ui/Toast';
import { Navbar } from './Navbar';

function RouteLoadingFallback() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <LoadingSpinner size="lg" label="Loading page" />
    </div>
  );
}

export function AppShell() {
  return (
    <div className="min-h-screen bg-[#060010] text-slate-100">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Suspense fallback={<RouteLoadingFallback />}>
          <Outlet />
        </Suspense>
      </main>
      <ToastContainer />
    </div>
  );
}
