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
import { StatusBar } from 'expo-status-bar';
import { Colors } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useRide } from '../context/RideContext';
import { getCurrentLocation, reverseGeocode } from '../services/location';

export default function HomeScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const { user } = useAuth();
  const { setPickup, currentRide } = useRide();
  const [loadingLocation, setLoadingLocation] = useState(true);
  const [currentAddress, setCurrentAddress] = useState('Locating...');

  useEffect(() => {
    (async () => {
      const coords = await getCurrentLocation();
      const address = await reverseGeocode(coords);
      setCurrentAddress(address);
      setPickup({ ...coords, address });
      setLoadingLocation(false);
    })();
  }, []);

  useEffect(() => {
    if (currentRide && currentRide.status !== 'completed' && currentRide.status !== 'cancelled') {
      navigation.navigate('RideTracking');
    }
  }, [currentRide]);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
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
        >
          <Ionicons name="person" size={20} color={c.text} />
        </TouchableOpacity>
      </View>

      {/* Map placeholder */}
      <View style={[styles.mapArea, { backgroundColor: c.surface }]}>
        <Ionicons name="map" size={80} color={c.border} />
        <Text style={[styles.mapText, { color: c.textSecondary }]}>
          {loadingLocation ? 'Getting your location...' : 'Map View'}
        </Text>
        {loadingLocation && <ActivityIndicator color={Colors.amber} style={{ marginTop: 12 }} />}
      </View>

      {/* Bottom card */}
      <View style={[styles.bottomCard, { backgroundColor: c.card, borderColor: c.border }]}>
        {/* Current location */}
        <View style={styles.locationRow}>
          <View style={[styles.locationDot, { backgroundColor: Colors.amber }]} />
          <View style={styles.locationTextContainer}>
            <Text style={[styles.locationLabel, { color: c.textSecondary }]}>Your location</Text>
            <Text style={[styles.locationAddress, { color: c.text }]} numberOfLines={1}>
              {currentAddress}
            </Text>
          </View>
        </View>

        {/* Where to? */}
        <TouchableOpacity
          style={[styles.whereToButton, { backgroundColor: c.surface }]}
          onPress={() => navigation.navigate('SelectDestination')}
          activeOpacity={0.7}
        >
          <Ionicons name="search" size={20} color={c.textSecondary} />
          <Text style={[styles.whereToText, { color: c.textSecondary }]}>Where to?</Text>
        </TouchableOpacity>

        {/* Quick destinations */}
        <View style={styles.quickRow}>
          <QuickButton icon="home" label="Home" colors={c} onPress={() => navigation.navigate('SelectDestination')} />
          <QuickButton icon="briefcase" label="Work" colors={c} onPress={() => navigation.navigate('SelectDestination')} />
          <QuickButton icon="airplane" label="Airport" colors={c} onPress={() => navigation.navigate('SelectDestination')} />
          <QuickButton icon="time" label="Recent" colors={c} onPress={() => navigation.navigate('RideHistory')} />
        </View>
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
    paddingTop: 60,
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapText: { fontSize: 16, marginTop: 12 },
  bottomCard: {
    padding: 24,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    gap: 16,
  },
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
