import { getToken } from './storage';
import type { Ride, User, PaymentMethod, SavedPlace, EmergencyContact, Driver } from '../types';

const API_BASE = 'https://api.brugride.be/v1';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, body.message || 'Request failed');
  }

  return res.json();
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

// Auth
export const auth = {
  requestCode: (email: string) =>
    request<{ sessionId: string }>('/auth/code', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  verifyCode: (sessionId: string, code: string, email: string) =>
    request<{ token: string; user: User }>('/auth/verify', {
      method: 'POST',
      body: JSON.stringify({ sessionId, code, email }),
    }),

  me: () => request<User>('/auth/me'),

  updateProfile: (data: Partial<User>) =>
    request<User>('/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  deleteAccount: () =>
    request<void>('/auth/me', { method: 'DELETE' }),
};

// Rides
export const rides = {
  estimate: (pickup: { lat: number; lng: number }, dropoff: { lat: number; lng: number }) =>
    request<{ distance: number; duration: number; fares: Record<string, number> }>(
      '/rides/estimate',
      { method: 'POST', body: JSON.stringify({ pickup, dropoff }) }
    ),

  create: (data: {
    pickupLat: number;
    pickupLng: number;
    pickupAddress: string;
    dropoffLat: number;
    dropoffLng: number;
    dropoffAddress: string;
    vehicleType: string;
    paymentMethodId: string;
  }) =>
    request<Ride>('/rides', { method: 'POST', body: JSON.stringify(data) }),

  get: (id: string) => request<Ride>(`/rides/${id}`),

  cancel: (id: string, reason?: string) =>
    request<Ride>(`/rides/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  rate: (id: string, rating: number, comment?: string) =>
    request<void>(`/rides/${id}/rate`, {
      method: 'POST',
      body: JSON.stringify({ rating, comment }),
    }),

  history: (page = 1) =>
    request<{ rides: Ride[]; total: number; page: number }>(`/rides/history?page=${page}`),
};

// Payments
export const payments = {
  list: () => request<PaymentMethod[]>('/payments'),

  add: (data: { type: string; token: string }) =>
    request<PaymentMethod>('/payments', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  remove: (id: string) =>
    request<void>(`/payments/${id}`, { method: 'DELETE' }),

  setDefault: (id: string) =>
    request<void>(`/payments/${id}/default`, { method: 'POST' }),
};

// Saved Places
export const places = {
  list: () => request<SavedPlace[]>('/places'),

  add: (data: Omit<SavedPlace, 'id'>) =>
    request<SavedPlace>('/places', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  remove: (id: string) =>
    request<void>(`/places/${id}`, { method: 'DELETE' }),
};

// Safety
export const safety = {
  getContacts: () => request<EmergencyContact[]>('/safety/contacts'),

  addContact: (data: Omit<EmergencyContact, 'id'>) =>
    request<EmergencyContact>('/safety/contacts', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  removeContact: (id: string) =>
    request<void>(`/safety/contacts/${id}`, { method: 'DELETE' }),

  triggerSOS: (rideId: string) =>
    request<void>(`/safety/sos`, {
      method: 'POST',
      body: JSON.stringify({ rideId }),
    }),

  shareRide: (rideId: string, contacts: string[]) =>
    request<{ shareUrl: string }>(`/safety/share`, {
      method: 'POST',
      body: JSON.stringify({ rideId, contacts }),
    }),
};
