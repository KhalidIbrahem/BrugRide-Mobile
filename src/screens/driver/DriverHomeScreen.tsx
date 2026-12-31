import {
  View,
  Text,
  StyleSheet,
  useColorScheme,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useCallback, useRef, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import { useDispatchAlert } from '../../context/DispatchAlertContext';
import { useDriverGps } from '../../hooks/useDriverGps';
import { api, type DriverProfile } from '../../services/api';
import { clock, stamp } from '../../services/share';
import type { DriverLocation, DriverRide } from '../../types';
import ScreenHeader from '../../components/ScreenHeader';
import ActionButton from '../../components/ActionButton';
import LiveRideMap from '../../components/LiveRideMap';
import { showDialog } from '../../components/Dialog';
import { StatusChip, useFocusPolling } from '../owner/ownerUi';

/** Driver's live dashboard: go online to share live GPS, see assigned rides, and navigate. */
export default function DriverHomeScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const { pushStatus, enablePush, refreshPushStatus } = useDispatchAlert();

  const [online, setOnline] = useState(true);
  const [profile, setProfile] = useState<DriverProfile | null>(null);
  const [rides, setRides] = useState<DriverRide[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [enablingPush, setEnablingPush] = useState(false);
  const inFlightRef = useRef(false);

  const gps = useDriverGps({ enabled: online });

  const load = useCallback(async (manual = false) => {
    if (inFlightRef.current && !manual) return;
    inFlightRef.current = true;
    if (manual) setRefreshing(true);

    try {
      const [profileRes, ridesRes] = await Promise.allSettled([
        api.driver.profile(),
        api.driver.rides(),
      ]);

      if (profileRes.status === 'fulfilled') setProfile(profileRes.value);
      if (ridesRes.status === 'fulfilled') {
        setRides(ridesRes.value.rides);
        setFailed(false);
      } else {
        setFailed(true);
      }
    } finally {
      inFlightRef.current = false;
      if (manual) setRefreshing(false);
    }
  }, []);

  const pollLoad = useCallback(() => {
    load(false);
    refreshPushStatus().catch(() => {});
  }, [load, refreshPushStatus]);

  useFocusPolling(pollLoad, 5000);

  const handleEnablePush = async () => {
    if (enablingPush) return;
    setEnablingPush(true);
    try {
      const next = await enablePush();
      if (next === 'subscribed') {
        showDialog('Alerts turned on', 'You will be notified immediately whenever dispatch assigns you a ride.');
      } else if (next === 'denied') {
        showDialog('Notifications blocked', 'Enable notifications for app.brugride.be in your browser or phone settings.');
      } else if (next === 'ios-install-needed') {
        showDialog('Add to Home Screen first', 'On iPhone, tap Share → Add to Home Screen, then open BrugRide from your Home Screen.');
      }
    } catch (e: any) {
      showDialog("We couldn't turn on alerts", e.message);
    } finally {
      setEnablingPush(false);
    }
  };

  const activeRides = (rides ?? []).filter((r) => !['completed', 'cancelled'].includes(r.status));
  const recentRides = (rides ?? []).filter((r) => ['completed', 'cancelled'].includes(r.status)).slice(0, 8);

  const liveDriverLocation: DriverLocation | null = gps.lastLocation ?? profile?.location ?? null;

  const etaLabel = online
    ? gps.lastSentAt
      ? `LIVE GPS · Updated ${clock(gps.lastSentAt)}`
      : 'Starting live GPS...'
    : 'Offline · Live GPS paused';

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <ScreenHeader
        title="Driver"
        right={
          <TouchableOpacity
            onPress={() => load(true)}
            accessibilityLabel="Refresh driver rides"
            hitSlop={12}
            disabled={refreshing}
          >
            {refreshing
              ? <ActivityIndicator size="small" color={Colors.amber} />
              : <Ionicons name="refresh" size={22} color={c.text} />}
          </TouchableOpacity>
        }
      />

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={Colors.amber} />
        }
      >
        {/* Online / GPS status card */}
        <View style={[styles.gpsCard, { backgroundColor: c.card, borderColor: online ? '#15803d' : c.border }]}>
          <View style={styles.gpsTop}>
            <View style={[styles.statusDot, { backgroundColor: online && gps.streaming ? '#22c55e' : '#737373' }]} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.gpsTitle, { color: c.text }]}>
                {online ? 'Online · Sharing live location' : 'Offline · GPS paused'}
              </Text>
              {profile && (
                <Text style={[styles.gpsMeta, { color: c.textSecondary }]} numberOfLines={1}>
                  {[profile.vehicleColor, profile.vehicleMake, profile.vehicleModel, profile.licensePlate]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              )}
            </View>
            <TouchableOpacity
              onPress={() => setOnline((v) => !v)}
              style={[styles.toggleBtn, { backgroundColor: online ? '#15803d' : c.surface }]}
              accessibilityRole="switch"
              accessibilityState={{ checked: online }}
            >
              <Text style={[styles.toggleText, { color: online ? '#fff' : c.text }]}>
                {online ? 'ON' : 'OFF'}
              </Text>
            </TouchableOpacity>
          </View>
          {!!gps.error && (
            <View style={styles.gpsError}>
              <Ionicons name="warning" size={16} color="#991b1b" />
              <Text style={styles.gpsErrorText}>{gps.error}</Text>
            </View>
          )}
        </View>

        {/* Live map showing this taxi */}
        <LiveRideMap
          driverLocation={liveDriverLocation}
          etaLabel={etaLabel}
          isLive={online && !!liveDriverLocation}
          height={210}
        />

        {/* Web push alert setup */}
        {pushStatus === 'default' && (
          <View style={[styles.alertCard, { backgroundColor: Colors.amberLight, borderColor: Colors.amber }]}>
            <View style={styles.alertRow}>
              <Ionicons name="notifications" size={20} color="#b45309" />
              <Text style={[styles.alertText, { color: c.text }]}>
                <Text style={{ fontWeight: '800' }}>Enable ride assignment alerts </Text>
                so your phone notifies you immediately when dispatch assigns you a taxi order.
              </Text>
            </View>
            <ActionButton
              label={enablingPush ? 'Enabling...' : 'Turn on ride alerts'}
              variant="amber"
              onPress={handleEnablePush}
              style={{ borderRadius: 12, paddingVertical: 12 }}
            />
          </View>
        )}

        {!rides && !failed && <ActivityIndicator color={Colors.amber} style={{ marginTop: 24 }} />}
        {failed && !rides && (
          <View style={{ gap: 12, marginTop: 12 }}>
            <Text style={[styles.empty, { color: c.textSecondary }]}>
              {"We couldn't load your assigned rides."}
            </Text>
            <ActionButton label="Try again" variant="secondary" onPress={() => load(true)} style={{ borderRadius: 12 }} />
          </View>
        )}

        {rides && (
          <>
            <Text style={[styles.section, { color: c.text }]}>Your active rides ({activeRides.length})</Text>
            {activeRides.length === 0 && (
              <Text style={[styles.empty, { color: c.textSecondary }]}>
                No ride assigned right now. Stay online so customers see available BrugRide taxis on the map.
              </Text>
            )}
            {activeRides.map((ride) => (
              <DriverRideCard
                key={ride.id}
                ride={ride}
                onPress={() => navigation.navigate('DriverRide', { rideId: ride.id })}
              />
            ))}

            {recentRides.length > 0 && (
              <>
                <Text style={[styles.section, { color: c.text }]}>Recent rides</Text>
                {recentRides.map((ride) => (
                  <DriverRideCard
                    key={ride.id}
                    ride={ride}
                    onPress={() => navigation.navigate('DriverRide', { rideId: ride.id })}
                  />
                ))}
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function DriverRideCard({ ride, onPress }: { ride: DriverRide; onPress: () => void }) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const open = !['completed', 'cancelled'].includes(ride.status);

  return (
    <TouchableOpacity
      style={[
        styles.rideCard,
        {
          backgroundColor: open ? Colors.amberLight : c.card,
          borderColor: open ? Colors.amber : c.border,
          borderWidth: open ? 1.5 : 1,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.75}
      accessibilityRole="button"
    >
      <View style={styles.rideHead}>
        <Text style={[styles.customer, { color: c.text }]} numberOfLines={1}>{ride.customer.name}</Text>
        <Text style={[styles.time, { color: c.textSecondary }]}>{stamp(ride.createdAt)}</Text>
      </View>
      {!!ride.pickupAt && (
        <Text style={[styles.pickupAt, { color: c.text }]} numberOfLines={1}>Pickup {stamp(ride.pickupAt)}</Text>
      )}
      <Text style={[styles.address, { color: c.text }]} numberOfLines={1}>{ride.pickup.address}</Text>
      <Text style={[styles.address, { color: c.textSecondary }]} numberOfLines={1}>to {ride.dropoff.address}</Text>
      <View style={styles.rideFoot}>
        <StatusChip status={ride.status} />
        <View style={styles.rideFootRight}>
          {ride.fare > 0 && <Text style={[styles.fare, { color: c.text }]}>€{ride.fare.toFixed(0)}</Text>}
          <Ionicons name="chevron-forward" size={18} color={c.textSecondary} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, gap: 12, paddingBottom: 40 },
  gpsCard: { borderWidth: 1.5, borderRadius: 16, padding: 14, gap: 10 },
  gpsTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  statusDot: { width: 12, height: 12, borderRadius: 6 },
  gpsTitle: { fontSize: 15, fontWeight: '800' },
  gpsMeta: { fontSize: 13, marginTop: 2 },
  toggleBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 99 },
  toggleText: { fontSize: 13, fontWeight: '800', letterSpacing: 0.5 },
  gpsError: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fee2e2', borderRadius: 10, padding: 10 },
  gpsErrorText: { flex: 1, color: '#991b1b', fontSize: 13, lineHeight: 18 },
  alertCard: { borderWidth: 1.5, borderRadius: 16, padding: 14, gap: 10 },
  alertRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  alertText: { flex: 1, fontSize: 14, lineHeight: 20 },
  section: { fontSize: 18, fontWeight: '800', marginTop: 10 },
  empty: { fontSize: 14, lineHeight: 20 },
  rideCard: { padding: 14, borderRadius: 16, gap: 4 },
  rideHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  customer: { flex: 1, fontSize: 16, fontWeight: '700' },
  time: { fontSize: 13 },
  pickupAt: { fontSize: 15, fontWeight: '700' },
  address: { fontSize: 14 },
  rideFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 },
  rideFootRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  fare: { fontSize: 15, fontWeight: '800' },
});
