export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface BookingEventSummary {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  city?: string | null;
  category: string;
  event_date: string;
  image_url?: string | null;
  is_active: boolean;
}

export interface BookingItem {
  id: string;
  booking_reference: string;
  user_id: string;
  event_id: string;
  quantity: number;
  unit_price: string;
  total_amount: string;
  booking_status: BookingStatus;
  created_at: string;
  updated_at: string;
  event: BookingEventSummary;
}
