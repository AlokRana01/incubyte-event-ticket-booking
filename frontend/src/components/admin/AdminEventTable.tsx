import { Edit2, PlusCircle, Trash2 } from 'lucide-react';
import type { EventItem } from '../../types/event';
import {
  formatTimeRange,
  getCategoryVisualTheme,
  resolveEventImageUrl,
} from '../../utils/categoryTheme';
import { hasEventStarted } from '../../utils/eventStatus';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface AdminEventTableProps {
  events: EventItem[];
  onEdit: (event: EventItem) => void;
  onAddSeats: (event: EventItem) => void;
  onDelete: (event: EventItem) => void;
}

export function AdminEventTable({
  events,
  onEdit,
  onAddSeats,
  onDelete,
}: AdminEventTableProps) {
  return (
    <div className="space-y-4">
      {/* Desktop / Laptop Table */}
      <div className="hidden overflow-hidden rounded-2xl border border-[#271e37] bg-[#0d071b] shadow-lg shadow-black/30 lg:block">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#271e37] text-left text-sm">
            <thead className="bg-[#130b26] text-xs font-semibold uppercase tracking-wide text-slate-300">
              <tr>
                <th scope="col" className="px-5 py-3.5">Event</th>
                <th scope="col" className="px-5 py-3.5">Venue &amp; Date</th>
                <th scope="col" className="px-5 py-3.5">Price</th>
                <th scope="col" className="px-5 py-3.5">Seats</th>
                <th scope="col" className="px-5 py-3.5">Status</th>
                <th scope="col" className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#271e37] bg-[#0d071b]">
              {events.map((evt) => {
                const isPast = hasEventStarted(evt);
                const theme = getCategoryVisualTheme(evt.category);
                const CategoryIcon = theme.icon;
                const posterSrc = resolveEventImageUrl(evt.image_url);
                const timeRange = formatTimeRange(evt.start_time, evt.end_time);

                return (
                  <tr
                    key={evt.id}
                    className="transition-colors hover:bg-violet-500/5"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-start gap-3">
                        {posterSrc ? (
                          <img
                            src={posterSrc}
                            alt={evt.name}
                            className="mt-0.5 h-10 w-14 shrink-0 rounded-lg border border-[#2e2249] object-cover"
                          />
                        ) : (
                          <span
                            aria-hidden="true"
                            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${theme.iconBg}`}
                          >
                            <CategoryIcon className="h-4 w-4" />
                          </span>
                        )}
                        <div>
                          <p className="font-semibold text-white">{evt.name}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <span className="rounded border border-[#271e37] bg-[#160e2d] px-1.5 py-0.5 font-mono text-xs text-slate-300">
                              {evt.event_code}
                            </span>
                            <Badge variant="brand" className="capitalize">
                              {evt.category}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-slate-400">
                      <p className="font-medium text-slate-200">
                        {evt.venue}
                        {evt.city ? `, ${evt.city}` : ''}
                      </p>
                      <p className="text-xs text-slate-400">
                        {formatDateTime(evt.event_date)}
                        {timeRange ? ` (${timeRange})` : ''}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 font-semibold tabular-nums text-white">
                      {Number(evt.ticket_price) === 0
                        ? 'Free'
                        : formatCurrency(evt.ticket_price)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
                          evt.available_seats === 0
                            ? 'bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30'
                            : evt.available_seats <= 10
                              ? 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30'
                              : 'bg-slate-800/80 text-slate-200 ring-1 ring-slate-700'
                        }`}
                      >
                        {evt.total_seats != null
                          ? `${evt.available_seats}/${evt.total_seats}`
                          : evt.available_seats}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant={evt.is_active ? 'success' : 'neutral'}>
                          {evt.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                        <Badge variant={isPast ? 'warning' : 'secondary'}>
                          {isPast ? 'Past' : 'Upcoming'}
                        </Badge>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex shrink-0 justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onEdit(evt)}
                          aria-label={`Edit ${evt.name}`}
                          className="whitespace-nowrap"
                        >
                          <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => onAddSeats(evt)}
                          aria-label={`Add seats to ${evt.name}`}
                          className="whitespace-nowrap"
                        >
                          <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          Add Seats
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => onDelete(evt)}
                          aria-label={`Delete ${evt.name}`}
                          className="whitespace-nowrap"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile & Tablet Card Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:hidden">
        {events.map((evt) => {
          const isPast = hasEventStarted(evt);
          const theme = getCategoryVisualTheme(evt.category);
          const CategoryIcon = theme.icon;
          const posterSrc = resolveEventImageUrl(evt.image_url);

          return (
            <div
              key={evt.id}
              className="flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-[#271e37] bg-[#0d071b] shadow-lg shadow-black/25"
            >
              <div
                aria-hidden="true"
                className={`h-1 bg-gradient-to-r ${theme.accentBar}`}
              />
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-2.5">
                      {posterSrc ? (
                        <img
                          src={posterSrc}
                          alt={evt.name}
                          className="mt-0.5 h-10 w-14 shrink-0 rounded-lg border border-[#2e2249] object-cover"
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${theme.iconBg}`}
                        >
                          <CategoryIcon className="h-4 w-4" />
                        </span>
                      )}
                      <div className="min-w-0">
                        <h3 className="font-semibold text-white">{evt.name}</h3>
                        <p className="font-mono text-xs text-slate-400">
                          {evt.event_code}
                        </p>
                      </div>
                    </div>
                    <Badge variant={evt.is_active ? 'success' : 'neutral'} className="shrink-0">
                      {evt.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <div className="mt-3 space-y-1 text-sm text-slate-400">
                    <p>
                      {evt.venue}
                      {evt.city ? `, ${evt.city}` : ''}
                    </p>
                    <p>{formatDateTime(evt.event_date)}</p>
                    <p className="font-medium tabular-nums text-white">
                      {Number(evt.ticket_price) === 0
                        ? 'Free'
                        : formatCurrency(evt.ticket_price)}{' '}
                      • {evt.available_seats} seats
                    </p>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    <Badge variant="brand" className="capitalize">
                      {evt.category}
                    </Badge>
                    <Badge variant={isPast ? 'warning' : 'secondary'}>
                      {isPast ? 'Past' : 'Upcoming'}
                    </Badge>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  <Button variant="outline" size="sm" onClick={() => onEdit(evt)}>
                    Edit
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => onAddSeats(evt)}>
                    Add Seats
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => onDelete(evt)}>
                    Delete
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
