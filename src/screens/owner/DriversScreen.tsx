import { View, Text, StyleSheet, useColorScheme, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useCallback, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import { api } from '../../services/api';
import type { OwnerDriver } from '../../types';
import ScreenHeader from '../../components/ScreenHeader';
import ActionButton from '../../components/ActionButton';
import { driverFullName, driverLine, useFocusPolling } from './ownerUi';

/** Everyone who may drive for BrugRide. Only these drivers can be given a ride. */
export default function DriversScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const [drivers, setDrivers] = useState<OwnerDriver[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    api.owner.drivers()
      .then((list) => {
        setDrivers(list);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, []);
  useFocusPolling(load, 15000);

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <ScreenHeader title="Drivers" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content}>
        <ActionButton
          label="Register a driver"
          variant="amber"
          onPress={() => navigation.navigate('DriverForm')}
          style={{ borderRadius: 14 }}
        />
        <Text style={[styles.lead, { color: c.textSecondary }]}>
          Only registered drivers can be given a ride, so the customer always sees a real name, car and number plate.
        </Text>

        {!drivers && !failed && <ActivityIndicator color={Colors.amber} style={{ marginTop: 24 }} />}
        {failed && !drivers && (
          <Text style={[styles.lead, { color: c.textSecondary }]}>{"We couldn't load the drivers."}</Text>
        )}

        {drivers?.map((driver) => (
          <TouchableOpacity
            key={driver.id}
            style={[styles.row, { backgroundColor: c.card, borderColor: c.border, opacity: driver.isActive ? 1 : 0.55 }]}
            onPress={() => navigation.navigate('DriverForm', { driver })}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={`Edit ${driverFullName(driver)}`}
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
                {driver.phone} · {driver.isActive ? `${driver.totalRides} ${driver.totalRides === 1 ? 'ride' : 'rides'}` : 'Switched off'}
              </Text>
            </View>
            <Ionicons name="create-outline" size={20} color={c.textSecondary} />
          </TouchableOpacity>
        ))}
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
