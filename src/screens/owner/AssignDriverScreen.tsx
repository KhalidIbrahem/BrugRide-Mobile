import { View, Text, StyleSheet, useColorScheme, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useCallback, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import { api } from '../../services/api';
import type { OwnerDriver } from '../../types';
import ScreenHeader from '../../components/ScreenHeader';
import ActionButton from '../../components/ActionButton';
import { showDialog } from '../../components/Dialog';
import { driverFullName, driverLine, useFocusPolling } from './ownerUi';

/** Choose who drives a ride. A driver who is not in the list yet can be registered on the spot. */
export default function AssignDriverScreen({ navigation, route }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const { rideId, currentDriverId } = route.params as { rideId: string; currentDriverId?: string };
  const [drivers, setDrivers] = useState<OwnerDriver[] | null>(null);
  const [assigning, setAssigning] = useState<string | null>(null);

  const load = useCallback(() => {
    api.owner.drivers().then((list) => setDrivers(list.filter((d) => d.isActive))).catch(() => {});
  }, []);
  useFocusPolling(load, 15000);

  const assign = async (driver: OwnerDriver) => {
    if (assigning) return;
    setAssigning(driver.id);
    try {
      await api.owner.assign(rideId, driver.id);
      navigation.goBack();
    } catch (e: any) {
      showDialog("We couldn't give the ride to this driver", e.message);
      setAssigning(null);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <ScreenHeader title="Who drives?" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.lead, { color: c.textSecondary }]}>
          {"The customer sees this driver's name, car and number plate straight away."}
          {currentDriverId ? ' They are also told that the driver changed.' : ''}
        </Text>

        {!drivers && <ActivityIndicator color={Colors.amber} style={{ marginTop: 24 }} />}
        {drivers?.map((driver) => {
          const current = driver.id === currentDriverId;
          return (
            <TouchableOpacity
              key={driver.id}
              style={[styles.row, { backgroundColor: c.card, borderColor: current ? Colors.amber : c.border, opacity: current ? 0.6 : 1 }]}
              onPress={() => assign(driver)}
              disabled={current || !!assigning}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={`Give the ride to ${driverFullName(driver)}`}
            >
              <View style={[styles.avatar, { backgroundColor: c.surface }]}>
                <Ionicons name="person" size={22} color={c.textSecondary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.name, { color: c.text }]}>
                  {driverFullName(driver)}{driver.isOwner ? ' (owner)' : ''}
                </Text>
                <Text style={[styles.meta, { color: driver.licensePlate ? c.textSecondary : '#b45309' }]}>{driverLine(driver)}</Text>
                <Text style={[styles.meta, { color: c.textSecondary }]}>
                  {current
                    ? 'Drives this ride now'
                    : driver.activeRides > 0
                      ? `Has ${driver.activeRides} other ${driver.activeRides === 1 ? 'ride' : 'rides'} now`
                      : 'Free'}
                </Text>
              </View>
              {assigning === driver.id
                ? <ActivityIndicator color={Colors.amber} />
                : !current && <Ionicons name="chevron-forward" size={20} color={c.textSecondary} />}
            </TouchableOpacity>
          );
        })}

        <ActionButton
          label="Register a new driver"
          variant="amber"
          onPress={() => navigation.navigate('DriverForm', { assignToRide: rideId })}
          style={{ borderRadius: 14, marginTop: 8 }}
        />
        <Text style={[styles.lead, { color: c.textSecondary }]}>
          Is a friend taking this ride? Register them first with their name, phone, car and number plate.
          It takes a minute and the ride goes to them straight away.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, gap: 12, paddingBottom: 40 },
  lead: { fontSize: 14, lineHeight: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1 },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 16, fontWeight: '700' },
  meta: { fontSize: 13, marginTop: 2 },
});
