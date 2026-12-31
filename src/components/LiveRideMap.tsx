import { View, Text, StyleSheet, TouchableOpacity, Linking, useColorScheme } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/theme';
import type { DriverLocation, NearbyDriver } from '../types';

export type MapPoint = { latitude: number; longitude: number; label?: string };

export type LiveRideMapProps = {
  pickup?: MapPoint | null;
  dropoff?: MapPoint | null;
  driverLocation?: DriverLocation | null;
  nearbyDrivers?: NearbyDriver[];
  tripRoute?: [number, number][] | null;
  activeRoute?: [number, number][] | null;
  etaLabel?: string | null;
  isLive?: boolean;
  height?: number;
  /** Fill parent container edge-to-edge (e.g. HomeScreen background map). */
  fill?: boolean;
};

/**
 * Native fallback card when running in Expo Go without native map modules.
 * On Web/PWA (`app.brugride.be`), `LiveRideMap.web.tsx` renders the full interactive Leaflet map.
 */
export default function LiveRideMap({
  pickup,
  dropoff,
  driverLocation,
  etaLabel,
  isLive,
  height = 240,
  fill = false,
}: LiveRideMapProps) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const target = driverLocation ?? pickup ?? dropoff;

  const openExternal = () => {
    if (!target) return;
    Linking.openURL(`https://maps.google.com/?q=${target.latitude},${target.longitude}`).catch(() => {});
  };

  return (
    <View
      style={[
        styles.box,
        fill
          ? { flex: 1, minHeight: 180, borderRadius: 0, borderWidth: 0, backgroundColor: '#090a0d' }
          : { height, backgroundColor: '#090a0d', borderColor: c.border },
      ]}
    >
      <Ionicons name="map" size={32} color={Colors.amber} />
      {!!etaLabel && (
        <View style={styles.pill}>
          {isLive && <View style={styles.liveDot} />}
          <Text style={styles.pillText}>{etaLabel}</Text>
        </View>
      )}
      {driverLocation && (
        <Text style={styles.meta}>
          Driver live at {driverLocation.latitude.toFixed(4)}, {driverLocation.longitude.toFixed(4)}
        </Text>
      )}
      {target && (
        <TouchableOpacity onPress={openExternal} style={styles.btn}>
          <Ionicons name="navigate" size={16} color="#000" />
          <Text style={styles.btnText}>Open live location in Maps</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 16,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(245,158,11,0.16)',
    borderColor: Colors.amber,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 99,
  },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#22c55e' },
  pillText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  meta: { color: '#a3a3a3', fontSize: 12 },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.amber,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  btnText: { color: '#000', fontSize: 13, fontWeight: '700' },
});
