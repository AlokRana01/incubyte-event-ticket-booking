import { RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { getCategoryVisualTheme } from '../../utils/categoryTheme';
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

  const activeChips: Array<{ field: keyof EventFilterState; label: string }> = [];
  if (filters.name.trim()) {
    activeChips.push({ field: 'name', label: `Search: "${filters.name.trim()}"` });
  }
  if (filters.venue.trim()) {
    activeChips.push({ field: 'venue', label: `Venue: ${filters.venue.trim()}` });
  }
  if (filters.category.trim()) {
    activeChips.push({ field: 'category', label: `Category: ${filters.category}` });
  }
  if (filters.minPrice.trim()) {
    activeChips.push({ field: 'minPrice', label: `Min: ₹${filters.minPrice}` });
  }
  if (filters.maxPrice.trim()) {
    activeChips.push({ field: 'maxPrice', label: `Max: ₹${filters.maxPrice}` });
  }
  if (filters.startDate.trim()) {
    activeChips.push({ field: 'startDate', label: `From: ${filters.startDate}` });
  }
  if (filters.endDate.trim()) {
    activeChips.push({ field: 'endDate', label: `To: ${filters.endDate}` });
  }

  return (
    <section
      aria-label="Search and filter events"
      className="mb-6 rounded-2xl border border-[#271e37] bg-[#0d071b]/95 p-5 shadow-lg shadow-black/30 sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#271e37] pb-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-300">
          <SlidersHorizontal className="h-4 w-4 text-violet-400" aria-hidden="true" />
          <span>Quick Topics</span>
        </div>
        <div
          role="group"
          aria-label="Quick topic filter pills"
          className="flex flex-wrap gap-2"
        >
          <button
            type="button"
            aria-pressed={filters.category === ''}
            onClick={() => updateField('category', '')}
            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
              filters.category === ''
                ? 'bg-violet-600 text-white shadow-xs'
                : 'border border-[#2e2249] bg-[#140c28] text-slate-300 hover:border-violet-400/40 hover:bg-[#1b1135] hover:text-white'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => {
            const selected = filters.category.toLowerCase() === cat.toLowerCase();
            const theme = getCategoryVisualTheme(cat);
            const Icon = theme.icon;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={selected}
                onClick={() => updateField('category', selected ? '' : cat)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium capitalize transition-all ${
                  selected
                    ? 'bg-violet-600 text-white shadow-xs'
                    : 'border border-[#2e2249] bg-[#140c28] text-slate-300 hover:border-violet-400/40 hover:bg-[#1b1135] hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor="filter-name"
            className="block text-xs font-medium uppercase tracking-wide text-slate-400"
          >
            Search Event
          </label>
          <div className="relative mt-1.5">
            <Search
              className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-500"
              aria-hidden="true"
            />
            <input
              id="filter-name"
              type="search"
              placeholder="Search by event name..."
              value={filters.name}
              onChange={(e) => updateField('name', e.target.value)}
              className="block h-10 w-full rounded-lg border border-[#2e2249] bg-[#120a24] py-2 pr-3 pl-9 text-sm text-slate-100 placeholder:text-slate-500 transition-colors focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/25"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="filter-venue"
            className="block text-xs font-medium uppercase tracking-wide text-slate-400"
          >
            Venue
          </label>
          <input
            id="filter-venue"
            type="text"
            placeholder="Filter by venue..."
            value={filters.venue}
            onChange={(e) => updateField('venue', e.target.value)}
            className="mt-1.5 block h-10 w-full rounded-lg border border-[#2e2249] bg-[#120a24] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 transition-colors focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/25"
          />
        </div>

        <div>
          <label
            htmlFor="filter-category"
            className="block text-xs font-medium uppercase tracking-wide text-slate-400"
          >
            Category
          </label>
          <select
            id="filter-category"
            value={filters.category}
            onChange={(e) => updateField('category', e.target.value)}
            className="mt-1.5 block h-10 w-full rounded-lg border border-[#2e2249] bg-[#120a24] px-3 py-2 text-sm text-slate-100 transition-colors focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/25"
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
              className="block text-xs font-medium uppercase tracking-wide text-slate-400"
            >
              Min Price (₹)
            </label>
            <input
              id="filter-min-price"
              type="number"
              min="0"
              step="0.01"
              placeholder="0"
              value={filters.minPrice}
              onChange={(e) => updateField('minPrice', e.target.value)}
              className="mt-1.5 block h-10 w-full rounded-lg border border-[#2e2249] bg-[#120a24] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 transition-colors focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/25"
            />
          </div>
          <div>
            <label
              htmlFor="filter-max-price"
              className="block text-xs font-medium uppercase tracking-wide text-slate-400"
            >
              Max Price (₹)
            </label>
            <input
              id="filter-max-price"
              type="number"
              min="0"
              step="0.01"
              placeholder="Any"
              value={filters.maxPrice}
              onChange={(e) => updateField('maxPrice', e.target.value)}
              className="mt-1.5 block h-10 w-full rounded-lg border border-[#2e2249] bg-[#120a24] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 transition-colors focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/25"
            />
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 border-t border-[#271e37] pt-4 sm:grid-cols-3 sm:items-end">
        <div>
          <label
            htmlFor="filter-start-date"
            className="block text-xs font-medium uppercase tracking-wide text-slate-400"
          >
            From Date
          </label>
          <input
            id="filter-start-date"
            type="date"
            value={filters.startDate}
            onChange={(e) => updateField('startDate', e.target.value)}
            className="mt-1.5 block h-10 w-full rounded-lg border border-[#2e2249] bg-[#120a24] px-3 py-2 text-sm text-slate-100 transition-colors focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/25"
          />
        </div>

        <div>
          <label
            htmlFor="filter-end-date"
            className="block text-xs font-medium uppercase tracking-wide text-slate-400"
          >
            To Date
          </label>
          <input
            id="filter-end-date"
            type="date"
            value={filters.endDate}
            onChange={(e) => updateField('endDate', e.target.value)}
            className="mt-1.5 block h-10 w-full rounded-lg border border-[#2e2249] bg-[#120a24] px-3 py-2 text-sm text-slate-100 transition-colors focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/25"
          />
        </div>

        <div className="flex justify-start sm:justify-end">
          <Button
            variant="outline"
            size="md"
            disabled={!hasActiveFilters}
            onClick={onReset}
            className="h-10 w-full sm:w-auto"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Clear Filters
          </Button>
        </div>
      </div>

      {activeChips.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#271e37] pt-3">
          <span className="text-xs font-medium text-slate-400">Active:</span>
          {activeChips.map((chip) => (
            <button
              key={chip.field}
              type="button"
              onClick={() => updateField(chip.field, '')}
              aria-label={`Remove ${chip.label}`}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-violet-500/35 bg-violet-500/15 px-2.5 py-1 text-xs font-medium text-violet-200 transition-colors hover:bg-violet-500/25"
            >
              <span>{chip.label}</span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          ))}
        </div>
      )}

      {validationError && (
        <p role="alert" className="mt-3 text-xs font-medium text-rose-400">
          {validationError}
        </p>
      )}
    </section>
  );
}
