export interface EventItem {
  id: string;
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
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
