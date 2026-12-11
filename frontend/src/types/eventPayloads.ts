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
  venue: string;
  category: string;
  event_date: string;
  ticket_price: string;
  available_seats: number;
}

export type EventUpdatePayload = EventCreatePayload;
