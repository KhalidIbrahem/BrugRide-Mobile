import {
  View,
  Text,
  StyleSheet,
  useColorScheme,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import { mock } from '../../services/mock';
import type { Ride } from '../../types';

export default function RideHistoryScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    mock.rides.history().then(res => {
      setRides(res.rides);
      setLoading(false);
    });
  }, []);

  const formatDate = (d: string) => {
    const date = new Date(d);
    return date.toLocaleDateString('en-BE', { day: 'numeric', month: 'short', year: 'numeric' });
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
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={c.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: c.text }]}>Ride History</Text>
        <View style={{ width: 24 }} />
      </View>

      {rides.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="car-outline" size={64} color={c.border} />
          <Text style={[styles.emptyTitle, { color: c.text }]}>No rides yet</Text>
          <Text style={[styles.emptyText, { color: c.textSecondary }]}>
            Your completed rides will appear here
          </Text>
        </View>
      ) : (
        <FlatList
          data={rides}
          keyExtractor={item => item.id}
          contentContainerStyle={{ padding: 20 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.rideCard, { backgroundColor: c.card, borderColor: c.border }]}
              activeOpacity={0.7}
            >
              <View style={styles.rideHeader}>
                <Text style={[styles.rideDate, { color: c.textSecondary }]}>
                  {formatDate(item.createdAt)}
                </Text>
                <Text style={[styles.rideFare, { color: c.text }]}>
                  €{item.fare.toFixed(2)}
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
                <Text style={[styles.rideInfo, { color: c.textSecondary }]}>
                  {item.distance} km · {item.duration} min
                </Text>
                {item.rating && (
                  <View style={styles.ratingBadge}>
                    <Ionicons name="star" size={12} color={Colors.amber} />
                    <Text style={styles.ratingText}>{item.rating}</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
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
    paddingTop: 60,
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
