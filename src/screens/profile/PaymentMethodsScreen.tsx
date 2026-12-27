import { View, Text, StyleSheet, useColorScheme, TouchableOpacity, FlatList } from 'react-native';
import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, TOP_INSET } from '../../constants/theme';
import { api } from '../../services/api';
import type { PaymentMethod } from '../../types';

const ICON_MAP: Record<string, keyof typeof Ionicons.glyphMap> = {
  cash: 'wallet-outline',
  card: 'card-outline',
};

export default function PaymentMethodsScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    api.payments.list()
      .then((list) => {
        setMethods(list);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, []);
  useFocusEffect(load);

  const setDefault = async (id: string) => {
    await api.payments.setDefault(id).catch(() => {});
    load();
  };

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <View style={[styles.header, { borderBottomColor: c.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} accessibilityLabel="Back">
          <Ionicons name="arrow-back" size={24} color={c.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: c.text }]}>Payment</Text>
        <View style={{ width: 24 }} />
      </View>

      <FlatList
        data={methods}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 20 }}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.card, { backgroundColor: c.card, borderColor: item.isDefault ? Colors.amber : c.border }]}
            onPress={() => setDefault(item.id)}
            activeOpacity={0.7}
          >
            <Ionicons name={ICON_MAP[item.type] || 'card-outline'} size={24} color={c.text} />
            <Text style={[styles.cardLabel, { color: c.text }]}>{item.label}</Text>
            {item.isDefault && (
              <View style={styles.defaultBadge}>
                <Text style={styles.defaultText}>Default</Text>
              </View>
            )}
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          failed ? <Text style={[styles.note, { color: c.textSecondary }]}>{"We couldn't load your payment options."}</Text> : undefined
        }
        ListFooterComponent={
          <Text style={[styles.note, { color: c.textSecondary }]}>
            You pay your driver at the end of the ride: cash, card or Payconiq. Nothing is charged in the app.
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
    paddingTop: TOP_INSET,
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
  cardLabel: { flex: 1, fontSize: 16, fontWeight: '600' },
  defaultBadge: { backgroundColor: Colors.amber, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  defaultText: { color: '#000', fontSize: 12, fontWeight: '700' },
  note: { fontSize: 14, lineHeight: 20, marginTop: 8, textAlign: 'center' },
});
