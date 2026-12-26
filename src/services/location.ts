import * as ExpoLocation from 'expo-location';
import { Platform } from 'react-native';
import { api } from './api';

export type Coords = { latitude: number; longitude: number };

function webPosition(): Promise<Coords | null> {
  return new Promise((resolve) => {
    // The browser's own timeout does not cover the time a permission question stays unanswered
    setTimeout(() => resolve(null), 20_000);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ latitude: p.coords.latitude, longitude: p.coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 30_000 }
    );
  });
}

/** The customer's position, or null when it is unavailable or not allowed. Never a made-up place. */
export async function getCurrentLocation(): Promise<Coords | null> {
  if (Platform.OS === 'web') return webPosition();

  try {
    const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
    if (status !== 'granted') return null;
    const location = await ExpoLocation.getCurrentPositionAsync({ accuracy: ExpoLocation.Accuracy.High });
    return { latitude: location.coords.latitude, longitude: location.coords.longitude };
  } catch {
    return null;
  }
}

export async function reverseGeocode(coords: Coords): Promise<string> {
  try {
    const { address } = await api.geo.reverse(coords.latitude, coords.longitude);
    if (address) return address;
  } catch {}

  if (Platform.OS !== 'web') {
    try {
      const [r] = await ExpoLocation.reverseGeocodeAsync(coords);
      const parts = r ? [r.street, r.streetNumber, r.postalCode, r.city].filter(Boolean) : [];
      if (parts.length) return parts.join(', ');
    } catch {}
  }

  return `Current location (${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)})`;
}
