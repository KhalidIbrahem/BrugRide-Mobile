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
import type { PaymentMethod } from '../../types';

const ICON_MAP: Record<string, keyof typeof Ionicons.glyphMap> = {
  cash: 'cash-outline',
  card: 'card-outline',
  apple_pay: 'logo-apple',
  google_pay: 'logo-google',
};

export default function PaymentMethodsScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const [methods, setMethods] = useState<PaymentMethod[]>([]);

  const load = () => mock.payments.list().then(setMethods);
  useEffect(() => { load(); }, []);

  const handleSetDefault = async (id: string) => {
    await mock.payments.setDefault(id);
    load();
  };

  const handleRemove = (pm: PaymentMethod) => {
    Alert.alert('Remove', `Remove ${pm.label}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => { await mock.payments.remove(pm.id); load(); },
      },
    ]);
  };

  const handleAdd = async () => {
    await mock.payments.add({ type: 'card', label: 'Visa ****4242', last4: '4242' });
    load();
  };

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <View style={[styles.header, { borderBottomColor: c.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={c.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: c.text }]}>Payment Methods</Text>
        <View style={{ width: 24 }} />
      </View>

      <FlatList
        data={methods}
        keyExtractor={item => item.id}
        contentContainerStyle={{ padding: 20 }}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.card, { backgroundColor: c.card, borderColor: item.isDefault ? Colors.amber : c.border }]}
            onPress={() => handleSetDefault(item.id)}
            onLongPress={() => handleRemove(item)}
            activeOpacity={0.7}
          >
            <Ionicons name={ICON_MAP[item.type] || 'card-outline'} size={24} color={item.isDefault ? Colors.amber : c.text} />
            <View style={styles.cardInfo}>
              <Text style={[styles.cardLabel, { color: c.text }]}>{item.label}</Text>
              {item.last4 && <Text style={[styles.cardLast4, { color: c.textSecondary }]}>····{item.last4}</Text>}
            </View>
            {item.isDefault && (
              <View style={styles.defaultBadge}>
                <Text style={styles.defaultText}>Default</Text>
              </View>
            )}
          </TouchableOpacity>
        )}
      />

      <View style={styles.addSection}>
        <TouchableOpacity style={[styles.addButton, { borderColor: c.border }]} onPress={handleAdd}>
          <Ionicons name="add-circle-outline" size={22} color={Colors.amber} />
          <Text style={[styles.addLabel, { color: c.text }]}>Add Payment Method</Text>
        </TouchableOpacity>
      </View>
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
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 2,
    marginBottom: 12,
    gap: 14,
  },
  cardInfo: { flex: 1 },
  cardLabel: { fontSize: 16, fontWeight: '600' },
  cardLast4: { fontSize: 13, marginTop: 2 },
  defaultBadge: { backgroundColor: Colors.amber, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  defaultText: { color: '#000', fontSize: 12, fontWeight: '700' },
  addSection: { padding: 20 },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  addLabel: { fontSize: 16, fontWeight: '600' },
});
