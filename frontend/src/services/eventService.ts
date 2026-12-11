import { apiClient } from './apiClient';
import type { EventItem } from '../types/event';
import type {
  EventCreatePayload,
  EventSearchParams,
  EventUpdatePayload,
} from '../types/eventPayloads';

export async function getUpcomingEvents(): Promise<EventItem[]> {
  const { data } = await apiClient.get<EventItem[]>('/api/events');
  return data;
}

export async function searchUpcomingEvents(
  params: EventSearchParams,
): Promise<EventItem[]> {
  const cleanParams: Record<string, string> = {};
  (Object.entries(params) as Array<[keyof EventSearchParams, string | undefined]>).forEach(
    ([key, value]) => {
      if (value !== undefined && value.trim() !== '') {
        cleanParams[key] = value.trim();
      }
    },
  );

  const { data } = await apiClient.get<EventItem[]>('/api/events/search', {
    params: cleanParams,
  });
  return data;
}

export async function getAdminEvents(): Promise<EventItem[]> {
  const { data } = await apiClient.get<EventItem[]>('/api/events/admin');
  return data;
}

export async function createEvent(payload: EventCreatePayload): Promise<EventItem> {
  const { data } = await apiClient.post<EventItem>('/api/events', payload);
  return data;
}

export async function updateEvent(
  eventId: string,
  payload: EventUpdatePayload,
): Promise<EventItem> {
  const { data } = await apiClient.put<EventItem>(`/api/events/${eventId}`, payload);
  return data;
}

export async function deleteEvent(eventId: string): Promise<void> {
  await apiClient.delete(`/api/events/${eventId}`);
}

export async function addEventSeats(
  eventId: string,
  seats: number,
): Promise<EventItem> {
  const { data } = await apiClient.post<EventItem>(
    `/api/events/${eventId}/add-seats`,
    { seats },
  );
  return data;
}

export async function uploadEventImage(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await apiClient.post<{ image_url: string }>(
    '/api/events/upload-image',
    formData,
    {
      headers: {
        'Content-Type': undefined,
      },
    },
  );
  return data.image_url;
}
