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
import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Colors, TOP_INSET } from '../../constants/theme';
import { useRide } from '../../context/RideContext';
import { usePlaceSearch } from '../../hooks/usePlaceSearch';
import { api, type PlaceResult } from '../../services/api';

type Field = 'pickup' | 'dropoff';
type Suggestion = PlaceResult & { saved?: boolean };

const POPULAR: Suggestion[] = [
  { id: 'station', name: 'Bruges Train Station', address: 'Stationsplein, 8200 Brugge', latitude: 51.1974, longitude: 3.2175 },
  { id: 'markt', name: 'Markt (Market Square)', address: 'Markt, 8000 Brugge', latitude: 51.2082, longitude: 3.2243 },
  { id: 'cruise', name: 'Zeebrugge Cruise Port Terminal', address: 'Rederskaai 60, 8380 Brugge', latitude: 51.3353, longitude: 3.2086 },
  { id: 'bru', name: 'Brussels Airport (BRU)', address: 'Brussels Airport, 1930 Zaventem', latitude: 50.8984, longitude: 4.4825 },
  { id: 'crl', name: 'Charleroi Airport (CRL)', address: 'Rue des Frères Wright 8, 6041 Charleroi', latitude: 50.4636, longitude: 4.4662 },
  { id: 'ost', name: 'Ostend-Bruges Airport (OST)', address: 'Nieuwpoortsesteenweg, 8400 Oostende', latitude: 51.2003, longitude: 2.8739 },
  { id: 'lille', name: 'Lille Europe Station (Eurostar / TGV)', address: 'Avenue Le Corbusier, 59777 Lille, France', latitude: 50.639, longitude: 3.0757 },
];

export default function SelectDestinationScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const { pickup, dropoff, setPickup, setDropoff } = useRide();

  // Without a known pickup point, ask for it first
  const [field, setField] = useState<Field>(pickup ? 'dropoff' : 'pickup');
  const [query, setQuery] = useState('');
  const [saved, setSaved] = useState<Suggestion[]>([]);
  const { results, searching, failed, active } = usePlaceSearch(query);

  useEffect(() => {
    api.places.list()
      .then((places) => setSaved(places.map((p) => ({
        id: p.id, name: p.name, address: p.location.address,
        latitude: p.location.latitude, longitude: p.location.longitude, saved: true,
      }))))
      .catch(() => {});
  }, []);

  const suggestions: Suggestion[] = active ? results : [...saved, ...(field === 'dropoff' ? POPULAR : [])];

  const edit = (next: Field) => {
    setField(next);
    setQuery('');
  };

  const choose = (place: Suggestion) => {
    const location = { latitude: place.latitude, longitude: place.longitude, address: place.address, name: place.name };
    if (field === 'pickup') {
      setPickup(location);
      // A destination chosen earlier (a fixed rate, a saved place) stays: go on to the price
      if (dropoff) navigation.navigate('SelectVehicle');
      else edit('dropoff');
      return;
    }
    setDropoff(location);
    navigation.navigate('SelectVehicle');
  };

  const emptyText = searching
    ? 'Searching...'
    : failed
      ? 'Address search is not available right now. Please try again.'
      : active
        ? 'No address found. Try adding the town.'
        : field === 'pickup'
          ? 'Type the address where we should pick you up.'
          : 'Type an address.';

  const renderField = (which: Field, value: string | undefined, placeholder: string, color: string) => (
    <View style={styles.inputRow}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      {field === which ? (
        <TextInput
          key={which}
          style={[styles.searchInput, { color: c.text }]}
          placeholder={placeholder}
          placeholderTextColor={c.textSecondary}
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          autoFocus
        />
      ) : (
        <TouchableOpacity style={{ flex: 1 }} onPress={() => edit(which)} accessibilityLabel={`Change ${which}`}>
          <Text style={[styles.fieldText, { color: value ? c.text : c.textSecondary }]} numberOfLines={1}>
            {value || placeholder}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: c.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.inputSection, { backgroundColor: c.card, borderBottomColor: c.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} accessibilityLabel="Back">
          <Ionicons name="arrow-back" size={24} color={c.text} />
        </TouchableOpacity>

        <View style={styles.inputs}>
          {renderField('pickup', pickup?.address, 'Pickup address', Colors.amber)}
          <View style={[styles.inputDivider, { backgroundColor: c.border }]} />
          {renderField('dropoff', dropoff?.name || dropoff?.address, 'Where to?', '#ef4444')}
        </View>
      </View>

      <FlatList
        data={suggestions}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.resultRow, { borderBottomColor: c.border }]}
            onPress={() => choose(item)}
            activeOpacity={0.6}
          >
            <View style={[styles.resultIcon, { backgroundColor: c.surface }]}>
              <Ionicons name={item.saved ? 'bookmark' : 'location'} size={18} color={Colors.amber} />
            </View>
            <View style={styles.resultText}>
              <Text style={[styles.resultName, { color: c.text }]} numberOfLines={1}>{item.name}</Text>
              <Text style={[styles.resultAddr, { color: c.textSecondary }]} numberOfLines={1}>{item.address}</Text>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={<Text style={[styles.empty, { color: c.textSecondary }]}>{emptyText}</Text>}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inputSection: {
    paddingTop: TOP_INSET,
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
  fieldText: { fontSize: 15, fontWeight: '500' },
  inputDivider: { height: 1, marginLeft: 22 },
  searchInput: { flex: 1, fontSize: 16, fontWeight: '500', height: 40 },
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
  empty: { textAlign: 'center', marginTop: 40, fontSize: 15, paddingHorizontal: 24, lineHeight: 22 },
});
