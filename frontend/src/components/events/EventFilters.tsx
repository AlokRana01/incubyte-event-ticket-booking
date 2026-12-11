import { RotateCcw, Search } from 'lucide-react';
import { Button } from '../ui/Button';

export interface EventFilterState {
  name: string;
  venue: string;
  category: string;
  startDate: string;
  endDate: string;
  minPrice: string;
  maxPrice: string;
}

export const INITIAL_EVENT_FILTERS: EventFilterState = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

interface EventFiltersProps {
  filters: EventFilterState;
  categories: string[];
  validationError: string | null;
  onChange: (next: EventFilterState) => void;
  onReset: () => void;
}

export function EventFilters({
  filters,
  categories,
  validationError,
  onChange,
  onReset,
}: EventFiltersProps) {
  const updateField = (field: keyof EventFilterState, value: string) => {
    onChange({ ...filters, [field]: value });
  };

  const hasActiveFilters = Object.values(filters).some((v) => v.trim() !== '');

  return (
    <section
      aria-label="Search and filter events"
      className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor="filter-name"
            className="block text-xs font-medium uppercase tracking-wide text-slate-600"
          >
            Search Event
          </label>
          <div className="relative mt-1.5">
            <Search
              className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="filter-name"
              type="search"
              placeholder="Search by event name..."
              value={filters.name}
              onChange={(e) => updateField('name', e.target.value)}
              className="block w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="filter-venue"
            className="block text-xs font-medium uppercase tracking-wide text-slate-600"
          >
            Venue
          </label>
          <input
            id="filter-venue"
            type="text"
            placeholder="Filter by venue..."
            value={filters.venue}
            onChange={(e) => updateField('venue', e.target.value)}
            className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div>
          <label
            htmlFor="filter-category"
            className="block text-xs font-medium uppercase tracking-wide text-slate-600"
          >
            Category
          </label>
          <select
            id="filter-category"
            value={filters.category}
            onChange={(e) => updateField('category', e.target.value)}
            className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat.charAt(0).toUpperCase() + cat.slice(1)}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label
              htmlFor="filter-min-price"
              className="block text-xs font-medium uppercase tracking-wide text-slate-600"
            >
              Min Price
            </label>
            <input
              id="filter-min-price"
              type="number"
              min="0"
              step="0.01"
              placeholder="0"
              value={filters.minPrice}
              onChange={(e) => updateField('minPrice', e.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
          <div>
            <label
              htmlFor="filter-max-price"
              className="block text-xs font-medium uppercase tracking-wide text-slate-600"
            >
              Max Price
            </label>
            <input
              id="filter-max-price"
              type="number"
              min="0"
              step="0.01"
              placeholder="Any"
              value={filters.maxPrice}
              onChange={(e) => updateField('maxPrice', e.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3 sm:items-end">
        <div>
          <label
            htmlFor="filter-start-date"
            className="block text-xs font-medium uppercase tracking-wide text-slate-600"
          >
            From Date
          </label>
          <input
            id="filter-start-date"
            type="date"
            value={filters.startDate}
            onChange={(e) => updateField('startDate', e.target.value)}
            className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div>
          <label
            htmlFor="filter-end-date"
            className="block text-xs font-medium uppercase tracking-wide text-slate-600"
          >
            To Date
          </label>
          <input
            id="filter-end-date"
            type="date"
            value={filters.endDate}
            onChange={(e) => updateField('endDate', e.target.value)}
            className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div className="flex justify-start sm:justify-end">
          <Button
            variant="outline"
            size="md"
            disabled={!hasActiveFilters}
            onClick={onReset}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Clear Filters
          </Button>
        </div>
      </div>

      {validationError && (
        <p role="alert" className="mt-3 text-xs font-medium text-rose-600">
          {validationError}
        </p>
      )}
    </section>
  );
}
