import {
  View,
  Text,
  StyleSheet,
  useColorScheme,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Platform,
  Share,
} from 'react-native';
import { useEffect } from 'react';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import { useRide } from '../../context/RideContext';
import { api } from '../../services/api';
import ActionButton from '../../components/ActionButton';
import { showDialog } from '../../components/Dialog';

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: keyof typeof Ionicons.glyphMap }> = {
  searching: { label: 'Finding your driver...', color: '#b45309', icon: 'search' },
  driver_assigned: { label: 'Driver assigned', color: '#15803d', icon: 'checkmark-circle' },
  driver_arriving: { label: 'Your driver is on the way', color: '#1d4ed8', icon: 'car' },
  in_progress: { label: 'On the way to your destination', color: '#6d28d9', icon: 'navigate' },
  completed: { label: 'Ride completed', color: '#15803d', icon: 'checkmark-done-circle' },
  cancelled: { label: 'Ride cancelled', color: '#b91c1c', icon: 'close-circle' },
};

export default function RideTrackingScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const { currentRide, cancelRide, pollRideStatus, stopPolling, isDemo } = useRide();
  const rideId = currentRide?.id;
  const rideStatus = currentRide?.status;

  useEffect(() => {
    if (!rideId) {
      // Nothing to show (for example right after cancelling): back to the start
      navigation.popToTop();
      return;
    }
    pollRideStatus();
    return stopPolling;
  }, [rideId, navigation, pollRideStatus, stopPolling]);

  useEffect(() => {
    if (rideStatus === 'completed') {
      stopPolling();
      navigation.replace('RideCompleted');
    } else if (rideStatus === 'cancelled') {
      stopPolling();
      navigation.popToTop();
    }
  }, [rideStatus, navigation, stopPolling]);

  if (!currentRide) {
    return (
      <View style={[styles.container, { backgroundColor: c.background, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.amber} />
      </View>
    );
  }

  const status = STATUS_CONFIG[currentRide.status] || STATUS_CONFIG.searching;
  const canCancel = ['searching', 'driver_assigned', 'driver_arriving'].includes(currentRide.status);
  const driver = currentRide.status !== 'searching' ? currentRide.driver : undefined;

  const handleCancel = () => {
    showDialog('Cancel this ride?', undefined, [
      { text: 'Keep ride', style: 'cancel' },
      {
        text: 'Cancel ride',
        style: 'destructive',
        onPress: async () => {
          try {
            await cancelRide();
          } catch (e: any) {
            showDialog("We couldn't cancel the ride", e.message);
          }
        },
      },
    ]);
  };

  const handleSOS = () => {
    showDialog('Emergency', 'Call 112 for the police, an ambulance or the fire brigade.', [
      { text: 'Close', style: 'cancel' },
      {
        text: 'Call 112',
        style: 'destructive',
        onPress: () => {
          api.safety.recordSOS(currentRide.id).catch(() => {});
          Linking.openURL('tel:112');
        },
      },
    ]);
  };

  const handleShareTrip = async () => {
    const message =
      `I'm in a BrugRide taxi from ${currentRide.pickup.address} to ${currentRide.dropoff.address}.` +
      (driver ? ` Driver: ${driver.firstName}. Car: ${driver.vehicleColor} ${driver.vehicleMake} ${driver.vehicleModel}, plate ${driver.licensePlate}.` : '');
    try {
      if (Platform.OS === 'web' && !(navigator as any).share) {
        await Clipboard.setStringAsync(message);
        showDialog('Copied', 'Your trip details are copied. Paste them in a message to someone you trust.');
        return;
      }
      await Share.share({ message });
    } catch (e: any) {
      if (e?.name !== 'AbortError') showDialog('Your trip details', message);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      {/* Status */}
      <View style={[styles.statusArea, { backgroundColor: c.surface }]}>
        <Ionicons name={status.icon} size={72} color={status.color} />
        {currentRide.status === 'searching' && <ActivityIndicator color={Colors.amber} style={{ marginTop: 16 }} />}
      </View>

      <View style={[styles.statusBar, { backgroundColor: status.color }]}>
        <Text style={styles.statusText}>{status.label}</Text>
      </View>

      {isDemo && (
        <Text style={styles.demo}>Demo mode: this trip is simulated. No real taxi is coming.</Text>
      )}

      {/* Details */}
      <View style={[styles.bottomCard, { backgroundColor: c.card }]}>
        {driver && (
          <View style={[styles.driverSection, { borderBottomColor: c.border }]}>
            <View style={[styles.driverAvatar, { backgroundColor: c.surface }]}>
              <Ionicons name="person" size={28} color={c.textSecondary} />
            </View>
            <View style={styles.driverInfo}>
              <Text style={[styles.driverName, { color: c.text }]}>
                {driver.firstName} {driver.lastName}
              </Text>
              <Text style={[styles.driverVehicle, { color: c.textSecondary }]}>
                {driver.vehicleColor} {driver.vehicleMake} {driver.vehicleModel}
              </Text>
              <Text style={[styles.licensePlate, { color: c.text }]}>{driver.licensePlate}</Text>
            </View>
            <View style={styles.driverActions}>
              <TouchableOpacity
                style={[styles.actionCircle, { backgroundColor: c.surface }]}
                onPress={() => Linking.openURL(`tel:${driver.phone}`)}
                accessibilityLabel="Call driver"
              >
                <Ionicons name="call" size={18} color={Colors.amber} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionCircle, { backgroundColor: c.surface }]}
                onPress={() => Linking.openURL(`sms:${driver.phone}`)}
                accessibilityLabel="Message driver"
              >
                <Ionicons name="chatbubble" size={18} color={Colors.amber} />
              </TouchableOpacity>
            </View>
          </View>
        )}

        <View style={styles.routeSection}>
          <View style={styles.routeRow}>
            <View style={[styles.dot, { backgroundColor: Colors.amber }]} />
            <Text style={[styles.routeText, { color: c.text }]} numberOfLines={1}>
              {currentRide.pickup.address}
            </Text>
          </View>
          <View style={styles.routeRow}>
            <View style={[styles.dot, { backgroundColor: '#ef4444' }]} />
            <Text style={[styles.routeText, { color: c.text }]} numberOfLines={1}>
              {currentRide.dropoff.address}
            </Text>
          </View>
          <Text style={[styles.fareText, { color: c.textSecondary }]}>
            Estimated fare: <Text style={{ color: c.text, fontWeight: '700' }}>€{currentRide.fare.toFixed(2)}</Text>
            {' · '}{currentRide.paymentMethod.label}
          </Text>
        </View>

        <View style={styles.safetyRow}>
          <TouchableOpacity style={[styles.safetyBtn, { backgroundColor: c.surface }]} onPress={handleShareTrip}>
            <Ionicons name="share-social" size={18} color={c.text} />
            <Text style={[styles.safetyLabel, { color: c.text }]}>Share trip</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.safetyBtn, { backgroundColor: '#fef2f2' }]} onPress={handleSOS}>
            <Ionicons name="shield" size={18} color="#b91c1c" />
            <Text style={[styles.safetyLabel, { color: '#b91c1c' }]}>Emergency</Text>
          </TouchableOpacity>
        </View>

        {canCancel && (
          <ActionButton label="Cancel ride" onPress={handleCancel} variant="secondary" style={{ borderRadius: 16 }} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  statusArea: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 120 },
  statusBar: { alignItems: 'center', justifyContent: 'center', paddingVertical: 14, paddingHorizontal: 16 },
  statusText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  demo: { color: '#b45309', backgroundColor: '#fef3c7', padding: 10, fontSize: 13, textAlign: 'center' },
  bottomCard: { padding: 20, gap: 16 },
  driverSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  driverAvatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  driverInfo: { flex: 1 },
  driverName: { fontSize: 17, fontWeight: '700' },
  driverVehicle: { fontSize: 14, marginTop: 2 },
  licensePlate: { fontSize: 15, fontWeight: '800', marginTop: 2, letterSpacing: 1 },
  driverActions: { flexDirection: 'row', gap: 10 },
  actionCircle: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  routeSection: { gap: 10 },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  routeText: { flex: 1, fontSize: 14, fontWeight: '500' },
  fareText: { fontSize: 14, marginTop: 4 },
  safetyRow: { flexDirection: 'row', gap: 12 },
  safetyBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 14,
    borderRadius: 14,
  },
  safetyLabel: { fontSize: 14, fontWeight: '600' },
});
