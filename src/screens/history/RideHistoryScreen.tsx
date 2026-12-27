import {
  View,
  Text,
  StyleSheet,
  useColorScheme,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, TOP_INSET } from '../../constants/theme';
import { api } from '../../services/api';
import type { Ride } from '../../types';

export default function RideHistoryScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);

  const [failed, setFailed] = useState(false);

  useFocusEffect(useCallback(() => {
    api.rides.history()
      .then((res) => {
        setRides(res.rides);
        setFailed(false);
      })
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, []));

  // This screen is also the Activity tab, where there is nothing to go back to
  const isTab = navigation.getState().type === 'tab';

  const formatDate = (d: string) => {
    const date = new Date(d);
    return date.toLocaleDateString('en-BE', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Brussels' });
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: c.background, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.amber} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <View style={[styles.header, { borderBottomColor: c.border }]}>
        {isTab ? <View style={{ width: 24 }} /> : (
          <TouchableOpacity onPress={() => navigation.goBack()} accessibilityLabel="Back">
            <Ionicons name="arrow-back" size={24} color={c.text} />
          </TouchableOpacity>
        )}
        <Text style={[styles.headerTitle, { color: c.text }]}>Your rides</Text>
        <View style={{ width: 24 }} />
      </View>

      {rides.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="car-outline" size={64} color={c.border} />
          <Text style={[styles.emptyTitle, { color: c.text }]}>{failed ? "We couldn't load your rides" : 'No rides yet'}</Text>
          <Text style={[styles.emptyText, { color: c.textSecondary }]}>
            {failed ? 'Check your connection and open this page again.' : 'Your rides will appear here'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={rides}
          keyExtractor={item => item.id}
          contentContainerStyle={{ padding: 20 }}
          renderItem={({ item }) => (
            <View style={[styles.rideCard, { backgroundColor: c.card, borderColor: c.border }]}>
              <View style={styles.rideHeader}>
                <Text style={[styles.rideDate, { color: c.textSecondary }]}>
                  {formatDate(item.createdAt)}{item.status === 'cancelled' ? ' · Cancelled' : item.status !== 'completed' ? ' · In progress' : ''}
                </Text>
                <Text style={[styles.rideFare, { color: c.text }]}>
                  €{item.fare.toFixed(0)}
                </Text>
              </View>
              <View style={styles.rideRoute}>
                <View style={styles.routeRow}>
                  <View style={[styles.dot, { backgroundColor: Colors.amber }]} />
                  <Text style={[styles.routeAddr, { color: c.text }]} numberOfLines={1}>
                    {item.pickup.address}
                  </Text>
                </View>
                <View style={styles.routeRow}>
                  <View style={[styles.dot, { backgroundColor: '#ef4444' }]} />
                  <Text style={[styles.routeAddr, { color: c.text }]} numberOfLines={1}>
                    {item.dropoff.address}
                  </Text>
                </View>
              </View>
              <View style={styles.rideFooter}>
                <Text style={[styles.rideInfo, { color: c.textSecondary, flex: 1 }]} numberOfLines={2}>
                  {item.distance} km · {item.duration} min
                  {item.driver
                    ? ` · Driver: ${`${item.driver.firstName} ${item.driver.lastName}`.trim()}${item.driver.licensePlate ? ` (${item.driver.licensePlate})` : ''}`
                    : ''}
                </Text>
                {item.rating && (
                  <View style={styles.ratingBadge}>
                    <Ionicons name="star" size={12} color={Colors.amber} />
                    <Text style={styles.ratingText}>{item.rating}</Text>
                  </View>
                )}
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: TOP_INSET,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  emptyTitle: { fontSize: 20, fontWeight: '700' },
  emptyText: { fontSize: 15 },
  rideCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  rideHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  rideDate: { fontSize: 13 },
  rideFare: { fontSize: 17, fontWeight: '700' },
  rideRoute: { gap: 8, marginBottom: 12 },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  routeAddr: { flex: 1, fontSize: 14 },
  rideFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rideInfo: { fontSize: 13 },
  ratingBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ratingText: { fontSize: 13, color: Colors.amber, fontWeight: '600' },
});
