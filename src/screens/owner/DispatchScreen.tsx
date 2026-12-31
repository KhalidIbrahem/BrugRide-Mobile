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
import { api } from '../../services/api';
import { clock } from '../../services/share';
import type { OwnerDriver, OwnerRide } from '../../types';
import ScreenHeader from '../../components/ScreenHeader';
import ActionButton from '../../components/ActionButton';
import { showDialog } from '../../components/Dialog';
import { RideCard, useFocusPolling } from './ownerUi';

type Board = { open: OwnerRide[]; recent: OwnerRide[]; drivers: OwnerDriver[] };
type WhatsAppStatus = { configured: boolean; provider: 'meta' | 'twilio' | null; recipientCount: number };

/** The owner's overview: who still needs a driver, what is under way, what is done. */
export default function DispatchScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const { pushStatus, enablePush, refreshPushStatus, refreshSummary } = useDispatchAlert();

  const [board, setBoard] = useState<Board | null>(null);
  const [waStatus, setWaStatus] = useState<WhatsAppStatus | null>(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [enablingPush, setEnablingPush] = useState(false);
  const [testingPush, setTestingPush] = useState(false);
  const [testingWa, setTestingWa] = useState(false);
  const inFlightRef = useRef(false);

  const load = useCallback(async (manual = false) => {
    if (inFlightRef.current && !manual) return;
    inFlightRef.current = true;
    if (manual) setRefreshing(true);

    try {
      // Use allSettled so a glitch in "recent" or "drivers" never blocks live waiting rides
      const [openRes, recentRes, driversRes, waRes] = await Promise.allSettled([
        api.owner.rides('open'),
        api.owner.rides('recent'),
        api.owner.drivers(),
        api.owner.whatsappStatus(),
      ]);

      if (waRes.status === 'fulfilled') setWaStatus(waRes.value);

      const openOk = openRes.status === 'fulfilled';
      const anyOk = openOk || recentRes.status === 'fulfilled' || driversRes.status === 'fulfilled';

      if (anyOk) {
        setBoard((prev) => ({
          open: openOk ? openRes.value.rides : (prev?.open ?? []),
          recent: recentRes.status === 'fulfilled' ? recentRes.value.rides.slice(0, 10) : (prev?.recent ?? []),
          drivers: driversRes.status === 'fulfilled' ? driversRes.value : (prev?.drivers ?? []),
        }));
      }

      if (openOk) {
        setFailed(false);
        setLastUpdated(new Date().toISOString());
        refreshSummary().catch(() => {});
      } else {
        setFailed(true);
      }
    } finally {
      inFlightRef.current = false;
      if (manual) setRefreshing(false);
    }
  }, [refreshSummary]);

  const pollLoad = useCallback(() => {
    load(false);
    refreshPushStatus().catch(() => {});
  }, [load, refreshPushStatus]);

  useFocusPolling(pollLoad);

  const handleEnablePush = async () => {
    if (enablingPush) return;
    setEnablingPush(true);
    try {
      const next = await enablePush();
      if (next === 'subscribed') {
        showDialog('Alerts turned on', 'Your phone will now notify you immediately when a new ride arrives, even when locked.');
      } else if (next === 'denied') {
        showDialog('Notifications blocked', 'Allow notifications for app.brugride.be in your phone or browser settings.');
      } else if (next === 'ios-install-needed') {
        showDialog('Add to Home Screen first', 'On iPhone, tap Share → Add to Home Screen, then open BrugRide from your Home Screen to enable alerts.');
      }
    } catch (e: any) {
      showDialog("We couldn't turn on alerts", e.message);
    } finally {
      setEnablingPush(false);
    }
  };

  const handleTestPush = async () => {
    if (testingPush) return;
    setTestingPush(true);
    try {
      const res = await api.push.test();
      if (res.sent > 0) {
        showDialog('Test alert sent', 'You should see a BrugRide notification on your phone right now.');
      } else {
        showDialog('No active alert device found', 'Tap "Turn on new-ride alerts" again to re-register this phone.');
        refreshPushStatus().catch(() => {});
      }
    } catch (e: any) {
      showDialog('Test failed', e.message);
    } finally {
      setTestingPush(false);
    }
  };

  const handleTestWhatsApp = async () => {
    if (testingWa) return;
    setTestingWa(true);
    try {
      const res = await api.owner.whatsappTest();
      if (res.sent > 0) {
        showDialog('Test WhatsApp sent', `Delivered via ${res.provider} to ${res.sent} WhatsApp recipient${res.sent === 1 ? '' : 's'}. Check WhatsApp now!`);
      } else {
        showDialog('WhatsApp test did not deliver', 'Check your WhatsApp credentials and WHATSAPP_OWNER_TO in Render.');
      }
    } catch (e: any) {
      showDialog('WhatsApp test failed', e.message);
    } finally {
      setTestingWa(false);
    }
  };

  const waiting = board?.open.filter((r) => r.status === 'searching') ?? [];
  const active = board?.open.filter((r) => r.status !== 'searching') ?? [];
  const activeDrivers = board?.drivers.filter((d) => d.isActive) ?? [];
  // Customers recognise their taxi by the number plate, so a driver without one needs attention
  const incomplete = activeDrivers.find((d) => !d.licensePlate);
  const openRide = (ride: OwnerRide) => navigation.navigate('OwnerRide', { rideId: ride.id });

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <ScreenHeader
        title="Dispatch"
        right={
          <TouchableOpacity
            onPress={() => load(true)}
            accessibilityLabel="Refresh dispatch"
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

        {/* Push notification status & setup */}
        {pushStatus === 'default' && (
          <View style={[styles.alertCard, { backgroundColor: Colors.amberLight, borderColor: Colors.amber }]}>
            <View style={styles.alertRow}>
              <Ionicons name="notifications" size={20} color="#b45309" />
              <Text style={[styles.alertText, { color: c.text }]}>
                <Text style={{ fontWeight: '800' }}>Turn on new-ride alerts </Text>
                so your phone rings and notifies you even when locked or in another app.
              </Text>
            </View>
            <ActionButton
              label={enablingPush ? 'Enabling...' : 'Turn on new-ride alerts'}
              variant="amber"
              onPress={handleEnablePush}
              style={{ borderRadius: 12, paddingVertical: 12 }}
            />
          </View>
        )}

        {pushStatus === 'ios-install-needed' && (
          <View style={styles.warning}>
            <Ionicons name="phone-portrait-outline" size={20} color="#78350f" />
            <Text style={styles.warningText}>
              <Text style={{ fontWeight: '700' }}>For iPhone lock-screen alerts: </Text>
              tap Share → Add to Home Screen in Safari, then open BrugRide from your Home Screen.
            </Text>
          </View>
        )}

        {pushStatus === 'denied' && (
          <View style={styles.errorBanner}>
            <Ionicons name="notifications-off" size={20} color="#991b1b" />
            <Text style={styles.errorText}>
              <Text style={{ fontWeight: '700' }}>Alerts are blocked. </Text>
              Enable notifications for app.brugride.be in your phone settings so you never miss an order.
            </Text>
          </View>
        )}

        {pushStatus === 'subscribed' && (
          <View style={[styles.okBanner, { backgroundColor: c.card, borderColor: c.border }]}>
            <Ionicons name="notifications-circle" size={20} color="#15803d" />
            <Text style={[styles.okText, { color: c.text }]}>Lock-screen ride alerts ON</Text>
            <TouchableOpacity onPress={handleTestPush} disabled={testingPush} style={styles.testBtn}>
              <Text style={styles.testBtnText}>{testingPush ? 'Sending...' : 'Test'}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* WhatsApp order alerts status */}
        {waStatus?.configured ? (
          <View style={[styles.okBanner, { backgroundColor: c.card, borderColor: c.border }]}>
            <Ionicons name="logo-whatsapp" size={20} color="#22c55e" />
            <Text style={[styles.okText, { color: c.text }]} numberOfLines={1}>
              WhatsApp alerts ON ({waStatus.provider}) · {waStatus.recipientCount} {waStatus.recipientCount === 1 ? 'number' : 'numbers'}
            </Text>
            <TouchableOpacity onPress={handleTestWhatsApp} disabled={testingWa} style={styles.testBtn}>
              <Text style={styles.testBtnText}>{testingWa ? 'Sending...' : 'Test'}</Text>
            </TouchableOpacity>
          </View>
        ) : waStatus && !waStatus.configured ? (
          <View style={[styles.okBanner, { backgroundColor: c.card, borderColor: c.border }]}>
            <Ionicons name="logo-whatsapp" size={20} color={c.textSecondary} />
            <Text style={[styles.waPendingText, { color: c.textSecondary }]}>
              WhatsApp alerts ready — add Meta or Twilio keys + WHATSAPP_OWNER_TO in Render
            </Text>
          </View>
        ) : null}

        {/* Visible stale/connection error even after initial load */}
        {failed && board && (
          <TouchableOpacity style={styles.errorBanner} onPress={() => load(true)} accessibilityRole="button">
            <Ionicons name="cloud-offline" size={20} color="#991b1b" />
            <Text style={styles.errorText}>
              <Text style={{ fontWeight: '700' }}>Could not refresh rides. </Text>
              {lastUpdated ? `Showing update from ${clock(lastUpdated)}. ` : ''}Tap to retry.
            </Text>
          </TouchableOpacity>
        )}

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
          <View style={{ gap: 12, marginTop: 12 }}>
            <Text style={[styles.empty, { color: c.textSecondary }]}>
              {"We couldn't load the rides. Check your connection."}
            </Text>
            <ActionButton label="Try again" variant="secondary" onPress={() => load(true)} style={{ borderRadius: 12 }} />
          </View>
        )}

        {board && (
          <>
            <View style={styles.sectionRow}>
              <Text style={[styles.section, { color: c.text }]}>Needs a driver ({waiting.length})</Text>
              {lastUpdated && (
                <Text style={[styles.updated, { color: c.textSecondary }]}>Updated {clock(lastUpdated)}</Text>
              )}
            </View>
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
  alertCard: { borderWidth: 1.5, borderRadius: 16, padding: 14, gap: 10 },
  alertRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  alertText: { flex: 1, fontSize: 14, lineHeight: 20 },
  okBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  okText: { flex: 1, fontSize: 14, fontWeight: '600' },
  waPendingText: { flex: 1, fontSize: 13, lineHeight: 18 },
  testBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
  },
  testBtnText: { color: '#b45309', fontSize: 13, fontWeight: '700' },
  warning: { flexDirection: 'row', gap: 10, backgroundColor: '#fef3c7', borderRadius: 14, padding: 14 },
  warningText: { flex: 1, color: '#78350f', fontSize: 14, lineHeight: 20 },
  errorBanner: { flexDirection: 'row', gap: 10, backgroundColor: '#fee2e2', borderRadius: 14, padding: 14 },
  errorText: { flex: 1, color: '#991b1b', fontSize: 14, lineHeight: 20 },
  sectionRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 14 },
  section: { fontSize: 18, fontWeight: '800', marginTop: 14 },
  updated: { fontSize: 12 },
  empty: { fontSize: 14, lineHeight: 20 },
});
