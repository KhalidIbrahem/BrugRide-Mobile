import type { User, Ride, Driver, PaymentMethod, SavedPlace, EmergencyContact, RideStatus } from '../types';

const delay = (ms: number) => new Promise(r => setTimeout(r, ms));

const mockUser: User = {
  id: 'u_1',
  email: '',
  firstName: '',
  lastName: '',
  rating: 5.0,
  totalRides: 0,
  createdAt: new Date().toISOString(),
};

const mockDriver: Driver = {
  id: 'd_1',
  firstName: 'Jan',
  lastName: 'De Vries',
  phone: '+32478111111',
  rating: 4.9,
  totalRides: 2341,
  vehicleMake: 'Tesla',
  vehicleModel: 'Model 3',
  vehicleColor: 'Black',
  licensePlate: '1-ABC-234',
};

const mockPayments: PaymentMethod[] = [
  { id: 'pm_cash', type: 'cash', label: 'Cash', isDefault: true },
];

const mockPlaces: SavedPlace[] = [];
const mockContacts: EmergencyContact[] = [];
const mockRideHistory: Ride[] = [];

let currentUser: User | null = null;
let currentRide: Ride | null = null;

export const mock = {
  auth: {
    requestCode: async (email: string) => {
      await delay(800);
      return { sessionId: 'sess_' + Date.now() };
    },

    verifyCode: async (_sessionId: string, code: string, email: string) => {
      await delay(1000);
      if (code.length < 4) throw new Error('Invalid code');
      currentUser = { ...mockUser, email };
      return { token: 'tok_' + Date.now(), user: currentUser };
    },

    me: async () => {
      await delay(300);
      if (!currentUser) throw new Error('Not authenticated');
      return currentUser;
    },

    updateProfile: async (data: Partial<User>) => {
      await delay(500);
      if (!currentUser) throw new Error('Not authenticated');
      currentUser = { ...currentUser, ...data };
      return currentUser;
    },
  },

  rides: {
    estimate: async (
      pickup: { lat: number; lng: number },
      dropoff: { lat: number; lng: number }
    ) => {
      await delay(600);
      const R = 6371;
      const dLat = ((dropoff.lat - pickup.lat) * Math.PI) / 180;
      const dLng = ((dropoff.lng - pickup.lng) * Math.PI) / 180;
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos((pickup.lat * Math.PI) / 180) *
          Math.cos((dropoff.lat * Math.PI) / 180) *
          Math.sin(dLng / 2) ** 2;
      const distance = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const duration = Math.round(distance * 2.5 + 5);
      const baseFare = 3.5 + distance * 1.8 + duration * 0.3;
      return {
        distance: Math.round(distance * 10) / 10,
        duration,
        fares: {
          standard: Math.max(6, Math.round(baseFare * 100) / 100),
          comfort: Math.max(8, Math.round(baseFare * 1.4 * 100) / 100),
          vip: Math.max(12, Math.round(baseFare * 2.0 * 100) / 100),
        },
      };
    },

    create: async (data: {
      pickupAddress: string;
      dropoffAddress: string;
      vehicleType: string;
      pickupLat: number;
      pickupLng: number;
      dropoffLat: number;
      dropoffLng: number;
    }) => {
      await delay(1500);
      const est = await mock.rides.estimate(
        { lat: data.pickupLat, lng: data.pickupLng },
        { lat: data.dropoffLat, lng: data.dropoffLng }
      );
      currentRide = {
        id: 'ride_' + Date.now(),
        pickup: { latitude: data.pickupLat, longitude: data.pickupLng, address: data.pickupAddress },
        dropoff: { latitude: data.dropoffLat, longitude: data.dropoffLng, address: data.dropoffAddress },
        vehicleType: data.vehicleType as any,
        status: 'searching',
        fare: est.fares[data.vehicleType as keyof typeof est.fares] || est.fares.standard,
        currency: 'EUR',
        distance: est.distance,
        duration: est.duration,
        createdAt: new Date().toISOString(),
        paymentMethod: mockPayments.find(p => p.isDefault) || mockPayments[0],
      };
      setTimeout(() => {
        if (currentRide && currentRide.status === 'searching') {
          currentRide.status = 'driver_assigned';
          currentRide.driver = mockDriver;
        }
      }, 3000);
      setTimeout(() => {
        if (currentRide && currentRide.status === 'driver_assigned') {
          currentRide.status = 'driver_arriving';
        }
      }, 6000);
      return currentRide;
    },

    get: async (id: string) => {
      await delay(300);
      if (!currentRide || currentRide.id !== id) throw new Error('Ride not found');
      return currentRide;
    },

    cancel: async (id: string) => {
      await delay(500);
      if (currentRide && currentRide.id === id) {
        currentRide.status = 'cancelled';
        return currentRide;
      }
      throw new Error('Ride not found');
    },

    startTrip: async () => {
      if (currentRide) {
        currentRide.status = 'in_progress';
      }
    },

    complete: async () => {
      if (currentRide) {
        currentRide.status = 'completed';
        currentRide.completedAt = new Date().toISOString();
        mockRideHistory.unshift({ ...currentRide });
        const completed = currentRide;
        currentRide = null;
        return completed;
      }
    },

    rate: async (id: string, rating: number) => {
      await delay(300);
      const ride = mockRideHistory.find(r => r.id === id);
      if (ride) ride.rating = rating;
    },

    history: async () => {
      await delay(400);
      return { rides: mockRideHistory, total: mockRideHistory.length, page: 1 };
    },

    getCurrent: () => currentRide,
  },

  payments: {
    list: async () => {
      await delay(300);
      return [...mockPayments];
    },
    add: async (data: { type: string; label: string; last4?: string }) => {
      const pm: PaymentMethod = {
        id: 'pm_' + Date.now(),
        type: data.type as any,
        label: data.label,
        last4: data.last4,
        isDefault: mockPayments.length === 0,
      };
      mockPayments.push(pm);
      return pm;
    },
    remove: async (id: string) => {
      const idx = mockPayments.findIndex(p => p.id === id);
      if (idx >= 0) mockPayments.splice(idx, 1);
    },
    setDefault: async (id: string) => {
      mockPayments.forEach(p => (p.isDefault = p.id === id));
    },
  },

  places: {
    list: async () => {
      await delay(300);
      return [...mockPlaces];
    },
    add: async (data: Omit<SavedPlace, 'id'>) => {
      const place: SavedPlace = { ...data, id: 'pl_' + Date.now() };
      mockPlaces.push(place);
      return place;
    },
    remove: async (id: string) => {
      const idx = mockPlaces.findIndex(p => p.id === id);
      if (idx >= 0) mockPlaces.splice(idx, 1);
    },
  },

  safety: {
    getContacts: async () => {
      await delay(300);
      return [...mockContacts];
    },
    addContact: async (data: { name: string; phone: string }) => {
      const c: EmergencyContact = { ...data, id: 'ec_' + Date.now() };
      mockContacts.push(c);
      return c;
    },
    removeContact: async (id: string) => {
      const idx = mockContacts.findIndex(c => c.id === id);
      if (idx >= 0) mockContacts.splice(idx, 1);
    },
    triggerSOS: async () => {
      await delay(200);
    },
    shareRide: async () => {
      await delay(300);
      return { shareUrl: 'https://brugride.be/track/abc123' };
    },
  },
};
