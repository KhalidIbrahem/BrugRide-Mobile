import {
  View,
  Text,
  TextInput,
  StyleSheet,
  useColorScheme,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import { useRide } from '../../context/RideContext';

type Suggestion = {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
};

const POPULAR_DESTINATIONS: Suggestion[] = [
  { id: '1', name: 'Bruges Market Square', address: 'Markt, 8000 Brugge', latitude: 51.2093, longitude: 3.2247 },
  { id: '2', name: 'Bruges Train Station', address: 'Stationsplein, 8000 Brugge', latitude: 51.1935, longitude: 3.2167 },
  { id: '3', name: 'Brussels Airport', address: 'Leopoldlaan, 1930 Zaventem', latitude: 50.9014, longitude: 4.4844 },
  { id: '4', name: 'Ostend Airport', address: 'Nieuwpoortsesteenweg 889, 8400 Oostende', latitude: 51.1989, longitude: 2.8622 },
  { id: '5', name: 'Belfry of Bruges', address: 'Markt 7, 8000 Brugge', latitude: 51.2082, longitude: 3.2249 },
  { id: '6', name: 'Bruges Canal Tour', address: 'Dijver, 8000 Brugge', latitude: 51.2048, longitude: 3.2267 },
  { id: '7', name: 'Basilica of the Holy Blood', address: 'Burg 13, 8000 Brugge', latitude: 51.2082, longitude: 3.2273 },
  { id: '8', name: 'Zeebrugge Port', address: 'Isabellalaan, 8380 Brugge', latitude: 51.3326, longitude: 3.1884 },
];

export default function SelectDestinationScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const { pickup, setDropoff, fetchEstimate } = useRide();

  const [query, setQuery] = useState('');

  const filtered = query.trim()
    ? POPULAR_DESTINATIONS.filter(
        d =>
          d.name.toLowerCase().includes(query.toLowerCase()) ||
          d.address.toLowerCase().includes(query.toLowerCase())
      )
    : POPULAR_DESTINATIONS;

  const handleSelect = async (dest: Suggestion) => {
    setDropoff({
      latitude: dest.latitude,
      longitude: dest.longitude,
      address: dest.address,
      name: dest.name,
    });
    navigation.navigate('SelectVehicle');
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: c.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Input section */}
      <View style={[styles.inputSection, { backgroundColor: c.card, borderBottomColor: c.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={c.text} />
        </TouchableOpacity>

        <View style={styles.inputs}>
          {/* Pickup */}
          <View style={styles.inputRow}>
            <View style={[styles.dot, { backgroundColor: Colors.amber }]} />
            <Text style={[styles.pickupText, { color: c.text }]} numberOfLines={1}>
              {pickup?.address || 'Your location'}
            </Text>
          </View>

          <View style={[styles.inputDivider, { backgroundColor: c.border }]} />

          {/* Dropoff */}
          <View style={styles.inputRow}>
            <View style={[styles.dot, { backgroundColor: '#ef4444' }]} />
            <TextInput
              style={[styles.searchInput, { color: c.text }]}
              placeholder="Where to?"
              placeholderTextColor={c.textSecondary}
              value={query}
              onChangeText={setQuery}
              autoFocus
            />
          </View>
        </View>
      </View>

      {/* Results */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.resultRow, { borderBottomColor: c.border }]}
            onPress={() => handleSelect(item)}
            activeOpacity={0.6}
          >
            <View style={[styles.resultIcon, { backgroundColor: c.surface }]}>
              <Ionicons name="location" size={18} color={Colors.amber} />
            </View>
            <View style={styles.resultText}>
              <Text style={[styles.resultName, { color: c.text }]}>{item.name}</Text>
              <Text style={[styles.resultAddr, { color: c.textSecondary }]}>{item.address}</Text>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <Text style={[styles.empty, { color: c.textSecondary }]}>No results found</Text>
        }
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inputSection: {
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 12,
  },
  backBtn: { paddingTop: 8 },
  inputs: { flex: 1, gap: 4 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 40 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  pickupText: { flex: 1, fontSize: 15, fontWeight: '500' },
  inputDivider: { height: 1, marginLeft: 22 },
  searchInput: { flex: 1, fontSize: 16, fontWeight: '500' },
  list: { padding: 8 },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 14,
    borderBottomWidth: 0.5,
  },
  resultIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultText: { flex: 1 },
  resultName: { fontSize: 16, fontWeight: '600' },
  resultAddr: { fontSize: 13, marginTop: 2 },
  empty: { textAlign: 'center', marginTop: 40, fontSize: 15 },
});
