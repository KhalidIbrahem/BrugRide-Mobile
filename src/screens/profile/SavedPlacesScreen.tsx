import {
  View,
  Text,
  StyleSheet,
  useColorScheme,
  TouchableOpacity,
  FlatList,
  Alert,
} from 'react-native';
import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import { mock } from '../../services/mock';
import type { SavedPlace } from '../../types';

const ICON_MAP: Record<string, keyof typeof Ionicons.glyphMap> = {
  home: 'home',
  briefcase: 'briefcase',
  star: 'star',
};

export default function SavedPlacesScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const [places, setPlaces] = useState<SavedPlace[]>([]);

  const load = () => mock.places.list().then(setPlaces);
  useEffect(() => { load(); }, []);

  const handleAdd = async (name: string, icon: 'home' | 'briefcase' | 'star') => {
    await mock.places.add({
      name,
      icon,
      location: { latitude: 51.2093, longitude: 3.2247, address: 'Markt, 8000 Brugge' },
    });
    load();
  };

  const handleRemove = (place: SavedPlace) => {
    Alert.alert('Remove', `Remove ${place.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: async () => { await mock.places.remove(place.id); load(); } },
    ]);
  };

  const presets: { name: string; icon: 'home' | 'briefcase' | 'star' }[] = [
    { name: 'Home', icon: 'home' },
    { name: 'Work', icon: 'briefcase' },
  ];

  const missingPresets = presets.filter(p => !places.find(pl => pl.name === p.name));

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <View style={[styles.header, { borderBottomColor: c.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={c.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: c.text }]}>Saved Places</Text>
        <View style={{ width: 24 }} />
      </View>

      <FlatList
        data={places}
        keyExtractor={item => item.id}
        contentContainerStyle={{ padding: 20 }}
        ListHeaderComponent={
          missingPresets.length > 0 ? (
            <View style={{ marginBottom: 20 }}>
              {missingPresets.map((p, i) => (
                <TouchableOpacity
                  key={i}
                  style={[styles.addPreset, { borderColor: c.border }]}
                  onPress={() => handleAdd(p.name, p.icon)}
                >
                  <Ionicons name={ICON_MAP[p.icon] as any} size={20} color={Colors.amber} />
                  <Text style={[styles.addLabel, { color: c.text }]}>Add {p.name}</Text>
                  <Ionicons name="add" size={20} color={c.textSecondary} />
                </TouchableOpacity>
              ))}
            </View>
          ) : undefined
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.placeCard, { backgroundColor: c.card, borderColor: c.border }]}
            onLongPress={() => handleRemove(item)}
            activeOpacity={0.7}
          >
            <Ionicons name={ICON_MAP[item.icon] as any} size={22} color={Colors.amber} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.placeName, { color: c.text }]}>{item.name}</Text>
              <Text style={[styles.placeAddr, { color: c.textSecondary }]}>{item.location.address}</Text>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <Text style={[styles.empty, { color: c.textSecondary }]}>
            No saved places yet. Add your home or work address for quick booking.
          </Text>
        }
      />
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
  addPreset: {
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
  empty: { textAlign: 'center', marginTop: 40, fontSize: 15, lineHeight: 22 },
});
