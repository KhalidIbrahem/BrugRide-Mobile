import { createContext, useContext, useState, useCallback, useEffect, useRef, ReactNode } from 'react';
import { api, type FareEstimate } from '../services/api';
import { useAuth } from './AuthContext';
import type { Ride, Location, VehicleType, PaymentMethod } from '../types';

const POLL_MS = 3000;

export const isActiveRide = (ride: Ride | null): ride is Ride =>
  !!ride && ride.status !== 'completed' && ride.status !== 'cancelled';

type RideState = {
  pickup: Location | null;
  dropoff: Location | null;
  selectedVehicle: VehicleType;
  /** Something the driver should know: a flight number, a child seat, extra luggage. */
  note: string;
  currentRide: Ride | null;
  estimate: FareEstimate | null;
  isEstimating: boolean;
  isBooking: boolean;
  /** True when the server simulates drivers and trips. No real taxi is sent. */
  isDemo: boolean;

  setPickup: (loc: Location | null) => void;
  setDropoff: (loc: Location | null) => void;
  setSelectedVehicle: (v: VehicleType) => void;
  setNote: (note: string) => void;
  fetchEstimate: () => Promise<void>;
  bookRide: (paymentMethod: PaymentMethod | null) => Promise<Ride>;
  cancelRide: () => Promise<void>;
  pollRideStatus: () => void;
  stopPolling: () => void;
  rateRide: (rating: number) => Promise<void>;
  reset: () => void;
};

const RideContext = createContext<RideState | null>(null);

/** Ride state belongs to one sign-in: a different customer, or signing out, starts it fresh. */
export function RideProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  return <RideStateProvider key={user?.id ?? 'signed-out'} userId={user?.id}>{children}</RideStateProvider>;
}

function RideStateProvider({ userId, children }: { userId?: string; children: ReactNode }) {

  const [pickup, setPickup] = useState<Location | null>(null);
  const [dropoff, setDropoff] = useState<Location | null>(null);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleType>('sedan');
  const [note, setNote] = useState('');
  const [currentRide, setCurrentRide] = useState<Ride | null>(null);
  const [estimate, setEstimate] = useState<FareEstimate | null>(null);
  const [isEstimating, setIsEstimating] = useState(false);
  const [isBooking, setIsBooking] = useState(false);
  const [isDemo, setIsDemo] = useState(false);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const rideRef = useRef<Ride | null>(null);
  useEffect(() => {
    rideRef.current = currentRide;
  }, [currentRide]);

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  // Pick up a ride that is still going, for example after closing the app
  useEffect(() => {
    if (!userId) return stopPolling;

    let cancelled = false;
    api.config().then(({ demoRides }) => !cancelled && setIsDemo(demoRides)).catch(() => {});
    api.rides.history(1)
      .then(({ rides }) => {
        const active = rides.find(isActiveRide);
        if (active && !cancelled && !rideRef.current) setCurrentRide(active);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      stopPolling();
    };
  }, [userId, stopPolling]);

  const fetchEstimate = useCallback(async () => {
    if (!pickup || !dropoff) return;
    setIsEstimating(true);
    try {
      setEstimate(await api.rides.estimate(
        { lat: pickup.latitude, lng: pickup.longitude },
        { lat: dropoff.latitude, lng: dropoff.longitude }
      ));
    } catch {
      setEstimate(null);
    } finally {
      setIsEstimating(false);
    }
  }, [pickup, dropoff]);

  const bookRide = useCallback(async (paymentMethod: PaymentMethod | null) => {
    if (!pickup || !dropoff) throw new Error('Choose a pickup point and a destination first.');
    setIsBooking(true);
    try {
      const ride = await api.rides.create({
        pickupLat: pickup.latitude,
        pickupLng: pickup.longitude,
        pickupAddress: pickup.address,
        dropoffLat: dropoff.latitude,
        dropoffLng: dropoff.longitude,
        dropoffAddress: dropoff.address,
        vehicleType: selectedVehicle,
        paymentMethodId: paymentMethod?.id,
        note: note.trim() || undefined,
      });
      setCurrentRide(ride);
      return ride;
    } finally {
      setIsBooking(false);
    }
  }, [pickup, dropoff, selectedVehicle, note]);

  const cancelRide = useCallback(async () => {
    const ride = rideRef.current;
    if (!ride) return;
    await api.rides.cancel(ride.id);
    stopPolling();
    setCurrentRide(null);
  }, [stopPolling]);

  const pollRideStatus = useCallback(() => {
    stopPolling();
    pollRef.current = setInterval(async () => {
      const id = rideRef.current?.id;
      if (!id) return;
      try {
        const updated = await api.rides.get(id);
        if (rideRef.current?.id === id) setCurrentRide(updated);
      } catch {}
    }, POLL_MS);
  }, [stopPolling]);

  const rateRide = useCallback(async (rating: number) => {
    const ride = rideRef.current;
    if (ride) await api.rides.rate(ride.id, rating);
  }, []);

  const reset = useCallback(() => {
    stopPolling();
    setDropoff(null);
    setSelectedVehicle('sedan');
    setNote('');
    setCurrentRide(null);
    setEstimate(null);
  }, [stopPolling]);

  return (
    <RideContext.Provider
      value={{
        pickup, dropoff, selectedVehicle, note, currentRide, estimate,
        isEstimating, isBooking, isDemo,
        setPickup, setDropoff, setSelectedVehicle, setNote,
        fetchEstimate, bookRide, cancelRide,
        pollRideStatus, stopPolling, rateRide, reset,
      }}
    >
      {children}
    </RideContext.Provider>
  );
}

export function useRide() {
  const ctx = useContext(RideContext);
  if (!ctx) throw new Error('useRide must be used within RideProvider');
  return ctx;
}
