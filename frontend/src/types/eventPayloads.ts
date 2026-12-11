export interface EventSearchParams {
  name?: string;
  venue?: string;
  category?: string;
  start_date?: string;
  end_date?: string;
  min_price?: string;
  max_price?: string;
}

export interface EventCreatePayload {
  event_code: string;
  name: string;
  description?: string | null;
  venue: string;
  venue_address?: string | null;
  city?: string | null;
  category: string;
  event_date: string;
  start_time?: string | null;
  end_time?: string | null;
  ticket_price: string;
  total_seats?: number | null;
  available_seats: number;
  image_url?: string | null;
}

export type EventUpdatePayload = EventCreatePayload;
