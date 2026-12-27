import { useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, useColorScheme } from 'react-native';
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

/** Loads when the screen opens and keeps it fresh while it is in view. */
export function useFocusPolling(load: () => void, ms = 5000) {
  useFocusEffect(useCallback(() => {
    load();
    const timer = setInterval(load, ms);
    return () => clearInterval(timer);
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
  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: urgent ? Colors.amberLight : c.card, borderColor: urgent ? Colors.amber : c.border }]}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
    >
      <View style={styles.cardHead}>
        <Ionicons name={SOURCE_ICON[ride.source] ?? 'phone-portrait'} size={15} color={c.textSecondary} />
        <Text style={[styles.customer, { color: c.text }]} numberOfLines={1}>{ride.customer.name}</Text>
        <Text style={[styles.time, { color: c.textSecondary }]}>{stamp(ride.createdAt)}</Text>
      </View>
      {!!ride.pickupAt && (
        <Text style={[styles.pickupAt, { color: c.text }]} numberOfLines={1}>Pickup {stamp(ride.pickupAt)}</Text>
      )}
      <Text style={[styles.address, { color: c.text }]} numberOfLines={1}>{ride.pickup.address}</Text>
      <Text style={[styles.address, { color: c.textSecondary }]} numberOfLines={1}>to {ride.dropoff.address}</Text>
      <View style={styles.cardFoot}>
        <StatusChip status={ride.status} />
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
  card: { padding: 14, borderRadius: 16, borderWidth: 1, gap: 4 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  customer: { flex: 1, fontSize: 16, fontWeight: '700' },
  time: { fontSize: 13 },
  pickupAt: { fontSize: 15, fontWeight: '700' },
  address: { fontSize: 14 },
  cardFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 6 },
  driver: { flexShrink: 1, fontSize: 14, fontWeight: '600' },
});
