import { createContext, useContext, useState, useCallback, useEffect, useRef, ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import { api, type FareEstimate } from '../services/api';
import { useAuth } from './AuthContext';
import type { Ride, LiveRideState, Location, VehicleType, PaymentMethod } from '../types';

const POLL_MS = 3000;
const BG_POLL_MS = 10_000;

export const isActiveRide = (ride: Ride | null): ride is Ride =>
  !!ride && ride.status !== 'completed' && ride.status !== 'cancelled';

type RideState = {
  pickup: Location | null;
  dropoff: Location | null;
  selectedVehicle: VehicleType;
  /** Something the driver should know: a flight number, a child seat, extra luggage. */
  note: string;
  currentRide: Ride | null;
  liveState: LiveRideState<Ride> | null;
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
  const [liveState, setLiveState] = useState<LiveRideState<Ride> | null>(null);
  const [estimate, setEstimate] = useState<FareEstimate | null>(null);
  const [isEstimating, setIsEstimating] = useState(false);
  const [isBooking, setIsBooking] = useState(false);
  const [isDemo, setIsDemo] = useState(false);

  const pollCleanupRef = useRef<(() => void) | null>(null);
  const bookingRef = useRef(false);
  const rideRef = useRef<Ride | null>(null);
  useEffect(() => {
    rideRef.current = currentRide;
  }, [currentRide]);

  const stopPolling = useCallback(() => {
    if (pollCleanupRef.current) {
      pollCleanupRef.current();
      pollCleanupRef.current = null;
    }
  }, []);

  const fetchLatestRide = useCallback(async () => {
    const id = rideRef.current?.id;
    if (!id) return;
    try {
      const live = await api.rides.live(id);
      if (rideRef.current?.id === id) {
        setCurrentRide(live.ride);
        setLiveState(live);
      }
    } catch {
      try {
        const updated = await api.rides.get(id);
        if (rideRef.current?.id === id) setCurrentRide(updated);
      } catch {}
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

  // Keep an active ride fresh even when the customer navigates back to HomeScreen
  const activeRideId = isActiveRide(currentRide) ? currentRide.id : null;
  useEffect(() => {
    if (!activeRideId) return;
    const timer = setInterval(() => {
      if (!pollCleanupRef.current) fetchLatestRide();
    }, BG_POLL_MS);

    const appSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') fetchLatestRide();
    });
    const onWake = () => {
      if (typeof document === 'undefined' || !document.hidden) fetchLatestRide();
    };
    const onSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'BRUGRIDE_PUSH_RECEIVED' || event.data?.type === 'BRUGRIDE_PUSH_OPEN') {
        fetchLatestRide();
      }
    };
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      document.addEventListener('visibilitychange', onWake);
      window.addEventListener('focus', onWake);
      window.addEventListener('online', onWake);
      navigator.serviceWorker?.addEventListener('message', onSwMessage);
    }

    return () => {
      clearInterval(timer);
      appSub.remove();
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        document.removeEventListener('visibilitychange', onWake);
        window.removeEventListener('focus', onWake);
        window.removeEventListener('online', onWake);
        navigator.serviceWorker?.removeEventListener('message', onSwMessage);
      }
    };
  }, [activeRideId, fetchLatestRide]);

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
    if (bookingRef.current) throw new Error('Sending your ride request...');
    bookingRef.current = true;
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
      bookingRef.current = false;
      setIsBooking(false);
    }
  }, [pickup, dropoff, selectedVehicle, note]);

  const cancelRide = useCallback(async () => {
    const ride = rideRef.current;
    if (!ride) return;
    await api.rides.cancel(ride.id);
    stopPolling();
    setCurrentRide(null);
    setLiveState(null);
  }, [stopPolling]);

  const pollRideStatus = useCallback(() => {
    stopPolling();
    fetchLatestRide();
    const timer = setInterval(fetchLatestRide, POLL_MS);
    pollCleanupRef.current = () => clearInterval(timer);
  }, [stopPolling, fetchLatestRide]);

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
    setLiveState(null);
    setEstimate(null);
  }, [stopPolling]);

  return (
    <RideContext.Provider
      value={{
        pickup, dropoff, selectedVehicle, note, currentRide, liveState, estimate,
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
