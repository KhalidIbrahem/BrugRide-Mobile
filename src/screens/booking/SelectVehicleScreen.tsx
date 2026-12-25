import {
  View,
  Text,
  StyleSheet,
  useColorScheme,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import { useRide } from '../../context/RideContext';
import { vehicles, CURRENCY } from '../../constants/vehicles';
import { mock } from '../../services/mock';
import type { VehicleType, PaymentMethod } from '../../types';
import ActionButton from '../../components/ActionButton';

export default function SelectVehicleScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const {
    pickup, dropoff, selectedVehicle, setSelectedVehicle,
    estimate, isEstimating, fetchEstimate,
    bookRide, isBooking,
  } = useRide();

  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [selectedPayment, setSelectedPayment] = useState<PaymentMethod | null>(null);

  useEffect(() => {
    fetchEstimate();
    mock.payments.list().then(pms => {
      setPaymentMethods(pms);
      setSelectedPayment(pms.find(p => p.isDefault) || pms[0] || null);
    });
  }, []);

  const handleBook = async () => {
    if (!selectedPayment) return;
    try {
      const ride = await bookRide(selectedPayment);
      navigation.replace('RideTracking');
    } catch {}
  };

  const getFare = (type: VehicleType) => {
    if (!estimate) return '--';
    const fare = estimate.fares[type];
    return fare ? `€${fare.toFixed(2)}` : '--';
  };

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: c.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={c.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: c.text }]}>Choose your ride</Text>
        <View style={{ width: 24 }} />
      </View>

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
            {estimate.distance} km · ~{estimate.duration} min
          </Text>
        )}
      </View>

      {/* Vehicle options */}
      {isEstimating ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={Colors.amber} />
          <Text style={[styles.loadingText, { color: c.textSecondary }]}>Calculating fares...</Text>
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
              >
                <Ionicons
                  name={v.icon as any}
                  size={28}
                  color={selected ? Colors.amber : c.textSecondary}
                />
                <View style={styles.vehicleInfo}>
                  <Text style={[styles.vehicleName, { color: c.text }]}>{v.name}</Text>
                  <Text style={[styles.vehicleDesc, { color: c.textSecondary }]}>
                    {v.description} · {v.eta} min
                  </Text>
                </View>
                <Text style={[styles.vehiclePrice, { color: selected ? Colors.amber : c.text }]}>
                  {getFare(v.type)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Payment & Book */}
      <View style={[styles.bottomBar, { borderTopColor: c.border }]}>
        <TouchableOpacity
          style={[styles.paymentSelector, { backgroundColor: c.surface }]}
          onPress={() => navigation.navigate('PaymentMethods')}
        >
          <Ionicons
            name={selectedPayment?.type === 'cash' ? 'cash' : 'card'}
            size={18}
            color={Colors.amber}
          />
          <Text style={[styles.paymentLabel, { color: c.text }]}>
            {selectedPayment?.label || 'Add payment'}
          </Text>
          <Ionicons name="chevron-forward" size={16} color={c.textSecondary} />
        </TouchableOpacity>

        <ActionButton
          label={isBooking ? 'Booking...' : `Book ${vehicles.find(v => v.type === selectedVehicle)?.name || 'Ride'}`}
          onPress={handleBook}
          variant="amber"
          style={{ flex: 1, borderRadius: 16, paddingVertical: 18 }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 18, fontWeight: '700' },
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
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { fontSize: 15 },
  vehicleList: { flex: 1, paddingHorizontal: 20, gap: 12 },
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
  vehiclePrice: { fontSize: 18, fontWeight: '800' },
  bottomBar: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    alignItems: 'center',
  },
  paymentSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 16,
    borderRadius: 16,
  },
  paymentLabel: { fontSize: 14, fontWeight: '600' },
});
