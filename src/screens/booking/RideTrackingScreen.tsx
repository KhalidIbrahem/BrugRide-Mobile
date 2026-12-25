import {
  View,
  Text,
  StyleSheet,
  useColorScheme,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Linking,
  Share,
} from 'react-native';
import { useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Colors, PHONE_NUMBER } from '../../constants/theme';
import { useRide } from '../../context/RideContext';
import ActionButton from '../../components/ActionButton';

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: keyof typeof Ionicons.glyphMap }> = {
  searching: { label: 'Finding your driver...', color: Colors.amber, icon: 'search' },
  driver_assigned: { label: 'Driver assigned!', color: '#22c55e', icon: 'checkmark-circle' },
  driver_arriving: { label: 'Driver is on the way', color: '#3b82f6', icon: 'car' },
  in_progress: { label: 'On the way to destination', color: '#8b5cf6', icon: 'navigate' },
  completed: { label: 'Ride completed', color: '#22c55e', icon: 'checkmark-done-circle' },
  cancelled: { label: 'Ride cancelled', color: '#ef4444', icon: 'close-circle' },
};

export default function RideTrackingScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const { currentRide, cancelRide, pollRideStatus, stopPolling, completeRide } = useRide();

  useEffect(() => {
    pollRideStatus();
    return () => stopPolling();
  }, [currentRide?.id]);

  useEffect(() => {
    if (currentRide?.status === 'completed') {
      stopPolling();
      navigation.replace('RideCompleted');
    }
    if (currentRide?.status === 'cancelled') {
      stopPolling();
      navigation.popToTop();
    }
  }, [currentRide?.status]);

  if (!currentRide) {
    return (
      <View style={[styles.container, { backgroundColor: c.background, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.amber} />
      </View>
    );
  }

  const status = STATUS_CONFIG[currentRide.status] || STATUS_CONFIG.searching;
  const canCancel = ['searching', 'driver_assigned', 'driver_arriving'].includes(currentRide.status);
  const hasDriver = currentRide.driver && currentRide.status !== 'searching';

  const handleCancel = () => {
    Alert.alert('Cancel Ride', 'Are you sure you want to cancel?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Yes, cancel',
        style: 'destructive',
        onPress: async () => {
          await cancelRide();
          navigation.popToTop();
        },
      },
    ]);
  };

  const handleSOS = () => {
    Alert.alert(
      'Emergency SOS',
      'This will alert emergency services and your emergency contacts.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Call Emergency',
          style: 'destructive',
          onPress: () => Linking.openURL('tel:112'),
        },
      ]
    );
  };

  const handleShareTrip = async () => {
    try {
      await Share.share({
        message: `I'm on a BrugRide trip from ${currentRide.pickup.address} to ${currentRide.dropoff.address}. Driver: ${currentRide.driver?.firstName || 'Searching'}, Vehicle: ${currentRide.driver?.licensePlate || 'N/A'}`,
      });
    } catch {}
  };

  const handleSimulateComplete = async () => {
    await completeRide();
  };

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      {/* Map area */}
      <View style={[styles.mapArea, { backgroundColor: c.surface }]}>
        <Ionicons name="navigate-circle" size={80} color={status.color} />
        <Text style={[styles.mapLabel, { color: c.textSecondary }]}>Live tracking</Text>
      </View>

      {/* Status bar */}
      <View style={[styles.statusBar, { backgroundColor: status.color }]}>
        <Ionicons name={status.icon} size={20} color="#fff" />
        <Text style={styles.statusText}>{status.label}</Text>
      </View>

      {/* Bottom info */}
      <View style={[styles.bottomCard, { backgroundColor: c.card }]}>
        {/* Driver info */}
        {hasDriver && currentRide.driver && (
          <View style={[styles.driverSection, { borderBottomColor: c.border }]}>
            <View style={[styles.driverAvatar, { backgroundColor: c.surface }]}>
              <Ionicons name="person" size={28} color={c.textSecondary} />
            </View>
            <View style={styles.driverInfo}>
              <Text style={[styles.driverName, { color: c.text }]}>
                {currentRide.driver.firstName} {currentRide.driver.lastName}
              </Text>
              <Text style={[styles.driverVehicle, { color: c.textSecondary }]}>
                {currentRide.driver.vehicleColor} {currentRide.driver.vehicleMake} {currentRide.driver.vehicleModel}
              </Text>
              <Text style={[styles.licensePlate, { color: Colors.amber }]}>
                {currentRide.driver.licensePlate}
              </Text>
            </View>
            <View style={styles.driverActions}>
              <TouchableOpacity
                style={[styles.actionCircle, { backgroundColor: c.surface }]}
                onPress={() => Linking.openURL(`tel:${currentRide.driver!.phone}`)}
              >
                <Ionicons name="call" size={18} color={Colors.amber} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionCircle, { backgroundColor: c.surface }]}
                onPress={() => Linking.openURL(`sms:${currentRide.driver!.phone}`)}
              >
                <Ionicons name="chatbubble" size={18} color={Colors.amber} />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Route */}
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
            Estimated fare: <Text style={{ color: Colors.amber, fontWeight: '700' }}>€{currentRide.fare.toFixed(2)}</Text>
          </Text>
        </View>

        {/* Safety actions */}
        <View style={styles.safetyRow}>
          <TouchableOpacity style={[styles.safetyBtn, { backgroundColor: c.surface }]} onPress={handleShareTrip}>
            <Ionicons name="share-social" size={18} color={c.text} />
            <Text style={[styles.safetyLabel, { color: c.text }]}>Share trip</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.safetyBtn, { backgroundColor: '#fef2f2' }]} onPress={handleSOS}>
            <Ionicons name="shield" size={18} color="#ef4444" />
            <Text style={[styles.safetyLabel, { color: '#ef4444' }]}>SOS</Text>
          </TouchableOpacity>
        </View>

        {/* Actions */}
        <View style={styles.actionsRow}>
          {canCancel && (
            <ActionButton label="Cancel Ride" onPress={handleCancel} variant="secondary" style={{ flex: 1, borderRadius: 16 }} />
          )}
          {currentRide.status === 'in_progress' && (
            <ActionButton label="Complete (Demo)" onPress={handleSimulateComplete} variant="amber" style={{ flex: 1, borderRadius: 16 }} />
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  mapArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  mapLabel: { fontSize: 14, marginTop: 8 },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
  },
  statusText: { color: '#fff', fontSize: 16, fontWeight: '700' },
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
  licensePlate: { fontSize: 14, fontWeight: '700', marginTop: 2 },
  driverActions: { flexDirection: 'row', gap: 10 },
  actionCircle: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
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
  actionsRow: { flexDirection: 'row', gap: 12 },
});
