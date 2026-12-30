export type GeoPoint = {
  latitude: number;
  longitude: number;
};

// Primary service zone covering Belgium
const PRIMARY_MIN_LAT = 49.45;
const PRIMARY_MAX_LAT = 51.55;
const PRIMARY_MIN_LNG = 2.50;
const PRIMARY_MAX_LNG = 6.45;

// Extended cross-border hub zone (Bruges + Lille, Paris CDG, Amsterdam Schiphol, Düsseldorf)
const EXTENDED_MIN_LAT = 48.60;
const EXTENDED_MAX_LAT = 53.60;
const EXTENDED_MIN_LNG = 1.40;
const EXTENDED_MAX_LNG = 7.50;

const MIN_TRIP_KM = 0.10;
const MAX_TRIP_KM = 450;

function isValidCoord(lat: number, lng: number): boolean {
  return Number.isFinite(lat) && Number.isFinite(lng);
}

/** True when coordinates fall within BrugRide's primary Belgium service zone. */
export function isInPrimaryZone(lat: number, lng: number): boolean {
  if (!isValidCoord(lat, lng)) return false;
  return (
    lat >= PRIMARY_MIN_LAT &&
    lat <= PRIMARY_MAX_LAT &&
    lng >= PRIMARY_MIN_LNG &&
    lng <= PRIMARY_MAX_LNG
  );
}

/** True when coordinates fall within BrugRide's extended hub zone (Belgium + nearby European hubs). */
export function isInExtendedZone(lat: number, lng: number): boolean {
  if (!isValidCoord(lat, lng)) return false;
  return (
    lat >= EXTENDED_MIN_LAT &&
    lat <= EXTENDED_MAX_LAT &&
    lng >= EXTENDED_MIN_LNG &&
    lng <= EXTENDED_MAX_LNG
  );
}

/** Great-circle distance in kilometres between two points. */
export function haversineKm(a: GeoPoint, b: GeoPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Validates that a trip is within BrugRide's operating area:
 * - Both pickup and dropoff are inside the Extended zone
 * - At least one endpoint is inside the Primary Belgium zone
 * - Straight-line distance is between 0.10 km and 450 km
 */
export function isValidServiceTrip(pickup: GeoPoint, dropoff: GeoPoint): boolean {
  if (!isInExtendedZone(pickup.latitude, pickup.longitude)) return false;
  if (!isInExtendedZone(dropoff.latitude, dropoff.longitude)) return false;

  const touchesBelgium =
    isInPrimaryZone(pickup.latitude, pickup.longitude) ||
    isInPrimaryZone(dropoff.latitude, dropoff.longitude);
  if (!touchesBelgium) return false;

  const km = haversineKm(pickup, dropoff);
  return km >= MIN_TRIP_KM && km <= MAX_TRIP_KM;
}
