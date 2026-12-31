import { Platform } from 'react-native';
import { getToken } from './storage';
import type {
  Ride, User, PaymentMethod, SavedPlace, EmergencyContact, Location, VehicleType,
  OwnerDriver, OwnerRide, DriverRide, RideStatus, LiveRideState, NearbyDriver, DriverLocation,
} from '../types';

function resolveApiBase(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/+$/, '');
  if (Platform.OS === 'web') {
    // The backend serves the built web app, so the API is at the same address.
    // With the Expo dev server, the backend runs next to it on port 3000.
    return __DEV__ ? `${window.location.protocol}//${window.location.hostname}:3000/v1` : '/v1';
  }
  return '';
}

const API_BASE = resolveApiBase();
const TIMEOUT_MS = 15_000;

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

let onUnauthorized: (() => void) | null = null;

/** Called when the server no longer accepts the saved sign-in. */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

async function request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  if (!API_BASE) {
    throw new ApiError(0, 'The app is not connected to a server (EXPO_PUBLIC_API_URL is not set).');
  }

  const token = await getToken();
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: options.method || 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(0, "Can't reach BrugRide. Check your connection and try again.");
  } finally {
    clearTimeout(timer);
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized?.();
    throw new ApiError(res.status, data?.message || 'Something went wrong. Please try again.');
  }
  return data as T;
}

const post = <T>(path: string, body: unknown = {}) => request<T>(path, { method: 'POST', body });
const del = <T = void>(path: string) => request<T>(path, { method: 'DELETE' });

export type PlaceResult = {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
};

export type FareEstimate = {
  distance: number;
  duration: number;
  /** Name of the fixed-rate route, when one applies to this trip. */
  fixedRoute: string | null;
  /** True when the night rate (22:00 to 06:00) is included in metered fares. */
  night: boolean;
  fares: Record<VehicleType, number>;
  /** Which classes have a fixed price; the others are estimates. */
  fixed: Record<VehicleType, boolean>;
};

export type FixedRoute = {
  id: string;
  label: string;
  km: number;
  minutes: number;
  prices: { sedan: number; van: number; vip?: number };
  from: Location;
  to: Location;
};

export type Rates = {
  minimumFare: number;
  nightSurcharge: number;
  vehicles: { type: VehicleType; name: string; baseFare: number; perKm: number }[];
  fixedRoutes: FixedRoute[];
};

export type DriverInput = {
  name: string;
  phone: string;
  email?: string;
  vehicleMake?: string;
  vehicleModel?: string;
  vehicleColor?: string;
  licensePlate?: string;
  vehicleType?: VehicleType;
  permitNumber?: string;
};

export type RoutePreview = {
  km: number;
  minutes: number;
  coordinates: [number, number][];
};

export type DriverProfile = {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  vehicleMake: string;
  vehicleModel: string;
  vehicleColor: string;
  licensePlate: string;
  vehicleType: VehicleType;
  isOwner: boolean;
  rating: number;
  totalRides: number;
  gpsLive: boolean;
  location: DriverLocation | null;
};

export type PhoneBooking = {
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  pickupAddress: string;
  dropoffAddress: string;
  vehicleType: VehicleType;
  fare?: number;
  note?: string;
  driverId?: string;
};
type LatLng = { lat: number; lng: number };

export const api = {
  config: () => request<{ demoRides: boolean; turnstileSiteKey?: string | null }>('/config'),
  rates: () => request<Rates>('/rates'),

  auth: {
    requestCode: (email: string, turnstileToken?: string) =>
      post<{ sessionId: string; delivery: 'email' | 'console' }>(
        '/auth/code',
        turnstileToken ? { email, turnstileToken } : { email }
      ),
    verifyCode: (sessionId: string, code: string, email: string) =>
      post<{ token: string; user: User }>('/auth/verify', { sessionId, code, email }),
    logout: (pushEndpoint?: string, allDevices?: boolean) =>
      post<{ ok?: boolean }>('/auth/logout', {
        ...(pushEndpoint ? { pushEndpoint } : {}),
        ...(allDevices ? { allDevices } : {}),
      }),
    me: () => request<User>('/auth/me'),
    updateProfile: (data: Partial<Pick<User, 'firstName' | 'lastName' | 'phone'>>) =>
      request<User>('/auth/me', { method: 'PATCH', body: data }),
    deleteAccount: () => del('/auth/me'),
  },

  rides: {
    estimate: (pickup: LatLng, dropoff: LatLng) => post<FareEstimate>('/rides/estimate', { pickup, dropoff }),
    routePreview: (pickup: LatLng, dropoff: LatLng) =>
      request<RoutePreview>(
        `/rides/route-preview?pickupLat=${pickup.lat}&pickupLng=${pickup.lng}&dropoffLat=${dropoff.lat}&dropoffLng=${dropoff.lng}`
      ),
    create: (data: {
      pickupLat: number;
      pickupLng: number;
      pickupAddress: string;
      dropoffLat: number;
      dropoffLng: number;
      dropoffAddress: string;
      vehicleType: VehicleType;
      paymentMethodId?: string;
      note?: string;
    }) => post<Ride>('/rides', data),
    get: (id: string) => request<Ride>(`/rides/${id}`),
    live: (id: string) => request<LiveRideState<Ride>>(`/rides/${id}/live`),
    cancel: (id: string, reason?: string) => post<Ride>(`/rides/${id}/cancel`, { reason }),
    rate: (id: string, rating: number, comment?: string) => post<void>(`/rides/${id}/rate`, { rating, comment }),
    history: (page = 1) => request<{ rides: Ride[]; total: number; page: number }>(`/rides?page=${page}`),
  },

  payments: {
    list: () => request<PaymentMethod[]>('/payments'),
    setDefault: (id: string) => post<void>(`/payments/${id}/default`),
  },

  places: {
    list: () => request<SavedPlace[]>('/places'),
    add: (data: Omit<SavedPlace, 'id'>) => post<SavedPlace>('/places', data),
    remove: (id: string) => del(`/places/${id}`),
  },

  safety: {
    getContacts: () => request<EmergencyContact[]>('/safety/contacts'),
    addContact: (data: Omit<EmergencyContact, 'id'>) => post<EmergencyContact>('/safety/contacts', data),
    removeContact: (id: string) => del(`/safety/contacts/${id}`),
    recordSOS: (rideId: string) => post<void>('/safety/sos', { rideId }),
  },

  /** For the owner of BrugRide only. */
  owner: {
    summary: () => request<{ waitingCount: number; activeCount: number; latestWaitingAt: string | null }>('/owner/summary'),
    drivers: () => request<OwnerDriver[]>('/owner/drivers'),
    addDriver: (data: DriverInput) => post<OwnerDriver>('/owner/drivers', data),
    updateDriver: (id: string, data: Partial<DriverInput> & { isActive?: boolean }) =>
      request<OwnerDriver>(`/owner/drivers/${id}`, { method: 'PATCH', body: data }),
    removeDriver: (id: string) => del<{ removed: 'deleted' | 'deactivated' }>(`/owner/drivers/${id}`),
    updateDriverLocation: (driverId: string, data: { lat: number; lng: number; heading?: number; speed?: number }) =>
      post<{ ok: true; updatedAt: string }>(`/owner/drivers/${driverId}/location`, data),
    rides: (scope: 'open' | 'recent') => request<{ rides: OwnerRide[] }>(`/owner/rides?scope=${scope}`),
    ride: (id: string) => request<OwnerRide>(`/owner/rides/${id}`),
    rideLive: (id: string) => request<LiveRideState<OwnerRide>>(`/owner/rides/${id}/live`),
    assign: (rideId: string, driverId: string) => post<OwnerRide>(`/owner/rides/${rideId}/assign`, { driverId }),
    setStatus: (rideId: string, status: RideStatus, silent?: boolean) =>
      post<OwnerRide>(`/owner/rides/${rideId}/status`, silent ? { status, silent: true } : { status }),
    banUser: (userId: string) =>
      post<{ banned: true; cancelledRides: number }>(`/owner/users/${userId}/ban`),
    phoneBooking: (data: PhoneBooking) => post<OwnerRide & { warning?: string }>('/owner/rides', data),
    whatsappStatus: () => request<{ configured: boolean; provider: 'meta' | 'twilio' | null; recipientCount: number }>('/owner/whatsapp/status'),
    whatsappTest: () => post<{ sent: number; failed: number; provider: 'meta' | 'twilio' | null }>('/owner/whatsapp/test'),
  },

  /** For registered active BrugRide drivers (and owners who drive). */
  driver: {
    profile: () => request<DriverProfile>('/driver/profile'),
    updateLocation: (data: { lat: number; lng: number; heading?: number; speed?: number }) =>
      post<{ ok: true; updatedAt: string }>('/driver/location', data),
    rides: () => request<{ rides: DriverRide[] }>('/driver/rides'),
    rideLive: (id: string) => request<LiveRideState<DriverRide>>(`/driver/rides/${id}/live`),
    setStatus: (rideId: string, status: 'driver_arriving' | 'in_progress' | 'completed') =>
      post<DriverRide>(`/driver/rides/${rideId}/status`, { status }),
  },

  push: {
    vapidPublicKey: () => request<{ publicKey: string | null }>('/push/vapid-public-key'),
    subscribe: (data: { endpoint: string; keys: { p256dh: string; auth: string } }) =>
      post<{ ok: true }>('/push/subscribe', data),
    unsubscribe: (endpoint: string) =>
      request<{ ok: true }>('/push/subscribe', { method: 'DELETE', body: { endpoint } }),
    test: () => post<{ sent: number; failed: number; removed: number }>('/push/test'),
  },

  geo: {
    search: (q: string) => request<PlaceResult[]>(`/geo/search?q=${encodeURIComponent(q)}`),
    reverse: (lat: number, lng: number) =>
      request<{ address: string | null; inServiceArea?: boolean }>(`/geo/reverse?lat=${lat}&lng=${lng}`),
    nearbyDrivers: () => request<NearbyDriver[]>('/geo/nearby-drivers'),
  },
};
