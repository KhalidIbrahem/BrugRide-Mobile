import {
  View,
  Text,
  StyleSheet,
  useColorScheme,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  ScrollView,
} from 'react-native';
import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Colors, PHONE_NUMBER, TOP_INSET, whatsappUrl } from '../../constants/theme';
import { useDispatchAlert } from '../../context/DispatchAlertContext';
import { useRide } from '../../context/RideContext';
import { api } from '../../services/api';
import { clock, shareText } from '../../services/share';
import { sanitizeDialNumber } from '../../utils/phone';
import ActionButton from '../../components/ActionButton';
import LiveRideMap from '../../components/LiveRideMap';
import { showDialog } from '../../components/Dialog';

const PROGRESS_STEPS = [
  { key: 'searching', label: 'Confirming' },
  { key: 'driver_assigned', label: 'Confirmed' },
  { key: 'driver_arriving', label: 'On the way' },
  { key: 'in_progress', label: 'In taxi' },
] as const;

function stepIndexFor(status: string): number {
  const idx = PROGRESS_STEPS.findIndex((s) => s.key === status);
  return idx >= 0 ? idx : 0;
}

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: keyof typeof Ionicons.glyphMap }> = {
  searching: { label: 'BrugRide is confirming your driver', color: '#b45309', icon: 'time' },
  driver_assigned: { label: 'Your driver is confirmed', color: '#15803d', icon: 'checkmark-circle' },
  driver_arriving: { label: 'Your driver is on the way', color: '#1d4ed8', icon: 'car' },
  in_progress: { label: 'On the way to your destination', color: '#6d28d9', icon: 'navigate' },
  completed: { label: 'Ride completed', color: '#15803d', icon: 'checkmark-done-circle' },
  cancelled: { label: 'Ride cancelled', color: '#b91c1c', icon: 'close-circle' },
};

export default function RideTrackingScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const { currentRide, liveState, cancelRide, pollRideStatus, stopPolling, reset, isDemo } = useRide();
  const { pushStatus, enablePush } = useDispatchAlert();
  const [enablingPush, setEnablingPush] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const rideId = currentRide?.id;
  const rideStatus = currentRide?.status;
  const rideCreatedAt = currentRide?.createdAt;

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
    if (rideStatus !== 'searching' || !rideCreatedAt) return;
    const timer = setInterval(() => setNowMs(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, [rideStatus, rideCreatedAt]);

  const waitMinutes =
    rideStatus === 'searching' && rideCreatedAt
      ? Math.max(0, Math.floor((nowMs - new Date(rideCreatedAt).getTime()) / 60_000))
      : 0;

  useEffect(() => {
    if (rideStatus === 'completed') {
      stopPolling();
      navigation.replace('RideCompleted');
    } else if (rideStatus === 'cancelled') {
      // The customer's own cancel clears the ride; reaching this means BrugRide cancelled or expired it.
      stopPolling();
      reset();
      showDialog('BrugRide cancelled this ride', 'Sorry about that. Call us and we will arrange another taxi for you.', [
        { text: 'Close', style: 'cancel' },
        {
          text: 'Call BrugRide',
          onPress: () => {
            const dial = sanitizeDialNumber(PHONE_NUMBER);
            if (dial) Linking.openURL(`tel:${dial}`).catch(() => {});
          },
        },
      ]);
      navigation.popToTop();
    }
  }, [rideStatus, navigation, stopPolling, reset]);

  if (!currentRide) {
    return (
      <View style={[styles.container, { backgroundColor: c.background, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.amber} />
      </View>
    );
  }

  const status = STATUS_CONFIG[currentRide.status] || STATUS_CONFIG.searching;
  const waiting = currentRide.status === 'searching';
  const canCancel = ['searching', 'driver_assigned', 'driver_arriving'].includes(currentRide.status);
  const driver = waiting ? undefined : currentRide.driver;
  const car = driver ? [driver.vehicleColor, driver.vehicleMake, driver.vehicleModel].filter(Boolean).join(' ') : '';

  const matchingLive = liveState?.ride.id === currentRide.id ? liveState : null;
  const driverLocation = waiting ? null : (matchingLive?.driverLocation ?? currentRide.driverLocation ?? null);
  const activeStepIdx = stepIndexFor(currentRide.status);

  const mapEtaLabel = (() => {
    if (waiting) return 'Confirming your BrugRide driver...';
    if (currentRide.status === 'in_progress') {
      if (matchingLive?.etaMinutes != null && matchingLive?.remainingKm != null) {
        return `${matchingLive.etaMinutes} min to destination · ${matchingLive.remainingKm} km · LIVE`;
      }
      return driverLocation ? 'Heading to destination · LIVE' : 'On the way to your destination';
    }
    if (matchingLive?.etaMinutes != null && matchingLive?.remainingKm != null) {
      return `${matchingLive.etaMinutes} min away · ${matchingLive.remainingKm} km · LIVE`;
    }
    if (driverLocation) return 'Driver live on map · LIVE';
    return currentRide.status === 'driver_arriving'
      ? 'Your driver is on the way'
      : 'Driver confirmed · preparing to depart';
  })();

  // More than one driver on record means the ride was handed over
  const history = currentRide.driverHistory ?? [];
  const previous = history.length > 1 ? history[history.length - 2] : null;
  const latest = history[history.length - 1];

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
          Linking.openURL('tel:112').catch(() => {});
        },
      },
    ]);
  };

  const handleShareTrip = () => {
    const message =
      `I'm taking a BrugRide taxi from ${currentRide.pickup.address} to ${currentRide.dropoff.address}.` +
      (driver ? ` Driver: ${driver.firstName} ${driver.lastName}.` : '') +
      (car ? ` Car: ${car}.` : '') +
      (driver?.licensePlate ? ` Number plate: ${driver.licensePlate}.` : '') +
      (currentRide.trackUrl ? ` Follow my ride: ${currentRide.trackUrl}` : '');
    shareText(message, 'Your trip details are copied. Paste them in a message to someone you trust.');
  };

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <View style={[styles.statusBar, { backgroundColor: status.color }]}>
        <Ionicons name={status.icon} size={26} color="#fff" />
        <Text style={styles.statusText}>{status.label}</Text>
        {waiting && <ActivityIndicator color="#fff" />}
      </View>

      {isDemo && (
        <Text style={styles.demo}>Demo mode: this trip is simulated. No real taxi is coming.</Text>
      )}

      <ScrollView contentContainerStyle={styles.content}>
        {/* Uber-style live map showing pickup, dropoff, route & live taxi */}
        <LiveRideMap
          pickup={currentRide.pickup}
          dropoff={currentRide.dropoff}
          driverLocation={driverLocation}
          tripRoute={matchingLive?.tripRoute ?? null}
          activeRoute={matchingLive?.activeRoute ?? null}
          etaLabel={mapEtaLabel}
          isLive={!waiting && !!driverLocation}
          height={265}
        />

        {/* 4-step Uber status progress bar */}
        <View style={[styles.progressCard, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={styles.progressBars}>
            {PROGRESS_STEPS.map((s, idx) => (
              <View
                key={s.key}
                style={[
                  styles.progressSegment,
                  { backgroundColor: idx <= activeStepIdx ? Colors.amber : c.border },
                ]}
              />
            ))}
          </View>
          <View style={styles.progressLabels}>
            {PROGRESS_STEPS.map((s, idx) => (
              <Text
                key={s.key}
                style={[
                  styles.progressLabel,
                  {
                    color: idx <= activeStepIdx ? c.text : c.textSecondary,
                    fontWeight: idx === activeStepIdx ? '800' : '500',
                  },
                ]}
                numberOfLines={1}
              >
                {s.label}
              </Text>
            ))}
          </View>
        </View>

        {waiting && !isDemo && (
          <View style={[styles.card, { backgroundColor: c.card, borderColor: waitMinutes >= 3 ? Colors.amber : c.border }]}>
            <Text style={[styles.cardTitle, { color: c.text }]}>
              {waitMinutes >= 3 ? 'Taking a little longer than usual' : 'Your request is with BrugRide'}
            </Text>
            <Text style={[styles.cardText, { color: c.textSecondary }]}>
              {waitMinutes >= 3
                ? 'Our drivers may be finishing a trip. Message us on WhatsApp or call for immediate confirmation.'
                : "As soon as your driver is confirmed, you see the driver's name, car and number plate here. In a hurry? Call us."}
            </Text>
            {pushStatus === 'default' && (
              <ActionButton
                label={enablingPush ? 'Enabling...' : 'Notify me when driver is confirmed'}
                onPress={async () => {
                  if (enablingPush) return;
                  setEnablingPush(true);
                  try {
                    await enablePush();
                  } catch {} finally {
                    setEnablingPush(false);
                  }
                }}
                variant="amber"
                style={{ borderRadius: 14, marginTop: 4 }}
              />
            )}
            <ActionButton
              label="Call BrugRide"
              onPress={() => {
                const dial = sanitizeDialNumber(PHONE_NUMBER);
                if (dial) Linking.openURL(`tel:${dial}`).catch(() => {});
              }}
              variant="secondary"
              style={{ borderRadius: 14, marginTop: 4 }}
            />
            {waitMinutes >= 3 && (
              <ActionButton
                label="Message BrugRide on WhatsApp"
                onPress={() => {
                  Linking.openURL(whatsappUrl(
                    `Hello BrugRide, I requested a taxi from ${currentRide.pickup.address} to ${currentRide.dropoff.address}. Could you confirm my driver?`
                  )).catch(() => {});
                }}
                variant="amber"
                style={{ borderRadius: 14, marginTop: 4 }}
              />
            )}
          </View>
        )}

        {driver && previous && latest && (
          <View style={styles.changed} accessibilityRole="alert">
            <Ionicons name="swap-horizontal" size={20} color="#78350f" />
            <Text style={styles.changedText}>
              <Text style={{ fontWeight: '700' }}>Your driver changed at {clock(latest.at)}. </Text>
              {previous.driverName} could not take this ride, so BrugRide asked {driver.firstName} {driver.lastName} to drive you.
            </Text>
          </View>
        )}

        {driver && (
          <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
            <View style={styles.driverRow}>
              <View style={[styles.driverAvatar, { backgroundColor: c.surface }]}>
                <Ionicons name="person" size={28} color={c.textSecondary} />
              </View>
              <View style={styles.driverInfo}>
                <Text style={[styles.driverLabel, { color: c.textSecondary }]}>Your driver</Text>
                <Text style={[styles.driverName, { color: c.text }]}>
                  {driver.firstName} {driver.lastName}
                </Text>
                <Text style={styles.badge}>
                  {driver.isOwner ? 'Owner of BrugRide' : 'Registered by BrugRide'}
                </Text>
              </View>
              <View style={styles.driverActions}>
                <TouchableOpacity
                  style={[styles.actionCircle, { backgroundColor: c.surface }]}
                  onPress={() => {
                    const dial = sanitizeDialNumber(driver.phone);
                    if (dial) Linking.openURL(`tel:${dial}`).catch(() => {});
                  }}
                  accessibilityLabel="Call driver"
                >
                  <Ionicons name="call" size={18} color={Colors.amber} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionCircle, { backgroundColor: c.surface }]}
                  onPress={() => {
                    const dial = sanitizeDialNumber(driver.phone);
                    if (dial) Linking.openURL(`sms:${dial}`).catch(() => {});
                  }}
                  accessibilityLabel="Message driver"
                >
                  <Ionicons name="chatbubble" size={18} color={Colors.amber} />
                </TouchableOpacity>
              </View>
            </View>

            {!!car && <Text style={[styles.car, { color: c.text }]}>{car}</Text>}
            {!!driver.licensePlate && (
              <View style={styles.plate}>
                <Text style={styles.plateText}>{driver.licensePlate}</Text>
              </View>
            )}
            {!!driver.permitNumber && (
              <Text style={[styles.cardText, { color: c.textSecondary }]}>Driver pass {driver.permitNumber}</Text>
            )}
            <Text style={[styles.cardText, { color: c.textSecondary }]}>
              {driver.licensePlate
                ? 'Before you get in, check that the driver and the number plate match.'
                : "Before you get in, ask the driver for their name. If it doesn't match, call BrugRide."}
            </Text>
          </View>
        )}

        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={styles.routeRow}>
            <View style={[styles.dot, { backgroundColor: Colors.amber }]} />
            <Text style={[styles.routeText, { color: c.text }]} numberOfLines={2}>
              {currentRide.pickup.address}
            </Text>
          </View>
          <View style={styles.routeRow}>
            <View style={[styles.dot, { backgroundColor: '#ef4444' }]} />
            <Text style={[styles.routeText, { color: c.text }]} numberOfLines={2}>
              {currentRide.dropoff.address}
            </Text>
          </View>
          <Text style={[styles.cardText, { color: c.textSecondary }]}>
            {currentRide.fixedRoute ? 'Fixed rate' : 'Estimated fare'}:{' '}
            <Text style={{ color: c.text, fontWeight: '700' }}>€{currentRide.fare.toFixed(0)}</Text>
            {' · '}{currentRide.paymentMethod.label}
          </Text>
          {!!currentRide.note && (
            <Text style={[styles.cardText, { color: c.textSecondary }]}>Your note: {currentRide.note}</Text>
          )}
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
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingTop: TOP_INSET,
    paddingBottom: 18,
    paddingHorizontal: 16,
  },
  statusText: { color: '#fff', fontSize: 17, fontWeight: '700', flexShrink: 1 },
  demo: { color: '#b45309', backgroundColor: '#fef3c7', padding: 10, fontSize: 13, textAlign: 'center' },
  content: { padding: 20, gap: 14 },
  progressCard: { borderWidth: 1, borderRadius: 14, padding: 12, gap: 8 },
  progressBars: { flexDirection: 'row', gap: 6 },
  progressSegment: { flex: 1, height: 5, borderRadius: 99 },
  progressLabels: { flexDirection: 'row', justifyContent: 'space-between', gap: 4 },
  progressLabel: { flex: 1, fontSize: 11, textAlign: 'center' },
  card: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 10 },
  cardTitle: { fontSize: 17, fontWeight: '700' },
  cardText: { fontSize: 14, lineHeight: 20 },
  changed: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: '#fef3c7',
    borderRadius: 16,
    padding: 14,
  },
  changedText: { flex: 1, color: '#78350f', fontSize: 14, lineHeight: 20 },
  driverRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  driverAvatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  driverInfo: { flex: 1 },
  driverLabel: { fontSize: 12 },
  driverName: { fontSize: 19, fontWeight: '800' },
  badge: { color: '#b45309', fontSize: 13, fontWeight: '700', marginTop: 2 },
  driverActions: { flexDirection: 'row', gap: 10 },
  actionCircle: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  car: { fontSize: 16, fontWeight: '600' },
  plate: {
    alignSelf: 'flex-start',
    backgroundColor: '#fafafa',
    borderColor: '#171717',
    borderWidth: 2,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  plateText: { color: '#171717', fontSize: 20, fontWeight: '800', letterSpacing: 2 },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  routeText: { flex: 1, fontSize: 14, fontWeight: '500' },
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
