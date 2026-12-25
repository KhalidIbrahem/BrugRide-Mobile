export type User = {
  id: string;
  phone: string;
  firstName: string;
  lastName: string;
  email?: string;
  avatarUrl?: string;
  rating: number;
  totalRides: number;
  createdAt: string;
};

export type Location = {
  latitude: number;
  longitude: number;
  address: string;
  name?: string;
};

export type VehicleType = 'standard' | 'comfort' | 'vip';

export type Vehicle = {
  type: VehicleType;
  name: string;
  description: string;
  capacity: number;
  priceMultiplier: number;
  eta: number;
  icon: string;
};

export type RideStatus =
  | 'searching'
  | 'driver_assigned'
  | 'driver_arriving'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type Driver = {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  avatarUrl?: string;
  rating: number;
  totalRides: number;
  vehicleMake: string;
  vehicleModel: string;
  vehicleColor: string;
  licensePlate: string;
};

export type Ride = {
  id: string;
  pickup: Location;
  dropoff: Location;
  vehicleType: VehicleType;
  status: RideStatus;
  driver?: Driver;
  fare: number;
  currency: string;
  distance: number;
  duration: number;
  createdAt: string;
  completedAt?: string;
  rating?: number;
  paymentMethod: PaymentMethod;
};

export type PaymentMethod = {
  id: string;
  type: 'card' | 'cash' | 'apple_pay' | 'google_pay';
  label: string;
  last4?: string;
  isDefault: boolean;
};

export type SavedPlace = {
  id: string;
  name: string;
  icon: 'home' | 'briefcase' | 'star';
  location: Location;
};

export type EmergencyContact = {
  id: string;
  name: string;
  phone: string;
};
