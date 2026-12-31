export type User = {
  id: string;
  email: string;
  /** 'owner' runs BrugRide; 'driver' is a registered active driver; 'customer' books rides. */
  role?: 'customer' | 'driver' | 'owner';
  /** Linked driver record id when this user is a registered driver or owner-driver. */
  driverId?: string;
  firstName: string;
  lastName: string;
  phone?: string;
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

export type VehicleType = 'sedan' | 'vip' | 'van' | 'eco';

export type Vehicle = {
  type: VehicleType;
  name: string;
  description: string;
  capacity: number;
  luggage: number;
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
  /** Flemish driver pass number, when BrugRide has recorded it. */
  permitNumber?: string;
  /** True for the owner of BrugRide, who also drives. */
  isOwner?: boolean;
};

/** One driver a ride has had. More than one entry means the driver changed. */
export type DriverChange = {
  driverName: string;
  vehicle: string;
  licensePlate: string;
  at: string;
};

export type DriverLocation = {
  latitude: number;
  longitude: number;
  heading?: number;
  speed?: number;
  updatedAt: string;
};

export type NearbyDriver = {
  latitude: number;
  longitude: number;
  vehicleType: VehicleType;
  heading?: number;
};

export type Ride = {
  id: string;
  pickup: Location;
  dropoff: Location;
  vehicleType: VehicleType;
  status: RideStatus;
  driver?: Driver;
  driverLocation?: DriverLocation;
  driverHistory?: DriverChange[];
  /** Name of the fixed-rate route, when the price is fixed. */
  fixedRoute?: string;
  note?: string;
  /** When the customer wants to be picked up. Absent means as soon as possible. */
  pickupAt?: string;
  /** Public page that shows who is driving this ride. */
  trackUrl?: string;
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

/** A driver as the owner manages them. */
export type OwnerDriver = Omit<Driver, 'avatarUrl'> & {
  email?: string;
  vehicleType: VehicleType;
  isOwner: boolean;
  isActive: boolean;
  /** Rides this driver has right now. */
  activeRides: number;
  gpsLive?: boolean;
  location?: DriverLocation;
};

/** A ride as the owner sees it: with the customer and how it was booked. */
export type OwnerRide = Ride & {
  source: 'app' | 'phone' | 'web';
  /** App user id when the ride was booked in the app. */
  userId?: string;
  /** Short code the customer can quote, for example on the phone. */
  reference?: string;
  customer: { name: string; phone?: string; email?: string };
  cancelReason?: string;
};

/** A ride as the assigned driver sees it (customer name + phone, no email). */
export type DriverRide = Ride & {
  source: 'app' | 'phone' | 'web';
  reference?: string;
  customer: { name: string; phone?: string };
  cancelReason?: string;
};

/** Live Uber-style ride state with fresh driver GPS, road polylines, and real-time ETA. */
export type LiveRideState<R = Ride> = {
  ride: R;
  driverLocation: DriverLocation | null;
  tripRoute: [number, number][] | null;
  activeRoute: [number, number][] | null;
  etaMinutes: number | null;
  remainingKm: number | null;
};
