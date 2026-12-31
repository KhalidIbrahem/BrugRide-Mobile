import {
  View,
  Text,
  StyleSheet,
  useColorScheme,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { useCallback, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import { vehicleName } from '../../constants/vehicles';
import { useDriverGps } from '../../hooks/useDriverGps';
import { api } from '../../services/api';
import { stamp, whatsappNumber } from '../../services/share';
import { sanitizeDialNumber } from '../../utils/phone';
import type { DriverLocation, DriverRide, LiveRideState } from '../../types';
import ScreenHeader from '../../components/ScreenHeader';
import ActionButton from '../../components/ActionButton';
import LiveRideMap from '../../components/LiveRideMap';
import { showDialog } from '../../components/Dialog';
import { StatusChip, useFocusPolling } from '../owner/ownerUi';

type DriverStepStatus = 'driver_arriving' | 'in_progress' | 'completed';

const hasCoords = (loc: { latitude: number; longitude: number }) =>
  Number.isFinite(loc.latitude) && Number.isFinite(loc.longitude) && (loc.latitude !== 0 || loc.longitude !== 0);

/** Active ride screen for the assigned driver: Uber-style live map, GPS broadcast, navigation & status controls. */
export default function DriverRideScreen({ navigation, route }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const rideId: string = route.params.rideId;

  const [live, setLive] = useState<LiveRideState<DriverRide> | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [gpsEnabled, setGpsEnabled] = useState(true);

  const load = useCallback(() => {
    api.driver.rideLive(rideId)
      .then((state) => {
        setLive(state);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, [rideId]);

  useFocusPolling(load, 3000);

  const ride = live?.ride ?? null;
  const open = !!ride && !['completed', 'cancelled'].includes(ride.status);
  const gps = useDriverGps({ enabled: open && gpsEnabled });

  if (!ride || !live) {
    return (
      <View style={[styles.container, { backgroundColor: c.background }]}>
        <ScreenHeader title="Assigned ride" onBack={() => navigation.goBack()} />
        {failed
          ? <Text style={[styles.text, { color: c.textSecondary, padding: 24 }]}>{"We couldn't load this ride."}</Text>
          : <ActivityIndicator color={Colors.amber} style={{ marginTop: 40 }} />}
      </View>
    );
  }

  const { customer } = ride;
  const customerDial = sanitizeDialNumber(customer.phone);
  const customerWhatsApp = customer.phone ? whatsappNumber(customer.phone) : null;

  const navTarget = ride.status === 'in_progress' ? ride.dropoff : ride.pickup;
  const navTargetLabel = ride.status === 'in_progress' ? 'destination' : 'pickup';

  const openGoogleMaps = () => {
    const dest = hasCoords(navTarget)
      ? `${navTarget.latitude},${navTarget.longitude}`
      : encodeURIComponent(navTarget.address);
    Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=driving`).catch(() => {});
  };

  const openWaze = () => {
    const url = hasCoords(navTarget)
      ? `https://waze.com/ul?ll=${navTarget.latitude},${navTarget.longitude}&navigate=yes`
      : `https://waze.com/ul?q=${encodeURIComponent(navTarget.address)}&navigate=yes`;
    Linking.openURL(url).catch(() => {});
  };

  const advance = async (nextStatus: DriverStepStatus) => {
    if (busy) return;
    setBusy(true);
    try {
      const updated = await api.driver.setStatus(ride.id, nextStatus);
      setLive((prev) => (prev ? { ...prev, ride: updated } : prev));
      load();
    } catch (e: any) {
      showDialog("That didn't work", e.message);
      load();
    } finally {
      setBusy(false);
    }
  };

  const driverLocation: DriverLocation | null = gps.lastLocation ?? live.driverLocation;

  const etaLabel = (() => {
    if (!open) return ride.status === 'completed' ? 'Ride completed' : 'Ride cancelled';
    if (live.etaMinutes != null && live.remainingKm != null) {
      const phase = ride.status === 'in_progress' ? 'to destination' : 'to pickup';
      return `${live.etaMinutes} min ${phase} · ${live.remainingKm} km · LIVE`;
    }
    if (gps.streaming) return 'LIVE GPS ON · Customer sees you on map';
    return 'Turn on Live GPS so customer sees you';
  })();

  const primaryAction: { label: string; status: DriverStepStatus } | null =
    ride.status === 'driver_assigned'
      ? { label: 'Start driving to pickup', status: 'driver_arriving' }
      : ride.status === 'driver_arriving'
        ? { label: 'Customer picked up', status: 'in_progress' }
        : ride.status === 'in_progress'
          ? { label: 'Complete ride', status: 'completed' }
          : null;

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <ScreenHeader title="Live ride" onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.content}>
        {/* Uber-style live map */}
        <LiveRideMap
          pickup={ride.pickup}
          dropoff={ride.dropoff}
          driverLocation={driverLocation}
          tripRoute={live.tripRoute}
          activeRoute={live.activeRoute}
          etaLabel={etaLabel}
          isLive={open && !!driverLocation}
          height={270}
        />

        {/* Live GPS status toggle & navigation bar */}
        {open && (
          <View style={styles.controlRow}>
            <TouchableOpacity
              style={[
                styles.gpsPill,
                {
                  backgroundColor: gpsEnabled ? 'rgba(21,128,61,0.14)' : c.surface,
                  borderColor: gpsEnabled ? '#15803d' : c.border,
                },
              ]}
              onPress={() => setGpsEnabled((v) => !v)}
              accessibilityRole="switch"
              accessibilityState={{ checked: gpsEnabled }}
            >
              <View style={[styles.dot, { backgroundColor: gpsEnabled && gps.streaming ? '#22c55e' : '#737373' }]} />
              <Text style={[styles.gpsPillText, { color: gpsEnabled ? '#15803d' : c.textSecondary }]}>
                {gpsEnabled ? 'Live GPS ON' : 'GPS Paused'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.navBtn, { backgroundColor: c.card, borderColor: c.border }]} onPress={openGoogleMaps}>
              <Ionicons name="navigate" size={16} color={Colors.amber} />
              <Text style={[styles.navBtnText, { color: c.text }]}>Google Maps</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.navBtn, { backgroundColor: c.card, borderColor: c.border }]} onPress={openWaze}>
              <Ionicons name="compass" size={16} color="#38bdf8" />
              <Text style={[styles.navBtnText, { color: c.text }]}>Waze</Text>
            </TouchableOpacity>
          </View>
        )}

        {open && !!gps.error && (
          <View style={styles.gpsError}>
            <Ionicons name="warning" size={16} color="#991b1b" />
            <Text style={styles.gpsErrorText}>{gps.error}</Text>
          </View>
        )}

        {/* Primary Uber-style step action */}
        {primaryAction && (
          <ActionButton
            label={busy ? 'Updating...' : primaryAction.label}
            variant="amber"
            onPress={() => advance(primaryAction.status)}
            style={{ borderRadius: 16, paddingVertical: 18 }}
          />
        )}

        {ride.status === 'driver_assigned' && (
          <ActionButton
            label="Already picked up customer"
            variant="secondary"
            onPress={() => advance('in_progress')}
            style={{ borderRadius: 14 }}
          />
        )}

        <View style={styles.headRow}>
          <StatusChip status={ride.status} />
          <Text style={[styles.meta, { color: c.textSecondary }]}>
            Navigating to {navTargetLabel} · {stamp(ride.createdAt)}
          </Text>
        </View>

        {/* Customer card */}
        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
          <Text style={[styles.label, { color: c.textSecondary }]}>Customer</Text>
          <Text style={[styles.strong, { color: c.text }]}>{customer.name}</Text>
          <View style={styles.contactRow}>
            {!!customerDial && (
              <TouchableOpacity
                style={[styles.contactBtn, { backgroundColor: c.surface }]}
                onPress={() => Linking.openURL(`tel:${customerDial}`).catch(() => {})}
              >
                <Ionicons name="call" size={18} color={Colors.amber} />
                <Text style={[styles.contactText, { color: c.text }]}>Call customer</Text>
              </TouchableOpacity>
            )}
            {!!customerWhatsApp && (
              <TouchableOpacity
                style={[styles.contactBtn, { backgroundColor: c.surface }]}
                onPress={() =>
                  Linking.openURL(
                    `https://wa.me/${customerWhatsApp}?text=${encodeURIComponent('Hello, I am your BrugRide taxi driver and I am on my way!')}`
                  ).catch(() => {})
                }
              >
                <Ionicons name="logo-whatsapp" size={18} color="#22c55e" />
                <Text style={[styles.contactText, { color: c.text }]}>WhatsApp</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Trip card */}
        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
          {!!ride.pickupAt && (
            <>
              <Text style={[styles.label, { color: c.textSecondary }]}>Scheduled pickup</Text>
              <Text style={[styles.strong, { color: c.text }]}>{stamp(ride.pickupAt)}</Text>
            </>
          )}
          <Text style={[styles.label, { color: c.textSecondary }]}>Pickup</Text>
          <Text style={[styles.text, { color: c.text }]}>{ride.pickup.address}</Text>
          <Text style={[styles.label, { color: c.textSecondary }]}>Destination</Text>
          <Text style={[styles.text, { color: c.text }]}>{ride.dropoff.address}</Text>
          <Text style={[styles.meta, { color: c.textSecondary, marginTop: 4 }]}>
            {vehicleName(ride.vehicleType)}
            {ride.fare > 0 ? ` · €${ride.fare.toFixed(0)}${ride.fixedRoute ? ' fixed rate' : ''}` : ''}
            {ride.distance > 0 ? ` · ${ride.distance} km` : ''}
          </Text>
          {!!ride.note && (
            <View style={[styles.noteBox, { backgroundColor: c.surface }]}>
              <Text style={[styles.text, { color: c.text }]}>Note: {ride.note}</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, gap: 12, paddingBottom: 40 },
  controlRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  gpsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  gpsPillText: { fontSize: 13, fontWeight: '800' },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  navBtnText: { fontSize: 13, fontWeight: '700' },
  gpsError: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fee2e2', borderRadius: 10, padding: 10 },
  gpsErrorText: { flex: 1, color: '#991b1b', fontSize: 13, lineHeight: 18 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  card: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 6 },
  label: { fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  strong: { fontSize: 19, fontWeight: '800' },
  text: { fontSize: 15, lineHeight: 21 },
  meta: { fontSize: 13 },
  contactRow: { flexDirection: 'row', gap: 10, marginTop: 6 },
  contactBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
  },
  contactText: { fontSize: 14, fontWeight: '700' },
  noteBox: { padding: 10, borderRadius: 10, marginTop: 4 },
});
