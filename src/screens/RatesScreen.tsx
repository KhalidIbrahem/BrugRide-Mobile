import { View, Text, StyleSheet, useColorScheme, TouchableOpacity, ScrollView, ActivityIndicator, Linking } from 'react-native';
import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Colors, whatsappUrl } from '../constants/theme';
import { tours } from '../constants/services';
import { useRide } from '../context/RideContext';
import { api, type FixedRoute, type Rates } from '../services/api';
import ScreenHeader from '../components/ScreenHeader';
import ActionButton from '../components/ActionButton';

/** Fixed rates, the metered tariff and tours, as published on brugride.be. */
export default function RatesScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const { pickup, setDropoff } = useRide();
  const [rates, setRates] = useState<Rates | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api.rates()
      .then((r) => !cancelled && setRates(r))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, []);

  const book = (route: FixedRoute) => {
    setDropoff(route.to);
    navigation.navigate(pickup ? 'SelectVehicle' : 'SelectDestination');
  };

  const standard = rates?.vehicles.find((v) => v.type === 'sedan');

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <ScreenHeader title="Rates & tours" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: c.text }]}>Fixed rates</Text>
        <Text style={[styles.lead, { color: c.textSecondary }]}>
          The price is agreed before you leave. Luggage and VAT are included. Tap a route to book it.
        </Text>

        {!rates && !failed && <ActivityIndicator color={Colors.amber} style={{ marginVertical: 24 }} />}
        {failed && (
          <Text style={[styles.lead, { color: c.textSecondary }]}>
            {"We couldn't load the rates. Check your connection and open this page again."}
          </Text>
        )}

        {rates?.fixedRoutes.map((route) => (
          <TouchableOpacity
            key={route.id}
            style={[styles.route, { backgroundColor: c.card, borderColor: c.border }]}
            onPress={() => book(route)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={`Book ${route.label}`}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.routeName, { color: c.text }]}>{route.label}</Text>
              <Text style={[styles.routeMeta, { color: c.textSecondary }]}>
                {route.km} km · about {route.minutes >= 60 ? `${Math.floor(route.minutes / 60)} h ${route.minutes % 60} min` : `${route.minutes} min`}
              </Text>
              <Text style={[styles.routeMeta, { color: c.textSecondary }]}>
                Van (5 to 8 people) €{route.prices.van}{route.prices.vip ? ` · VIP €${route.prices.vip}` : ''}
              </Text>
            </View>
            <View style={styles.priceBox}>
              <Text style={[styles.price, { color: Colors.amber }]}>€{route.prices.sedan}</Text>
              <Text style={[styles.routeMeta, { color: c.textSecondary }]}>1 to 4 people</Text>
            </View>
          </TouchableOpacity>
        ))}

        {rates && standard && (
          <View style={[styles.note, { backgroundColor: c.surface }]}>
            <Text style={[styles.noteTitle, { color: c.text }]}>Other trips</Text>
            <Text style={[styles.lead, { color: c.textSecondary }]}>
              Standard City Taxi: €{standard.baseFare} plus €{standard.perKm.toFixed(2)} per km, from €{rates.minimumFare}.
              Between 22:00 and 06:00 a night rate of €{rates.nightSurcharge} is added.
              The app shows the price before you book.
            </Text>
          </View>
        )}

        <Text style={[styles.title, { color: c.text, marginTop: 12 }]}>Private tours</Text>
        {tours.map((tour) => (
          <View key={tour.title} style={[styles.tour, { backgroundColor: c.card, borderColor: c.border }]}>
            <View style={styles.tourHead}>
              <Text style={[styles.routeName, { color: c.text, flex: 1 }]}>{tour.title}</Text>
              <Text style={[styles.price, { color: Colors.amber }]}>€{tour.price}</Text>
            </View>
            <Text style={[styles.routeMeta, { color: c.textSecondary }]}>{tour.duration} · private, with your own driver</Text>
            <Text style={[styles.lead, { color: c.textSecondary }]}>{tour.highlights}</Text>
            <ActionButton
              label="Reserve on WhatsApp"
              variant="secondary"
              onPress={() => Linking.openURL(whatsappUrl(`Hello Brugride, I would like to reserve the tour "${tour.title}".`))}
              style={{ borderRadius: 12, paddingVertical: 12 }}
            />
          </View>
        ))}

        <View style={styles.payRow}>
          <Ionicons name="wallet-outline" size={18} color={c.textSecondary} />
          <Text style={[styles.routeMeta, { color: c.textSecondary, flex: 1 }]}>
            You pay your driver at the end of the ride: cash, card or Payconiq.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, gap: 12, paddingBottom: 40 },
  title: { fontSize: 24, fontWeight: '800' },
  lead: { fontSize: 14, lineHeight: 20 },
  route: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 16, borderWidth: 1 },
  routeName: { fontSize: 16, fontWeight: '700' },
  routeMeta: { fontSize: 13, marginTop: 2 },
  priceBox: { alignItems: 'flex-end' },
  price: { fontSize: 22, fontWeight: '800' },
  note: { padding: 16, borderRadius: 16, gap: 6 },
  noteTitle: { fontSize: 16, fontWeight: '700' },
  tour: { padding: 16, borderRadius: 16, borderWidth: 1, gap: 8 },
  tourHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  payRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
});
