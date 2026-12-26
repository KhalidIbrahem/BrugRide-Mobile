import { View, Text, TextInput, StyleSheet, useColorScheme, TouchableOpacity, FlatList } from 'react-native';
import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, TOP_INSET } from '../../constants/theme';
import { api, type PlaceResult } from '../../services/api';
import { usePlaceSearch } from '../../hooks/usePlaceSearch';
import { showDialog } from '../../components/Dialog';
import type { SavedPlace } from '../../types';

type Icon = SavedPlace['icon'];
/** What is being added. Home and Work have a fixed name; other places take the name of the address. */
type Adding = { name: string | null; icon: Icon };

const OPTIONS: { label: string; adding: Adding }[] = [
  { label: 'Add Home', adding: { name: 'Home', icon: 'home' } },
  { label: 'Add Work', adding: { name: 'Work', icon: 'briefcase' } },
  { label: 'Add another place', adding: { name: null, icon: 'star' } },
];

export default function SavedPlacesScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const [places, setPlaces] = useState<SavedPlace[]>([]);
  const [adding, setAdding] = useState<Adding | null>(null);
  const [query, setQuery] = useState('');
  const { results, searching, failed, active } = usePlaceSearch(adding ? query : '');

  const load = useCallback(() => {
    api.places.list().then(setPlaces).catch(() => {});
  }, []);
  useFocusEffect(load);

  const stopAdding = () => {
    setAdding(null);
    setQuery('');
  };

  const save = async (result: PlaceResult) => {
    if (!adding) return;
    try {
      await api.places.add({
        name: adding.name || result.name,
        icon: adding.icon,
        location: { latitude: result.latitude, longitude: result.longitude, address: result.address, name: result.name },
      });
      stopAdding();
      load();
    } catch (e: any) {
      showDialog("We couldn't save this place", e.message);
    }
  };

  const remove = (place: SavedPlace) => {
    showDialog(`Remove ${place.name}?`, undefined, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await api.places.remove(place.id).catch(() => {});
          load();
        },
      },
    ]);
  };

  const options = OPTIONS.filter((o) => !o.adding.name || !places.some((p) => p.icon === o.adding.icon));

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <View style={[styles.header, { borderBottomColor: c.border }]}>
        <TouchableOpacity onPress={adding ? stopAdding : () => navigation.goBack()} accessibilityLabel="Back">
          <Ionicons name="arrow-back" size={24} color={c.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: c.text }]}>
          {adding ? `Address for ${adding.name || 'new place'}` : 'Saved Places'}
        </Text>
        <View style={{ width: 24 }} />
      </View>

      {adding ? (
        <>
          <TextInput
            style={[styles.search, { backgroundColor: c.surface, color: c.text }]}
            placeholder="Search for an address"
            placeholderTextColor={c.textSecondary}
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            autoFocus
          />
          <FlatList
            data={results}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingHorizontal: 20 }}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <TouchableOpacity style={[styles.result, { borderBottomColor: c.border }]} onPress={() => save(item)}>
                <Ionicons name="location" size={18} color={Colors.amber} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.placeName, { color: c.text }]} numberOfLines={1}>{item.name}</Text>
                  <Text style={[styles.placeAddr, { color: c.textSecondary }]} numberOfLines={1}>{item.address}</Text>
                </View>
              </TouchableOpacity>
            )}
            ListEmptyComponent={
              <Text style={[styles.empty, { color: c.textSecondary }]}>
                {searching
                  ? 'Searching...'
                  : failed
                    ? 'Address search is not available right now. Please try again.'
                    : active
                      ? 'No address found. Try adding the town.'
                      : 'Type the street and town.'}
              </Text>
            }
          />
        </>
      ) : (
        <FlatList
          data={places}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 20 }}
          renderItem={({ item }) => (
            <View style={[styles.placeCard, { backgroundColor: c.card, borderColor: c.border }]}>
              <Ionicons name={item.icon} size={22} color={Colors.amber} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.placeName, { color: c.text }]}>{item.name}</Text>
                <Text style={[styles.placeAddr, { color: c.textSecondary }]}>{item.location.address}</Text>
              </View>
              <TouchableOpacity onPress={() => remove(item)} accessibilityLabel={`Remove ${item.name}`} hitSlop={12}>
                <Ionicons name="trash-outline" size={20} color="#dc2626" />
              </TouchableOpacity>
            </View>
          )}
          ListFooterComponent={
            <View style={{ marginTop: 8 }}>
              {options.map((o) => (
                <TouchableOpacity
                  key={o.label}
                  style={[styles.addOption, { borderColor: c.border }]}
                  onPress={() => setAdding(o.adding)}
                >
                  <Ionicons name={o.adding.icon} size={20} color={Colors.amber} />
                  <Text style={[styles.addLabel, { color: c.text }]}>{o.label}</Text>
                  <Ionicons name="add" size={20} color={c.textSecondary} />
                </TouchableOpacity>
              ))}
            </View>
          }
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
  search: { margin: 20, marginBottom: 8, padding: 16, borderRadius: 16, fontSize: 16 },
  result: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 16, borderBottomWidth: 0.5 },
  addOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    marginBottom: 10,
  },
  addLabel: { flex: 1, fontSize: 16, fontWeight: '500' },
  placeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
  },
  placeName: { fontSize: 16, fontWeight: '600' },
  placeAddr: { fontSize: 13, marginTop: 2 },
  empty: { textAlign: 'center', marginTop: 32, fontSize: 15, lineHeight: 22 },
});
