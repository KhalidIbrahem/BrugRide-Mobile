import { createContext, useContext, useState, useCallback, useRef, ReactNode } from 'react';
import { mock } from '../services/mock';
import type { Ride, Location, VehicleType, PaymentMethod } from '../types';

type RideState = {
  pickup: Location | null;
  dropoff: Location | null;
  selectedVehicle: VehicleType;
  currentRide: Ride | null;
  estimate: { distance: number; duration: number; fares: Record<string, number> } | null;
  isEstimating: boolean;
  isBooking: boolean;

  setPickup: (loc: Location | null) => void;
  setDropoff: (loc: Location | null) => void;
  setSelectedVehicle: (v: VehicleType) => void;
  fetchEstimate: () => Promise<void>;
  bookRide: (paymentMethod: PaymentMethod) => Promise<Ride>;
  cancelRide: () => Promise<void>;
  pollRideStatus: () => void;
  stopPolling: () => void;
  rateRide: (rating: number) => Promise<void>;
  completeRide: () => Promise<Ride | undefined>;
  reset: () => void;
};

const RideContext = createContext<RideState | null>(null);

export function RideProvider({ children }: { children: ReactNode }) {
  const [pickup, setPickup] = useState<Location | null>(null);
  const [dropoff, setDropoff] = useState<Location | null>(null);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleType>('standard');
  const [currentRide, setCurrentRide] = useState<Ride | null>(null);
  const [estimate, setEstimate] = useState<RideState['estimate']>(null);
  const [isEstimating, setIsEstimating] = useState(false);
  const [isBooking, setIsBooking] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchEstimate = useCallback(async () => {
    if (!pickup || !dropoff) return;
    setIsEstimating(true);
    try {
      const est = await mock.rides.estimate(
        { lat: pickup.latitude, lng: pickup.longitude },
        { lat: dropoff.latitude, lng: dropoff.longitude }
      );
      setEstimate(est);
    } finally {
      setIsEstimating(false);
    }
  }, [pickup, dropoff]);

  const bookRide = useCallback(async (paymentMethod: PaymentMethod) => {
    if (!pickup || !dropoff) throw new Error('Set pickup and dropoff');
    setIsBooking(true);
    try {
      const ride = await mock.rides.create({
        pickupLat: pickup.latitude,
        pickupLng: pickup.longitude,
        pickupAddress: pickup.address,
        dropoffLat: dropoff.latitude,
        dropoffLng: dropoff.longitude,
        dropoffAddress: dropoff.address,
        vehicleType: selectedVehicle,
      });
      setCurrentRide(ride);
      return ride;
    } finally {
      setIsBooking(false);
    }
  }, [pickup, dropoff, selectedVehicle]);

  const cancelRide = useCallback(async () => {
    if (!currentRide) return;
    await mock.rides.cancel(currentRide.id);
    setCurrentRide(null);
    stopPolling();
  }, [currentRide]);

  const pollRideStatus = useCallback(() => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      if (!currentRide) return;
      try {
        const updated = await mock.rides.get(currentRide.id);
        setCurrentRide({ ...updated });
      } catch {}
    }, 2000);
  }, [currentRide]);

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const rateRide = useCallback(async (rating: number) => {
    if (!currentRide) return;
    await mock.rides.rate(currentRide.id, rating);
  }, [currentRide]);

  const completeRide = useCallback(async () => {
    stopPolling();
    const ride = await mock.rides.complete();
    if (ride) setCurrentRide(ride);
    return ride;
  }, [stopPolling]);

  const reset = useCallback(() => {
    stopPolling();
    setPickup(null);
    setDropoff(null);
    setSelectedVehicle('standard');
    setCurrentRide(null);
    setEstimate(null);
  }, [stopPolling]);

  return (
    <RideContext.Provider
      value={{
        pickup, dropoff, selectedVehicle, currentRide, estimate,
        isEstimating, isBooking,
        setPickup, setDropoff, setSelectedVehicle,
        fetchEstimate, bookRide, cancelRide,
        pollRideStatus, stopPolling, rateRide, completeRide, reset,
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
