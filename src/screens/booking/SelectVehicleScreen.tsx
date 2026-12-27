import {
  View,
  Text,
  TextInput,
  StyleSheet,
  useColorScheme,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import { useRide } from '../../context/RideContext';
import { vehicles } from '../../constants/vehicles';
import { api } from '../../services/api';
import type { VehicleType, PaymentMethod } from '../../types';
import ActionButton from '../../components/ActionButton';
import ScreenHeader from '../../components/ScreenHeader';
import { showDialog } from '../../components/Dialog';

export default function SelectVehicleScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const {
    pickup, dropoff, selectedVehicle, setSelectedVehicle, note, setNote,
    estimate, isEstimating, fetchEstimate,
    bookRide, isBooking, isDemo,
  } = useRide();

  const [payment, setPayment] = useState<PaymentMethod | null>(null);

  useEffect(() => {
    fetchEstimate();
  }, [fetchEstimate]);

  useFocusEffect(useCallback(() => {
    api.payments.list()
      .then((methods) => setPayment(methods.find((p) => p.isDefault) || methods[0] || null))
      .catch(() => {});
  }, []));

  const handleBook = async () => {
    if (isBooking || !estimate) return;
    try {
      await bookRide(payment);
      navigation.reset({ index: 1, routes: [{ name: 'Main' }, { name: 'RideTracking' }] });
    } catch (e: any) {
      showDialog("We couldn't book your ride", e.message);
    }
  };

  const getFare = (type: VehicleType) => {
    const fare = estimate?.fares[type];
    return fare ? `€${fare}` : '--';
  };

  const selectedFixed = !!estimate?.fixed[selectedVehicle];
  const priceNote = !estimate
    ? ''
    : selectedFixed
      ? `Fixed rate: ${estimate.fixedRoute}. No surcharges.`
      : `Estimated fare${estimate.night ? ', night rate (22:00 to 06:00) included' : ''}. The final price can differ slightly.`;

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <ScreenHeader title="Choose your ride" onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {/* Route summary */}
        <View style={[styles.routeSummary, { backgroundColor: c.surface }]}>
          <View style={styles.routeRow}>
            <View style={[styles.dot, { backgroundColor: Colors.amber }]} />
            <Text style={[styles.routeText, { color: c.text }]} numberOfLines={1}>
              {pickup?.address}
            </Text>
          </View>
          <View style={[styles.routeLine, { borderLeftColor: c.border }]} />
          <View style={styles.routeRow}>
            <View style={[styles.dot, { backgroundColor: '#ef4444' }]} />
            <Text style={[styles.routeText, { color: c.text }]} numberOfLines={1}>
              {dropoff?.name || dropoff?.address}
            </Text>
          </View>
          {estimate && (
            <Text style={[styles.routeInfo, { color: c.textSecondary }]}>
              About {estimate.distance} km · {estimate.duration} min
            </Text>
          )}
        </View>

        {/* Vehicle options */}
        {isEstimating ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color={Colors.amber} />
            <Text style={[styles.loadingText, { color: c.textSecondary }]}>Calculating fares...</Text>
          </View>
        ) : !estimate ? (
          <View style={styles.loading}>
            <Text style={[styles.loadingText, { color: c.textSecondary, textAlign: 'center' }]}>
              {"We couldn't calculate the fare."}
            </Text>
            <ActionButton label="Try again" onPress={fetchEstimate} variant="secondary" />
          </View>
        ) : (
          <View style={styles.vehicleList}>
            {vehicles.map((v) => {
              const selected = selectedVehicle === v.type;
              return (
                <TouchableOpacity
                  key={v.type}
                  style={[
                    styles.vehicleCard,
                    {
                      backgroundColor: selected ? Colors.amberLight : c.card,
                      borderColor: selected ? Colors.amber : c.border,
                    },
                  ]}
                  onPress={() => setSelectedVehicle(v.type)}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                >
                  <Ionicons name={v.icon as any} size={28} color={selected ? Colors.amber : c.textSecondary} />
                  <View style={styles.vehicleInfo}>
                    <Text style={[styles.vehicleName, { color: c.text }]}>{v.name}</Text>
                    <Text style={[styles.vehicleDesc, { color: c.textSecondary }]}>{v.description}</Text>
                    <Text style={[styles.vehicleDesc, { color: c.textSecondary }]}>
                      {v.capacity} passengers · {v.luggage} bags
                    </Text>
                  </View>
                  <View style={styles.priceBox}>
                    <Text style={[styles.vehiclePrice, { color: selected ? Colors.amber : c.text }]}>
                      {getFare(v.type)}
                    </Text>
                    <Text style={[styles.priceKind, { color: c.textSecondary }]}>
                      {estimate.fixed[v.type] ? 'fixed' : 'estimate'}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
            <Text style={[styles.note, { color: c.textSecondary }]}>{priceNote}</Text>

            <TextInput
              style={[styles.noteInput, { color: c.text, backgroundColor: c.surface, borderColor: c.border }]}
              placeholder="Note for BrugRide: flight number, child seat, extra luggage"
              placeholderTextColor={c.textSecondary}
              accessibilityLabel="Note for BrugRide"
              value={note}
              onChangeText={setNote}
              maxLength={300}
            />
          </View>
        )}
      </ScrollView>

      {/* Payment & Book */}
      <View style={[styles.bottom, { borderTopColor: c.border }]}>
        <Text style={isDemo ? styles.demo : [styles.promise, { color: c.textSecondary }]}>
          {isDemo
            ? 'Demo mode: this books a simulated trip. No real taxi will be sent.'
            : 'BrugRide confirms your driver. You see the name, car and number plate before pickup.'}
        </Text>
        <View style={styles.bottomBar}>
          <TouchableOpacity
            style={[styles.paymentSelector, { backgroundColor: c.surface }]}
            onPress={() => navigation.navigate('PaymentMethods')}
          >
            <Ionicons name="wallet" size={18} color={Colors.amber} />
            <Text style={[styles.paymentLabel, { color: c.text }]}>{payment?.label || 'Pay in the taxi'}</Text>
          </TouchableOpacity>

          <ActionButton
            label={isBooking ? 'Sending...' : 'Request ride'}
            onPress={handleBook}
            variant="amber"
            style={{ flex: 1, borderRadius: 16, paddingVertical: 18, paddingHorizontal: 12, opacity: estimate ? 1 : 0.5 }}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingBottom: 16 },
  routeSummary: {
    margin: 20,
    padding: 16,
    borderRadius: 16,
  },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  routeText: { flex: 1, fontSize: 15, fontWeight: '500' },
  routeLine: { borderLeftWidth: 2, height: 20, marginLeft: 4, marginVertical: 2 },
  routeInfo: { fontSize: 13, marginTop: 12, textAlign: 'center' },
  loading: { alignItems: 'center', justifyContent: 'center', gap: 16, padding: 40 },
  loadingText: { fontSize: 15 },
  vehicleList: { paddingHorizontal: 20, gap: 12 },
  vehicleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 2,
    gap: 14,
  },
  vehicleInfo: { flex: 1 },
  vehicleName: { fontSize: 16, fontWeight: '700' },
  vehicleDesc: { fontSize: 13, marginTop: 2 },
  priceBox: { alignItems: 'flex-end' },
  vehiclePrice: { fontSize: 20, fontWeight: '800' },
  priceKind: { fontSize: 12 },
  note: { fontSize: 13, lineHeight: 18, textAlign: 'center' },
  noteInput: { fontSize: 15, paddingHorizontal: 14, paddingVertical: 13, borderRadius: 12, borderWidth: 1 },
  bottom: { padding: 20, gap: 12, borderTopWidth: 1 },
  demo: { color: '#b45309', backgroundColor: '#fef3c7', padding: 10, borderRadius: 10, fontSize: 13, textAlign: 'center' },
  promise: { fontSize: 13, lineHeight: 18, textAlign: 'center' },
  bottomBar: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  paymentSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 16,
    borderRadius: 16,
  },
  paymentLabel: { fontSize: 14, fontWeight: '600' },
});
