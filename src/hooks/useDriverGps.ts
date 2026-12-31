import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import * as ExpoLocation from 'expo-location';
import { api } from '../services/api';
import { isInExtendedZone } from '../utils/geofence';
import type { DriverLocation } from '../types';

export type GpsCoords = { latitude: number; longitude: number; heading?: number; speed?: number };

const SEND_INTERVAL_MS = 3500;

/**
 * Streams the driver's real-time GPS coordinates to the backend so customers and dispatch
 * see the taxi moving live on the map (Uber-style).
 * When `ownerDriverId` is passed, updates that driver via `/owner/drivers/:id/location`;
 * otherwise updates the logged-in driver via `/driver/location`.
 */
export function useDriverGps(options: { enabled: boolean; ownerDriverId?: string }) {
  const { enabled, ownerDriverId } = options;
  const [active, setActive] = useState(false);
  const [lastLocation, setLastLocation] = useState<DriverLocation | null>(null);
  const [lastSentAt, setLastSentAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const lastSentMsRef = useRef(0);
  const ownerDriverIdRef = useRef(ownerDriverId);
  useEffect(() => {
    ownerDriverIdRef.current = ownerDriverId;
  }, [ownerDriverId]);

  const sendCoords = useCallback(async (coords: GpsCoords) => {
    const nowIso = new Date().toISOString();
    setLastLocation({ ...coords, updatedAt: nowIso });
    if (!isInExtendedZone(coords.latitude, coords.longitude)) {
      setError('GPS is outside the Bruges/Belgium operating area.');
      return;
    }

    const now = Date.now();
    if (now - lastSentMsRef.current < SEND_INTERVAL_MS) return;
    lastSentMsRef.current = now;

    try {
      const payload = {
        lat: coords.latitude,
        lng: coords.longitude,
        heading: coords.heading,
        speed: coords.speed,
      };
      const res = ownerDriverIdRef.current
        ? await api.owner.updateDriverLocation(ownerDriverIdRef.current, payload)
        : await api.driver.updateLocation(payload);
      setLastSentAt(res.updatedAt);
      setLastLocation({ ...coords, updatedAt: res.updatedAt });
      setError(null);
    } catch (e: any) {
      setError(e?.message || 'Could not update live GPS.');
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;
    let webWatchId: number | null = null;
    let nativeSub: ExpoLocation.LocationSubscription | null = null;

    const start = async () => {
      // Yield a microtask so state updates stay strictly async (React 19 Compiler compliant)
      await Promise.resolve();
      if (cancelled) return;

      if (Platform.OS === 'web') {
        if (typeof navigator === 'undefined' || !navigator.geolocation) {
          setError('GPS is not supported in this browser.');
          setActive(false);
          return;
        }
        setActive(true);
        setError(null);
        webWatchId = navigator.geolocation.watchPosition(
          (pos) => {
            if (cancelled) return;
            const heading =
              pos.coords.heading != null && Number.isFinite(pos.coords.heading) && pos.coords.heading >= 0
                ? pos.coords.heading
                : undefined;
            const speed =
              pos.coords.speed != null && Number.isFinite(pos.coords.speed) && pos.coords.speed >= 0
                ? pos.coords.speed
                : undefined;
            sendCoords({
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
              heading,
              speed,
            });
          },
          (err) => {
            if (!cancelled) {
              setError(
                err.code === 1
                  ? 'Allow location permission so customers can see your car live.'
                  : 'Waiting for GPS signal...'
              );
            }
          },
          { enableHighAccuracy: true, maximumAge: 3000, timeout: 15000 }
        );
        return;
      }

      try {
        const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
        if (cancelled) return;
        if (status !== 'granted') {
          setError('Allow location permission so customers can see your car live.');
          setActive(false);
          return;
        }
        setActive(true);
        setError(null);
        nativeSub = await ExpoLocation.watchPositionAsync(
          { accuracy: ExpoLocation.Accuracy.High, timeInterval: 3500, distanceInterval: 10 },
          (loc) => {
            if (cancelled) return;
            sendCoords({
              latitude: loc.coords.latitude,
              longitude: loc.coords.longitude,
              heading: loc.coords.heading != null && loc.coords.heading >= 0 ? loc.coords.heading : undefined,
              speed: loc.coords.speed != null && loc.coords.speed >= 0 ? loc.coords.speed : undefined,
            });
          }
        );
      } catch {
        if (!cancelled) {
          setError('Could not start GPS tracking.');
          setActive(false);
        }
      }
    };

    start();

    return () => {
      cancelled = true;
      if (webWatchId !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.clearWatch(webWatchId);
      }
      nativeSub?.remove();
    };
  }, [enabled, sendCoords]);

  return {
    streaming: enabled && active,
    lastLocation: enabled ? lastLocation : null,
    lastSentAt,
    error: enabled ? error : null,
  };
}
