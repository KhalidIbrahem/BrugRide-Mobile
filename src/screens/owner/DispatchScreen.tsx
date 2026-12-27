import { View, Text, StyleSheet, useColorScheme, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useCallback, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import { api } from '../../services/api';
import type { OwnerDriver, OwnerRide } from '../../types';
import ScreenHeader from '../../components/ScreenHeader';
import ActionButton from '../../components/ActionButton';
import { RideCard, useFocusPolling } from './ownerUi';

type Board = { open: OwnerRide[]; recent: OwnerRide[]; drivers: OwnerDriver[] };

/** The owner's overview: who still needs a driver, what is under way, what is done. */
export default function DispatchScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const [board, setBoard] = useState<Board | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    Promise.all([api.owner.rides('open'), api.owner.rides('recent'), api.owner.drivers()])
      .then(([open, recent, drivers]) => {
        setBoard({ open: open.rides, recent: recent.rides.slice(0, 10), drivers });
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, []);
  useFocusPolling(load);

  const waiting = board?.open.filter((r) => r.status === 'searching') ?? [];
  const active = board?.open.filter((r) => r.status !== 'searching') ?? [];
  const activeDrivers = board?.drivers.filter((d) => d.isActive) ?? [];
  // Customers recognise their taxi by the number plate, so a driver without one needs attention
  const incomplete = activeDrivers.find((d) => !d.licensePlate);
  const openRide = (ride: OwnerRide) => navigation.navigate('OwnerRide', { rideId: ride.id });

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <ScreenHeader title="Dispatch" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.actions}>
          <ActionButton
            label="New phone booking"
            variant="amber"
            onPress={() => navigation.navigate('PhoneBooking')}
            style={{ flex: 1, borderRadius: 14, paddingHorizontal: 12 }}
          />
          <ActionButton
            label={board ? `Drivers (${activeDrivers.length})` : 'Drivers'}
            variant="secondary"
            onPress={() => navigation.navigate('Drivers')}
            style={{ flex: 1, borderRadius: 14, paddingHorizontal: 12 }}
          />
        </View>

        {incomplete && (
          <TouchableOpacity
            style={styles.warning}
            onPress={() => navigation.navigate('DriverForm', { driver: incomplete })}
            accessibilityRole="button"
          >
            <Ionicons name="alert-circle" size={20} color="#78350f" />
            <Text style={styles.warningText}>
              <Text style={{ fontWeight: '700' }}>{incomplete.firstName} {incomplete.lastName} has no number plate yet. </Text>
              Add the car and plate so customers can recognise their taxi.
            </Text>
          </TouchableOpacity>
        )}

        {!board && !failed && <ActivityIndicator color={Colors.amber} style={{ marginTop: 32 }} />}
        {failed && !board && (
          <Text style={[styles.empty, { color: c.textSecondary }]}>
            {"We couldn't load the rides. Check your connection."}
          </Text>
        )}

        {board && (
          <>
            <Text style={[styles.section, { color: c.text }]}>Needs a driver ({waiting.length})</Text>
            {waiting.length === 0 && (
              <Text style={[styles.empty, { color: c.textSecondary }]}>No customer is waiting for a driver.</Text>
            )}
            {waiting.map((ride) => <RideCard key={ride.id} ride={ride} onPress={() => openRide(ride)} />)}

            <Text style={[styles.section, { color: c.text }]}>Under way ({active.length})</Text>
            {active.length === 0 && (
              <Text style={[styles.empty, { color: c.textSecondary }]}>No ride is under way.</Text>
            )}
            {active.map((ride) => <RideCard key={ride.id} ride={ride} onPress={() => openRide(ride)} />)}

            {board.recent.length > 0 && <Text style={[styles.section, { color: c.text }]}>Recent</Text>}
            {board.recent.map((ride) => <RideCard key={ride.id} ride={ride} onPress={() => openRide(ride)} />)}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, gap: 10, paddingBottom: 40 },
  actions: { flexDirection: 'row', gap: 10 },
  warning: { flexDirection: 'row', gap: 10, backgroundColor: '#fef3c7', borderRadius: 14, padding: 14 },
  warningText: { flex: 1, color: '#78350f', fontSize: 14, lineHeight: 20 },
  section: { fontSize: 18, fontWeight: '800', marginTop: 14 },
  empty: { fontSize: 14, lineHeight: 20 },
});
