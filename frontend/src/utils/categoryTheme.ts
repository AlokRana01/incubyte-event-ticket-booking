import {
  Briefcase,
  Calendar,
  Camera,
  Code2,
  Cpu,
  Database,
  Drama,
  Laugh,
  Lightbulb,
  Mic2,
  Music,
  Rocket,
  Sparkles,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import { API_BASE_URL } from '../services/apiClient';

export interface CategoryVisualTheme {
  icon: LucideIcon;
  bannerGradient: string;
  accentBar: string;
  iconBg: string;
  iconText: string;
  pillBorder: string;
}

const CONCERT_THEME: CategoryVisualTheme = {
  icon: Music,
  bannerGradient: 'from-violet-500/20 via-[#150d2a] to-teal-500/15',
  accentBar: 'from-violet-500 via-fuchsia-500 to-indigo-500',
  iconBg: 'bg-violet-600 text-white shadow-xs',
  iconText: 'text-violet-300',
  pillBorder: 'border-violet-500/30',
};

const CONFERENCE_THEME: CategoryVisualTheme = {
  icon: Mic2,
  bannerGradient: 'from-sky-500/20 via-[#140d2a] to-indigo-500/15',
  accentBar: 'from-sky-500 via-violet-500 to-teal-400',
  iconBg: 'bg-sky-600 text-white shadow-xs',
  iconText: 'text-sky-300',
  pillBorder: 'border-sky-500/30',
};

const SPORTS_THEME: CategoryVisualTheme = {
  icon: Trophy,
  bannerGradient: 'from-teal-500/20 via-[#0d1924] to-violet-500/15',
  accentBar: 'from-teal-400 via-emerald-400 to-violet-500',
  iconBg: 'bg-teal-600 text-white shadow-xs',
  iconText: 'text-teal-300',
  pillBorder: 'border-teal-500/30',
};

const THEATRE_THEME: CategoryVisualTheme = {
  icon: Drama,
  bannerGradient: 'from-amber-500/20 via-[#1b0f29] to-rose-500/15',
  accentBar: 'from-amber-400 via-rose-500 to-violet-500',
  iconBg: 'bg-amber-600 text-white shadow-xs',
  iconText: 'text-amber-300',
  pillBorder: 'border-amber-500/30',
};

const CATEGORY_THEMES: Record<string, CategoryVisualTheme> = {
  concert: CONCERT_THEME,
  'live music concert': CONCERT_THEME,
  conference: CONFERENCE_THEME,
  'technology conference': CONFERENCE_THEME,
  sports: SPORTS_THEME,
  'sports tournament': SPORTS_THEME,
  theatre: THEATRE_THEME,
  'cultural festival': THEATRE_THEME,
  'ai & machine learning workshop': {
    ...CONFERENCE_THEME,
    icon: Cpu,
  },
  'startup networking event': {
    ...SPORTS_THEME,
    icon: Rocket,
  },
  'business summit': {
    ...CONFERENCE_THEME,
    icon: Briefcase,
  },
  'stand-up comedy show': {
    ...THEATRE_THEME,
    icon: Laugh,
  },
  'data science workshop': {
    ...CONFERENCE_THEME,
    icon: Database,
  },
  'photography exhibition': {
    ...CONCERT_THEME,
    icon: Camera,
  },
  'entrepreneurship seminar': {
    ...SPORTS_THEME,
    icon: Lightbulb,
  },
  'web development bootcamp': {
    ...CONFERENCE_THEME,
    icon: Code2,
  },
};

const DEFAULT_THEME: CategoryVisualTheme = {
  icon: Sparkles,
  bannerGradient: 'from-violet-500/20 via-[#140c29] to-teal-500/15',
  accentBar: 'from-violet-500 to-teal-400',
  iconBg: 'bg-violet-600 text-white shadow-xs',
  iconText: 'text-violet-300',
  pillBorder: 'border-[#271e37]',
};

export function getCategoryVisualTheme(category: string): CategoryVisualTheme {
  const normalized = category.trim().toLowerCase();
  return CATEGORY_THEMES[normalized] ?? DEFAULT_THEME;
}

export function getAvailabilityMeter(
  availableSeats: number,
  totalSeats?: number | null,
): {
  percent: number;
  barColor: string;
  textColor: string;
  hint: string;
} {
  if (availableSeats <= 0) {
    return {
      percent: 0,
      barColor: 'bg-rose-500',
      textColor: 'text-rose-400',
      hint: 'Sold out',
    };
  }
  if (availableSeats <= 10) {
    return {
      percent: Math.max(12, Math.min(35, availableSeats * 3)),
      barColor: 'bg-amber-400',
      textColor: 'text-amber-400',
      hint: `Only ${availableSeats} left`,
    };
  }
  const denominator = totalSeats && totalSeats > 0 ? totalSeats : 150;
  return {
    percent: Math.min(100, Math.max(15, Math.round((availableSeats / denominator) * 100))),
    barColor: 'bg-teal-400',
    textColor: 'text-teal-400',
    hint: 'Good availability',
  };
}

export function resolveEventImageUrl(imageUrl?: string | null): string | null {
  if (!imageUrl) return null;
  const trimmed = imageUrl.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/')) {
    const base = API_BASE_URL.replace(/\/+$/, '');
    return `${base}${trimmed}`;
  }
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return null;
}

export function formatEventTime(timeValue?: string | null): string | null {
  if (!timeValue) return null;
  const parts = timeValue.split(':');
  if (parts.length < 2) return timeValue;
  const hours = Number(parts[0]);
  const minutes = Number(parts[1]);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return timeValue;
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatTimeRange(
  startTime?: string | null,
  endTime?: string | null,
): string | null {
  const start = formatEventTime(startTime);
  const end = formatEventTime(endTime);
  if (start && end) return `${start} – ${end}`;
  return start ?? end ?? null;
}

export const FALLBACK_EVENT_ICON = Calendar;
