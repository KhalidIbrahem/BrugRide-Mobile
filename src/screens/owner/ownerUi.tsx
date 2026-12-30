import { useCallback } from 'react';
import { AppState, Platform, View, Text, StyleSheet, TouchableOpacity, useColorScheme } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import { stamp } from '../../services/share';
import type { OwnerDriver, OwnerRide, RideStatus } from '../../types';

export const STATUS: Record<RideStatus, { label: string; color: string }> = {
  searching: { label: 'Needs a driver', color: '#b45309' },
  driver_assigned: { label: 'Driver chosen', color: '#15803d' },
  driver_arriving: { label: 'Driver on the way', color: '#1d4ed8' },
  in_progress: { label: 'Customer in the car', color: '#6d28d9' },
  completed: { label: 'Completed', color: '#525252' },
  cancelled: { label: 'Cancelled', color: '#b91c1c' },
};

export const driverFullName = (d: { firstName: string; lastName: string }) => `${d.firstName} ${d.lastName}`.trim();

export const carOf = (d: { vehicleColor: string; vehicleMake: string; vehicleModel: string }) =>
  [d.vehicleColor, d.vehicleMake, d.vehicleModel].filter(Boolean).join(' ');

/** Car and number plate on one line, or a reminder that they are still missing. */
export const driverLine = (d: OwnerDriver) =>
  [carOf(d), d.licensePlate].filter(Boolean).join(' · ') || 'Car and number plate not added yet';

/**
 * Loads when the screen opens, polls while visible, and immediately refreshes whenever the
 * driver unlocks their phone, returns from another app, reconnects, or receives a push alert.
 */
export function useFocusPolling(load: () => void, ms = 5000) {
  useFocusEffect(useCallback(() => {
    load();
    const timer = setInterval(load, ms);

    const appSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') load();
    });

    const onWebWake = () => {
      if (typeof document === 'undefined' || !document.hidden) load();
    };
    const onSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'BRUGRIDE_PUSH_RECEIVED' || event.data?.type === 'BRUGRIDE_PUSH_OPEN') {
        load();
      }
    };

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      document.addEventListener('visibilitychange', onWebWake);
      window.addEventListener('focus', onWebWake);
      window.addEventListener('online', onWebWake);
      navigator.serviceWorker?.addEventListener('message', onSwMessage);
    }

    return () => {
      clearInterval(timer);
      appSub.remove();
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        document.removeEventListener('visibilitychange', onWebWake);
        window.removeEventListener('focus', onWebWake);
        window.removeEventListener('online', onWebWake);
        navigator.serviceWorker?.removeEventListener('message', onSwMessage);
      }
    };
  }, [load, ms]));
}

export function StatusChip({ status }: { status: RideStatus }) {
  const s = STATUS[status] ?? STATUS.searching;
  return (
    <View style={[styles.chip, { backgroundColor: s.color }]}>
      <Text style={styles.chipText}>{s.label}</Text>
    </View>
  );
}

/** How the booking reached BrugRide: in the app, by phone, or on the website */
const SOURCE_ICON: Record<OwnerRide['source'], 'phone-portrait' | 'call' | 'globe-outline'> = {
  app: 'phone-portrait',
  phone: 'call',
  web: 'globe-outline',
};

export function RideCard({ ride, onPress }: { ride: OwnerRide; onPress: () => void }) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const urgent = ride.status === 'searching';
  const isImmediateWaiting = urgent && !ride.pickupAt;

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: urgent ? Colors.amberLight : c.card,
          borderColor: isImmediateWaiting ? '#dc2626' : urgent ? Colors.amber : c.border,
          borderWidth: isImmediateWaiting ? 2 : 1,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
    >
      <View style={styles.cardHead}>
        <Ionicons name={SOURCE_ICON[ride.source] ?? 'phone-portrait'} size={15} color={c.textSecondary} />
        <Text style={[styles.customer, { color: c.text }]} numberOfLines={1}>{ride.customer.name}</Text>
        {isImmediateWaiting && (
          <View style={styles.nowBadge}>
            <Text style={styles.nowText}>NOW</Text>
          </View>
        )}
        <Text style={[styles.time, { color: c.textSecondary }]}>{stamp(ride.createdAt)}</Text>
      </View>
      {!!ride.pickupAt && (
        <Text style={[styles.pickupAt, { color: c.text }]} numberOfLines={1}>Pickup {stamp(ride.pickupAt)}</Text>
      )}
      <Text style={[styles.address, { color: c.text }]} numberOfLines={1}>{ride.pickup.address}</Text>
      <Text style={[styles.address, { color: c.textSecondary }]} numberOfLines={1}>to {ride.dropoff.address}</Text>
      <View style={styles.cardFoot}>
        <View style={styles.footLeft}>
          <StatusChip status={ride.status} />
          {ride.fare > 0 && (
            <Text style={[styles.fare, { color: c.text }]}>€{ride.fare.toFixed(0)}</Text>
          )}
        </View>
        <Text style={[styles.driver, { color: ride.driver ? c.text : '#b45309' }]} numberOfLines={1}>
          {ride.driver ? driverFullName(ride.driver) : 'No driver yet'}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, alignSelf: 'flex-start' },
  chipText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  nowBadge: { backgroundColor: '#dc2626', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  nowText: { color: '#fff', fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  card: { padding: 14, borderRadius: 16, borderWidth: 1, gap: 4 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  customer: { flex: 1, fontSize: 16, fontWeight: '700' },
  time: { fontSize: 13 },
  pickupAt: { fontSize: 15, fontWeight: '700' },
  address: { fontSize: 14 },
  cardFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 6 },
  footLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  fare: { fontSize: 14, fontWeight: '700' },
  driver: { flexShrink: 1, fontSize: 14, fontWeight: '600' },
});
