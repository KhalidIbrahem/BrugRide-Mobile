import { View, Text, StyleSheet, useColorScheme, ScrollView, TouchableOpacity, ActivityIndicator, Linking } from 'react-native';
import { useCallback, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { Colors } from '../../constants/theme';
import { vehicleName } from '../../constants/vehicles';
import { useDriverGps } from '../../hooks/useDriverGps';
import { api } from '../../services/api';
import { clock, shareText, stamp, whatsappNumber } from '../../services/share';
import { sanitizeDialNumber } from '../../utils/phone';
import type { DriverLocation, LiveRideState, OwnerRide, RideStatus } from '../../types';
import ScreenHeader from '../../components/ScreenHeader';
import ActionButton from '../../components/ActionButton';
import LiveRideMap from '../../components/LiveRideMap';
import { showDialog } from '../../components/Dialog';
import { StatusChip, carOf, driverFullName, useFocusPolling } from './ownerUi';

const hasCoords = (loc?: { latitude: number; longitude: number } | null) =>
  !!loc && Number.isFinite(loc.latitude) && Number.isFinite(loc.longitude) && (loc.latitude !== 0 || loc.longitude !== 0);

/** One ride for the owner: live map, GPS broadcast when driving, who the customer is, and next steps. */
export default function OwnerRideScreen({ navigation, route }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const rideId: string = route.params.rideId;
  const [live, setLive] = useState<LiveRideState<OwnerRide> | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sharingGps, setSharingGps] = useState(false);

  const load = useCallback(() => {
    api.owner.rideLive(rideId)
      .then((state) => {
        setLive(state);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, [rideId]);
  useFocusPolling(load, 3000);

  const ride = live?.ride ?? null;
  const open = !!ride && !['completed', 'cancelled'].includes(ride.status);
  const assignedDriver = ride?.driver ?? null;
  const gps = useDriverGps({
    enabled: open && sharingGps && !!assignedDriver,
    ownerDriverId: assignedDriver?.id,
  });

  if (!ride || !live) {
    return (
      <View style={[styles.container, { backgroundColor: c.background }]}>
        <ScreenHeader title="Ride" onBack={() => navigation.goBack()} />
        {failed
          ? <Text style={[styles.text, { color: c.textSecondary, padding: 24 }]}>{"We couldn't load this ride."}</Text>
          : <ActivityIndicator color={Colors.amber} style={{ marginTop: 40 }} />}
      </View>
    );
  }

  const { driver, customer } = ride;
  const canChangeDriver = ['searching', 'driver_assigned', 'driver_arriving'].includes(ride.status);
  const history = ride.driverHistory ?? [];
  const customerDial = sanitizeDialNumber(customer.phone);
  const customerWhatsApp = customer.phone ? whatsappNumber(customer.phone) : null;
  const driverDial = sanitizeDialNumber(driver?.phone);

  const driverLocation: DriverLocation | null = (sharingGps && gps.lastLocation) || live.driverLocation;

  const showMap = hasCoords(ride.pickup) || hasCoords(ride.dropoff) || !!driverLocation;
  const navTarget = ride.status === 'in_progress' ? ride.dropoff : ride.pickup;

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

  const mapEtaLabel = (() => {
    if (!open) return ride.status === 'completed' ? 'Ride completed' : 'Ride cancelled';
    if (!driver) return 'Waiting for driver assignment';
    if (live.etaMinutes != null && live.remainingKm != null) {
      const phase = ride.status === 'in_progress' ? 'to destination' : 'to pickup';
      return `${live.etaMinutes} min ${phase} · ${live.remainingKm} km · LIVE`;
    }
    if (driverLocation) return `${driver.firstName} live on map · LIVE`;
    return `${driver.firstName} assigned · waiting for live GPS`;
  })();

  const safeTrackUrl = (() => {
    if (typeof ride.trackUrl !== 'string') return '';
    try {
      const parsed = new URL(ride.trackUrl.trim());
      if (parsed.protocol === 'https:' || (__DEV__ && parsed.protocol === 'http:')) {
        return parsed.toString();
      }
    } catch {
      // ignore invalid URL
    }
    return '';
  })();

  const move = async (status: RideStatus, silent = false) => {
    if (busy) return;
    setBusy(true);
    try {
      const updated = await api.owner.setStatus(ride.id, status, silent);
      setLive((prev) => (prev ? { ...prev, ride: updated } : prev));
      load();
    } catch (e: any) {
      showDialog("That didn't work", e.message);
      load();
    } finally {
      setBusy(false);
    }
  };

  const confirmCancel = () => {
    if (ride.status === 'searching') {
      showDialog(
        'Cancel this ride?',
        'Choose whether to notify the customer, or cancel silently if this request is spam.',
        [
          { text: 'Keep ride', style: 'cancel' },
          { text: 'Cancel & notify customer', style: 'destructive', onPress: () => move('cancelled', false) },
          { text: 'Cancel as spam (silent)', style: 'destructive', onPress: () => move('cancelled', true) },
        ]
      );
      return;
    }
    showDialog('Cancel this ride?', 'The customer sees that BrugRide cancelled the ride.', [
      { text: 'Keep ride', style: 'cancel' },
      { text: 'Cancel ride', style: 'destructive', onPress: () => move('cancelled', false) },
    ]);
  };

  const confirmBanUser = () => {
    if (!ride.userId || busy) return;
    const targetUserId = ride.userId;
    showDialog(
      'Block this user?',
      `This will block ${customer.name} from booking rides and silently cancel their open ride requests.`,
      [
        { text: 'Keep active', style: 'cancel' },
        {
          text: 'Block user',
          style: 'destructive',
          onPress: async () => {
            setBusy(true);
            try {
              const res = await api.owner.banUser(targetUserId);
              showDialog(
                'User blocked',
                res.cancelledRides > 0
                  ? `This user is now blocked and ${res.cancelledRides} open ride${res.cancelledRides === 1 ? '' : 's'} were cancelled.`
                  : 'This user is now blocked from booking rides.'
              );
              load();
            } catch (e: any) {
              showDialog("We couldn't block this user", e.message);
            } finally {
              setBusy(false);
            }
          },
        },
      ]
    );
  };

  const driverMessage = driver
    ? `BrugRide: your driver is ${driverFullName(driver)}` +
      (carOf(driver) ? `, ${carOf(driver)}` : '') +
      (driver.licensePlate ? `, number plate ${driver.licensePlate}` : '') +
      (safeTrackUrl ? `. Follow your ride: ${safeTrackUrl}` : '')
    : '';

  const copyLink = async () => {
    if (!safeTrackUrl) {
      showDialog('Link unavailable', 'No tracking link is available for this ride yet.');
      return;
    }
    await Clipboard.setStringAsync(safeTrackUrl);
    showDialog('Link copied', 'Paste it in a message to the customer. It shows who is driving, the car and the number plate.');
  };

  const steps: { label: string; status: RideStatus }[] =
    ride.status === 'driver_assigned'
      ? [{ label: 'Driver is on the way', status: 'driver_arriving' }, { label: 'Customer picked up', status: 'in_progress' }]
      : ride.status === 'driver_arriving'
        ? [{ label: 'Customer picked up', status: 'in_progress' }]
        : ride.status === 'in_progress'
          ? [{ label: 'Ride completed', status: 'completed' }]
          : [];

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <ScreenHeader title="Ride" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content}>
        {showMap && (
          <LiveRideMap
            pickup={hasCoords(ride.pickup) ? ride.pickup : null}
            dropoff={hasCoords(ride.dropoff) ? ride.dropoff : null}
            driverLocation={driverLocation}
            tripRoute={live.tripRoute}
            activeRoute={live.activeRoute}
            etaLabel={mapEtaLabel}
            isLive={open && !!driverLocation}
            height={240}
          />
        )}

        {/* Owner live GPS share & turn-by-turn navigation when driving */}
        {open && driver && (
          <View style={styles.liveBar}>
            <TouchableOpacity
              style={[
                styles.gpsToggle,
                {
                  backgroundColor: sharingGps ? 'rgba(21,128,61,0.14)' : Colors.amberLight,
                  borderColor: sharingGps ? '#15803d' : Colors.amber,
                },
              ]}
              onPress={() => setSharingGps((v) => !v)}
              accessibilityRole="switch"
              accessibilityState={{ checked: sharingGps }}
            >
              <View style={[styles.liveDot, { backgroundColor: sharingGps && gps.streaming ? '#22c55e' : Colors.amber }]} />
              <Text style={[styles.gpsToggleText, { color: sharingGps ? '#15803d' : '#b45309' }]}>
                {sharingGps ? `Sharing live GPS (${driver.firstName})` : "I'm driving · Share live GPS"}
              </Text>
            </TouchableOpacity>

            <View style={styles.navRow}>
              <TouchableOpacity style={[styles.navBtn, { backgroundColor: c.card, borderColor: c.border }]} onPress={openGoogleMaps}>
                <Ionicons name="navigate" size={16} color={Colors.amber} />
                <Text style={[styles.navBtnText, { color: c.text }]}>Google Maps</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.navBtn, { backgroundColor: c.card, borderColor: c.border }]} onPress={openWaze}>
                <Ionicons name="compass" size={16} color="#38bdf8" />
                <Text style={[styles.navBtnText, { color: c.text }]}>Waze</Text>
              </TouchableOpacity>
            </View>

            {sharingGps && !!gps.error && (
              <View style={styles.gpsError}>
                <Ionicons name="warning" size={16} color="#991b1b" />
                <Text style={styles.gpsErrorText}>{gps.error}</Text>
              </View>
            )}
          </View>
        )}

        <View style={styles.headRow}>
          <StatusChip status={ride.status} />
          <Text style={[styles.text, { color: c.textSecondary }]}>
            {ride.source === 'phone' ? 'Booked by phone' : ride.source === 'web' ? 'Booked on the website' : 'Booked in the app'} · {stamp(ride.createdAt)}
          </Text>
        </View>

        {/* Customer */}
        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
          <Text style={[styles.label, { color: c.textSecondary }]}>Customer</Text>
          <Text style={[styles.strong, { color: c.text }]}>{customer.name}</Text>
          {!!customer.phone && (
            customerDial ? (
              <TouchableOpacity
                style={styles.linkRow}
                onPress={() => Linking.openURL(`tel:${customerDial}`).catch(() => {})}
              >
                <Ionicons name="call" size={16} color={Colors.amber} />
                <Text style={[styles.text, { color: c.text }]}>{customer.phone}</Text>
              </TouchableOpacity>
            ) : (
              <Text style={[styles.text, { color: c.textSecondary }]}>{customer.phone}</Text>
            )
          )}
          {!!customer.email && <Text style={[styles.text, { color: c.textSecondary }]}>{customer.email}</Text>}
          {ride.source === 'web' && !!ride.reference && (
            <Text style={[styles.text, { color: c.textSecondary }]}>Reference {ride.reference}</Text>
          )}
          {ride.source === 'app' && !!ride.userId && (
            <TouchableOpacity
              onPress={confirmBanUser}
              style={styles.blockRow}
              accessibilityRole="button"
              disabled={busy}
            >
              <Ionicons name="ban-outline" size={15} color="#dc2626" />
              <Text style={styles.blockText}>Block this user</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Trip */}
        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
          {!!ride.pickupAt && (
            <>
              <Text style={[styles.label, { color: c.textSecondary }]}>Pickup time</Text>
              <Text style={[styles.strong, { color: c.text }]}>{stamp(ride.pickupAt)}</Text>
            </>
          )}
          <Text style={[styles.label, { color: c.textSecondary }]}>From</Text>
          <Text style={[styles.text, { color: c.text }]}>{ride.pickup.address}</Text>
          <Text style={[styles.label, { color: c.textSecondary }]}>To</Text>
          <Text style={[styles.text, { color: c.text }]}>{ride.dropoff.address}</Text>
          <Text style={[styles.text, { color: c.textSecondary }]}>
            {vehicleName(ride.vehicleType)}
            {ride.fare > 0
              ? ` · €${ride.fare.toFixed(0)}${ride.fixedRoute ? ' fixed rate' : ride.source === 'web' ? ' estimate shown on the website' : ''}`
              : ride.source === 'web' ? ' · no price shown on the website' : ' · price agreed by phone'}
            {ride.distance > 0 ? ` · ${ride.distance} km` : ''}
          </Text>
          {!!ride.note && <Text style={[styles.text, { color: c.text }]}>Note: {ride.note}</Text>}
          {ride.status === 'cancelled' && !!ride.cancelReason && (
            <Text style={[styles.text, { color: '#b91c1c' }]}>{ride.cancelReason}</Text>
          )}
          {!!ride.rating && <Text style={[styles.text, { color: c.text }]}>Customer rating: {ride.rating} out of 5</Text>}
        </View>

        {/* Driver */}
        <View style={[styles.card, { backgroundColor: c.card, borderColor: driver ? c.border : Colors.amber }]}>
          <Text style={[styles.label, { color: c.textSecondary }]}>Driver</Text>
          {driver ? (
            <>
              <Text style={[styles.strong, { color: c.text }]}>{driverFullName(driver)}</Text>
              <Text style={[styles.text, { color: c.textSecondary }]}>
                {[carOf(driver), driver.licensePlate].filter(Boolean).join(' · ') || 'Car and number plate not added yet'}
              </Text>
              {driverDial ? (
                <TouchableOpacity
                  style={styles.linkRow}
                  onPress={() => Linking.openURL(`tel:${driverDial}`).catch(() => {})}
                >
                  <Ionicons name="call" size={16} color={Colors.amber} />
                  <Text style={[styles.text, { color: c.text }]}>{driver.phone}</Text>
                </TouchableOpacity>
              ) : (
                <Text style={[styles.text, { color: c.textSecondary }]}>{driver.phone}</Text>
              )}
            </>
          ) : (
            <Text style={[styles.text, { color: c.text }]}>
              {open ? 'No driver yet. The customer is waiting to see who is coming.' : 'No driver was chosen.'}
            </Text>
          )}
          {canChangeDriver && (
            <ActionButton
              label={driver ? 'Give this ride to another driver' : 'Choose the driver'}
              variant={driver ? 'secondary' : 'amber'}
              onPress={() => navigation.navigate('AssignDriver', { rideId: ride.id, currentDriverId: driver?.id })}
              style={{ borderRadius: 12, marginTop: 6 }}
            />
          )}
          {history.length > 1 && (
            <View style={{ marginTop: 6, gap: 2 }}>
              <Text style={[styles.label, { color: c.textSecondary }]}>Drivers on this ride, shown to the customer</Text>
              {history.map((h, i) => (
                <Text key={i} style={[styles.text, { color: c.textSecondary }]}>
                  {clock(h.at)} · {h.driverName}{h.licensePlate ? ` · ${h.licensePlate}` : ''}
                </Text>
              ))}
            </View>
          )}
        </View>

        {/* Tell the customer */}
        {driver && open && (
          <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
            <Text style={[styles.label, { color: c.textSecondary }]}>Tell the customer who is coming</Text>
            <Text style={[styles.text, { color: c.textSecondary }]}>
              {customer.email
                ? 'The customer already got this by email. You can also send it yourself:'
                : 'Send the customer a link that shows the driver, the car and the number plate:'}
            </Text>
            <View style={styles.sendRow}>
              {!!customerWhatsApp && (
                <ActionButton
                  label="WhatsApp"
                  variant="secondary"
                  onPress={() =>
                    Linking.openURL(`https://wa.me/${customerWhatsApp}?text=${encodeURIComponent(driverMessage)}`).catch(() => {})
                  }
                  style={styles.sendBtn}
                />
              )}
              {!!customerDial && (
                <ActionButton
                  label="SMS"
                  variant="secondary"
                  onPress={() =>
                    Linking.openURL(`sms:${customerDial}?&body=${encodeURIComponent(driverMessage)}`).catch(() => {})
                  }
                  style={styles.sendBtn}
                />
              )}
              {!!safeTrackUrl && (
                <ActionButton label="Copy link" variant="secondary" onPress={copyLink} style={styles.sendBtn} />
              )}
              <ActionButton
                label="Share"
                variant="secondary"
                onPress={() => shareText(driverMessage, 'The message is copied. Paste it in a message to the customer.')}
                style={styles.sendBtn}
              />
            </View>
          </View>
        )}

        {/* Next step */}
        {steps.map((step) => (
          <ActionButton
            key={step.status}
            label={step.label}
            variant={step === steps[steps.length - 1] ? 'amber' : 'secondary'}
            onPress={() => move(step.status)}
            style={{ borderRadius: 14 }}
          />
        ))}
        {canChangeDriver && (
          <TouchableOpacity onPress={confirmCancel} style={styles.cancel} accessibilityRole="button">
            <Text style={styles.cancelText}>Cancel this ride</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, gap: 12, paddingBottom: 40 },
  liveBar: { gap: 8 },
  gpsToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  liveDot: { width: 9, height: 9, borderRadius: 5 },
  gpsToggleText: { fontSize: 14, fontWeight: '800' },
  navRow: { flexDirection: 'row', gap: 8 },
  navBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
  },
  navBtnText: { fontSize: 13, fontWeight: '700' },
  gpsError: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fee2e2', borderRadius: 10, padding: 10 },
  gpsErrorText: { flex: 1, color: '#991b1b', fontSize: 13, lineHeight: 18 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  card: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 6 },
  label: { fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  strong: { fontSize: 19, fontWeight: '800' },
  text: { fontSize: 15, lineHeight: 21 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  sendRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  sendBtn: { borderRadius: 12, paddingVertical: 12, paddingHorizontal: 16 },
  cancel: { alignItems: 'center', padding: 14 },
  cancelText: { color: '#dc2626', fontSize: 15, fontWeight: '600' },
  blockRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 8, alignSelf: 'flex-start' },
  blockText: { color: '#dc2626', fontSize: 13, fontWeight: '600' },
});
