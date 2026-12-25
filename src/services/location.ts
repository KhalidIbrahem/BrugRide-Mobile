import * as ExpoLocation from 'expo-location';
import { Platform } from 'react-native';

export type Coords = { latitude: number; longitude: number };

const BRUGES_CENTER: Coords = { latitude: 51.2093, longitude: 3.2247 };

export async function requestPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return true;
  const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
  return status === 'granted';
}

export async function getCurrentLocation(): Promise<Coords> {
  if (Platform.OS === 'web') {
    return BRUGES_CENTER;
  }

  try {
    const hasPermission = await requestPermission();
    if (!hasPermission) return BRUGES_CENTER;

    const location = await ExpoLocation.getCurrentPositionAsync({
      accuracy: ExpoLocation.Accuracy.Balanced,
    });
    return {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
    };
  } catch {
    return BRUGES_CENTER;
  }
}

export async function reverseGeocode(coords: Coords): Promise<string> {
  if (Platform.OS === 'web') {
    return 'Markt 1, 8000 Brugge';
  }

  try {
    const results = await ExpoLocation.reverseGeocodeAsync(coords);
    if (results.length > 0) {
      const r = results[0];
      const parts = [r.street, r.streetNumber, r.postalCode, r.city].filter(Boolean);
      return parts.join(', ') || 'Unknown location';
    }
  } catch {}
  return 'Unknown location';
}

export function getDistanceKm(a: Coords, b: Coords): number {
  const R = 6371;
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
  const dLng = ((b.longitude - a.longitude) * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.latitude * Math.PI) / 180) *
      Math.cos((b.latitude * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}
