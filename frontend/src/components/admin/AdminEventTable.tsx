import { Edit2, PlusCircle, Trash2 } from 'lucide-react';
import type { EventItem } from '../../types/event';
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
      {/* Desktop / Tablet Table */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
              <tr>
                <th scope="col" className="px-4 py-3.5">Event</th>
                <th scope="col" className="px-4 py-3.5">Venue &amp; Date</th>
                <th scope="col" className="px-4 py-3.5">Price</th>
                <th scope="col" className="px-4 py-3.5">Seats</th>
                <th scope="col" className="px-4 py-3.5">Status</th>
                <th scope="col" className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {events.map((evt) => {
                const isPast = hasEventStarted(evt);
                return (
                  <tr key={evt.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-4">
                      <p className="font-semibold text-slate-900">{evt.name}</p>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="font-mono text-xs text-slate-500">
                          {evt.event_code}
                        </span>
                        <Badge variant="brand" className="capitalize">
                          {evt.category}
                        </Badge>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-slate-600">
                      <p className="font-medium text-slate-800">{evt.venue}</p>
                      <p className="text-xs text-slate-500">
                        {formatDateTime(evt.event_date)}
                      </p>
                    </td>
                    <td className="px-4 py-4 font-semibold tabular-nums text-slate-900">
                      {formatCurrency(evt.ticket_price)}
                    </td>
                    <td className="px-4 py-4 font-semibold tabular-nums text-slate-900">
                      {evt.available_seats}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant={evt.is_active ? 'success' : 'neutral'}>
                          {evt.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                        <Badge variant={isPast ? 'warning' : 'secondary'}>
                          {isPast ? 'Past' : 'Upcoming'}
                        </Badge>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onEdit(evt)}
                          aria-label={`Edit ${evt.name}`}
                        >
                          <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => onAddSeats(evt)}
                          aria-label={`Add seats to ${evt.name}`}
                        >
                          <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          Add Seats
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => onDelete(evt)}
                          aria-label={`Delete ${evt.name}`}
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

      {/* Mobile Card List */}
      <div className="space-y-3 md:hidden">
        {events.map((evt) => {
          const isPast = hasEventStarted(evt);
          return (
            <div
              key={evt.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-slate-900">{evt.name}</h3>
                  <p className="font-mono text-xs text-slate-500">
                    {evt.event_code}
                  </p>
                </div>
                <Badge variant={evt.is_active ? 'success' : 'neutral'}>
                  {evt.is_active ? 'Active' : 'Inactive'}
                </Badge>
              </div>
              <div className="mt-3 space-y-1 text-sm text-slate-600">
                <p>{evt.venue}</p>
                <p>{formatDateTime(evt.event_date)}</p>
                <p className="font-medium text-slate-900 tabular-nums">
                  {formatCurrency(evt.ticket_price)} • {evt.available_seats} seats
                </p>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge variant="brand" className="capitalize">
                  {evt.category}
                </Badge>
                <Badge variant={isPast ? 'warning' : 'secondary'}>
                  {isPast ? 'Past' : 'Upcoming'}
                </Badge>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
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
          );
        })}
      </div>
    </div>
  );
}
