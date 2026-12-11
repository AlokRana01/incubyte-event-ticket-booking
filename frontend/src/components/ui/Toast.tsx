import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { ToastVariant } from '../../context/ToastContext';
import { useToast } from '../../hooks/useToast';

const TOAST_STYLES: Record<ToastVariant, string> = {
  success: 'border-emerald-500/35 bg-[#071f17]/95 text-emerald-200',
  error: 'border-rose-500/35 bg-[#240914]/95 text-rose-200',
  warning: 'border-amber-500/35 bg-[#241807]/95 text-amber-200',
  info: 'border-violet-500/35 bg-[#120a26]/95 text-violet-200',
};

const TOAST_ICONS: Record<ToastVariant, typeof Info> = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();
  const prefersReducedMotion = useReducedMotion();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed right-4 bottom-4 left-4 z-50 flex flex-col gap-2 sm:left-auto sm:w-full sm:max-w-sm"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const Icon = TOAST_ICONS[toast.variant];
          return (
            <motion.div
              key={toast.id}
              role="status"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12, scale: 0.96 }}
              animate={prefersReducedMotion ? undefined : { opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className={`flex items-start gap-3 rounded-xl border p-3.5 shadow-lg backdrop-blur-xs ${TOAST_STYLES[toast.variant]}`}
            >
              <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p className="flex-1 text-sm font-medium">{toast.message}</p>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismissToast(toast.id)}
                className="cursor-pointer rounded p-0.5 opacity-70 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
