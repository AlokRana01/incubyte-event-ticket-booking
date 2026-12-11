import { apiClient } from './apiClient';
import type { BookingItem } from '../types/booking';

export interface CreateBookingPayload {
  event_id: string;
  quantity: number;
}

export async function createBooking(
  payload: CreateBookingPayload,
): Promise<BookingItem> {
  const { data } = await apiClient.post<BookingItem>('/api/bookings/', {
    event_id: payload.event_id,
    quantity: payload.quantity,
  });
  return data;
}

export async function getMyBookings(): Promise<BookingItem[]> {
  const { data } = await apiClient.get<BookingItem[]>('/api/bookings/me');
  return data;
}

export async function getBookingById(bookingId: string): Promise<BookingItem> {
  const { data } = await apiClient.get<BookingItem>(`/api/bookings/${bookingId}`);
  return data;
}

export async function cancelBooking(bookingId: string): Promise<BookingItem> {
  const { data } = await apiClient.post<BookingItem>(
    `/api/bookings/${bookingId}/cancel`,
  );
  return data;
}
