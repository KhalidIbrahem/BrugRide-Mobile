import {
  View,
  Text,
  StyleSheet,
  useColorScheme,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { Colors, TOP_INSET } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { isActiveRide, useRide } from '../context/RideContext';
import { getCurrentLocation, reverseGeocode } from '../services/location';
import { api } from '../services/api';
import { isInExtendedZone } from '../utils/geofence';
import type { Location, NearbyDriver, SavedPlace } from '../types';
import LiveRideMap from '../components/LiveRideMap';

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
};

/** Where the customer is now, with its address, or null when unavailable or outside BrugRide's service area. */
async function findPickup(): Promise<{ location: Location | null; outsideArea: boolean }> {
  const coords = await getCurrentLocation();
  if (!coords) return { location: null, outsideArea: false };
  if (!isInExtendedZone(coords.latitude, coords.longitude)) {
    return { location: null, outsideArea: true };
  }
  return { location: { ...coords, address: await reverseGeocode(coords) }, outsideArea: false };
}

export default function HomeScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const { user } = useAuth();
  const { pickup, setPickup, setDropoff, currentRide } = useRide();
  const [locating, setLocating] = useState(true);
  const [outsideArea, setOutsideArea] = useState(false);
  const [places, setPlaces] = useState<SavedPlace[]>([]);
  const [nearbyDrivers, setNearbyDrivers] = useState<NearbyDriver[]>([]);

  useEffect(() => {
    let cancelled = false;
    findPickup().then((found) => {
      if (cancelled) return;
      setOutsideArea(found.outsideArea);
      if (found.location) setPickup(found.location);
      setLocating(false);
    });
    return () => {
      cancelled = true;
    };
  }, [setPickup]);

  const locateAgain = async () => {
    setLocating(true);
    const found = await findPickup();
    setOutsideArea(found.outsideArea);
    if (found.location) setPickup(found.location);
    else if (found.outsideArea) setPickup(null);
    setLocating(false);
  };

  useFocusEffect(useCallback(() => {
    let cancelled = false;
    api.places.list().then((list) => {
      if (!cancelled) setPlaces(list);
    }).catch(() => {});

    const fetchNearby = () => {
      api.geo.nearbyDrivers()
        .then((list) => {
          if (!cancelled) setNearbyDrivers(list);
        })
        .catch(() => {});
    };
    fetchNearby();
    const timer = setInterval(fetchNearby, 20_000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []));

  const activeRide = isActiveRide(currentRide) ? currentRide : null;

  // Home and Work go straight to the price when the place is saved, otherwise to where it can be added
  const goToSaved = (icon: SavedPlace['icon']) => {
    const place = places.find((p) => p.icon === icon);
    if (!place) {
      navigation.navigate('SavedPlaces');
      return;
    }
    setDropoff({ ...place.location, name: place.name });
    navigation.navigate(pickup ? 'SelectVehicle' : 'SelectDestination');
  };

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: c.border }]}>
        <View>
          <Text style={[styles.greeting, { color: c.textSecondary }]}>
            {greeting()}{user?.firstName ? `, ${user.firstName}` : ''}
          </Text>
          <Text style={[styles.headerTitle, { color: c.text }]}>
            Brug<Text style={{ color: Colors.amber }}>Ride</Text>
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.profileBtn, { backgroundColor: c.surface }]}
          onPress={() => navigation.navigate('ProfileTab')}
          accessibilityLabel="Account"
        >
          <Ionicons name="person" size={20} color={c.text} />
        </TouchableOpacity>
      </View>

      {/* Live Uber-style Bruges map */}
      <View style={styles.mapArea}>
        <LiveRideMap
          fill
          pickup={pickup}
          nearbyDrivers={nearbyDrivers}
          isLive={nearbyDrivers.length > 0}
          etaLabel={
            nearbyDrivers.length > 0
              ? `${nearbyDrivers.length} BrugRide ${nearbyDrivers.length === 1 ? 'taxi' : 'taxis'} online · Bruges 24/7`
              : 'Bruges 24/7 · You always see your driver'
          }
        />
      </View>

      {/* Bottom card */}
      <View style={[styles.bottomCard, { backgroundColor: c.card, borderColor: c.border }]}>
        {activeRide ? (
          <TouchableOpacity
            style={[styles.activeRide, { borderColor: Colors.amber, backgroundColor: Colors.amberLight }]}
            onPress={() => navigation.navigate('RideTracking')}
            activeOpacity={0.7}
          >
            <Ionicons name="car" size={24} color={Colors.amber} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.activeTitle, { color: c.text }]}>
                {activeRide.status === 'searching' ? 'Your ride is being confirmed' : 'You have a ride in progress'}
              </Text>
              <Text style={{ color: c.textSecondary, fontSize: 14 }} numberOfLines={1}>
                To {activeRide.dropoff.address}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={c.textSecondary} />
          </TouchableOpacity>
        ) : (
          <>
            {/* Pickup */}
            <View style={styles.locationRow}>
              <View style={[styles.locationDot, { backgroundColor: Colors.amber }]} />
              <View style={styles.locationTextContainer}>
                <Text style={[styles.locationLabel, { color: c.textSecondary }]}>Pickup</Text>
                <Text style={[styles.locationAddress, { color: c.text }]} numberOfLines={1}>
                  {locating
                    ? 'Finding your location...'
                    : pickup?.address || (outsideArea
                      ? 'Outside Bruges area — enter a pickup address in Belgium'
                      : "We couldn't find your location")}
                </Text>
              </View>
              {locating ? (
                <ActivityIndicator color={Colors.amber} />
              ) : (
                <TouchableOpacity onPress={locateAgain} accessibilityLabel="Use my current location" hitSlop={12}>
                  <Ionicons name="locate" size={22} color={Colors.amber} />
                </TouchableOpacity>
              )}
            </View>

            {/* Where to? */}
            <TouchableOpacity
              style={[styles.whereToButton, { backgroundColor: c.surface }]}
              onPress={() => {
                // A new search starts without the destination of an earlier one
                setDropoff(null);
                navigation.navigate('SelectDestination');
              }}
              activeOpacity={0.7}
            >
              <Ionicons name="search" size={20} color={c.textSecondary} />
              <Text style={[styles.whereToText, { color: c.textSecondary }]}>
                {pickup || locating ? 'Where to?' : 'Enter your pickup address'}
              </Text>
            </TouchableOpacity>

            {/* Shortcuts */}
            <View style={styles.quickRow}>
              <QuickButton icon="home" label="Home" colors={c} onPress={() => goToSaved('home')} />
              <QuickButton icon="briefcase" label="Work" colors={c} onPress={() => goToSaved('briefcase')} />
              <QuickButton icon="bookmark" label="Saved" colors={c} onPress={() => navigation.navigate('SavedPlaces')} />
              <QuickButton icon="pricetag" label="Rates" colors={c} onPress={() => navigation.navigate('Rates')} />
            </View>
          </>
        )}
      </View>
    </View>
  );
}

function QuickButton({ icon, label, colors: c, onPress }: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  colors: typeof Colors.light;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.quickBtn} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.quickIcon, { backgroundColor: c.surface }]}>
        <Ionicons name={icon} size={18} color={Colors.amber} />
      </View>
      <Text style={[styles.quickLabel, { color: c.textSecondary }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: TOP_INSET,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  greeting: { fontSize: 14, marginBottom: 2 },
  headerTitle: { fontSize: 24, fontWeight: '900', letterSpacing: -1 },
  profileBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapArea: {
    flex: 1,
    minHeight: 190,
    backgroundColor: '#090A0D',
  },
  bottomCard: {
    padding: 24,
    borderTopWidth: 1,
    gap: 16,
  },
  activeRide: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 16,
    borderWidth: 2,
  },
  activeTitle: { fontSize: 16, fontWeight: '700', marginBottom: 2 },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  locationDot: { width: 10, height: 10, borderRadius: 5 },
  locationTextContainer: { flex: 1 },
  locationLabel: { fontSize: 12, marginBottom: 2 },
  locationAddress: { fontSize: 15, fontWeight: '600' },
  whereToButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 16,
  },
  whereToText: { fontSize: 17, fontWeight: '600' },
  quickRow: { flexDirection: 'row', justifyContent: 'space-between' },
  quickBtn: { alignItems: 'center', gap: 6 },
  quickIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: { fontSize: 12, fontWeight: '500' },
});
