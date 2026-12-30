import {
  View,
  Text,
  TextInput,
  StyleSheet,
  useColorScheme,
  TouchableOpacity,
  FlatList,
  Linking,
} from 'react-native';
import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, TOP_INSET } from '../../constants/theme';
import { api } from '../../services/api';
import { showDialog } from '../../components/Dialog';
import { sanitizeDialNumber } from '../../utils/phone';
import type { EmergencyContact } from '../../types';

export default function EmergencyContactsScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  const load = useCallback(() => {
    api.safety.getContacts().then(setContacts).catch(() => {});
  }, []);
  useFocusEffect(load);

  const handleAdd = async () => {
    if (!name.trim() || !phone.trim()) {
      showDialog('Name and phone number needed', 'Please enter both.');
      return;
    }
    try {
      await api.safety.addContact({ name: name.trim(), phone: phone.trim() });
    } catch (e: any) {
      showDialog("We couldn't save this contact", e.message);
      return;
    }
    setName('');
    setPhone('');
    setShowForm(false);
    load();
  };

  const handleRemove = (contact: EmergencyContact) => {
    showDialog(`Remove ${contact.name}?`, undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: async () => { await api.safety.removeContact(contact.id).catch(() => {}); load(); } },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <View style={[styles.header, { borderBottomColor: c.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={c.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: c.text }]}>Emergency Contacts</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.info}>
        <Ionicons name="information-circle" size={20} color={Colors.amber} />
        <Text style={[styles.infoText, { color: c.textSecondary }]}>
          Keep the people you trust close. The app does not message them for you: tap a contact to call.
        </Text>
      </View>

      <FlatList
        data={contacts}
        keyExtractor={item => item.id}
        contentContainerStyle={{ paddingHorizontal: 20 }}
        renderItem={({ item }) => (
          <View style={[styles.contactCard, { backgroundColor: c.card, borderColor: c.border }]}>
            <View style={[styles.contactAvatar, { backgroundColor: c.surface }]}>
              <Ionicons name="person" size={20} color={c.textSecondary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.contactName, { color: c.text }]}>{item.name}</Text>
              <Text style={[styles.contactPhone, { color: c.textSecondary }]}>{item.phone}</Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                const dial = sanitizeDialNumber(item.phone);
                if (dial) Linking.openURL(`tel:${dial}`).catch(() => {});
              }}
              accessibilityLabel={`Call ${item.name}`}
              hitSlop={8}
              style={{ marginRight: 12 }}
            >
              <Ionicons name="call" size={20} color={Colors.amber} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleRemove(item)} accessibilityLabel={`Remove ${item.name}`} hitSlop={8}>
              <Ionicons name="trash-outline" size={20} color="#ef4444" />
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={
          <Text style={[styles.empty, { color: c.textSecondary }]}>
            No emergency contacts added yet.
          </Text>
        }
      />

      {showForm ? (
        <View style={[styles.form, { backgroundColor: c.card, borderTopColor: c.border }]}>
          <TextInput
            style={[styles.input, { backgroundColor: c.surface, color: c.text }]}
            placeholder="Contact Name"
            placeholderTextColor={c.textSecondary}
            maxLength={100}
            value={name}
            onChangeText={setName}
          />
          <TextInput
            style={[styles.input, { backgroundColor: c.surface, color: c.text }]}
            placeholder="Phone Number"
            placeholderTextColor={c.textSecondary}
            keyboardType="phone-pad"
            maxLength={50}
            value={phone}
            onChangeText={setPhone}
          />
          <View style={styles.formActions}>
            <TouchableOpacity onPress={() => setShowForm(false)} style={styles.cancelBtn}>
              <Text style={[styles.cancelText, { color: c.textSecondary }]}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleAdd} style={styles.saveBtn}>
              <Text style={styles.saveText}>Add Contact</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.addSection}>
          <TouchableOpacity style={[styles.addButton, { borderColor: c.border }]} onPress={() => setShowForm(true)}>
            <Ionicons name="add-circle-outline" size={22} color={Colors.amber} />
            <Text style={[styles.addLabel, { color: c.text }]}>Add Emergency Contact</Text>
          </TouchableOpacity>
        </View>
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
  info: {
    flexDirection: 'row',
    gap: 10,
    padding: 20,
    alignItems: 'flex-start',
  },
  infoText: { flex: 1, fontSize: 14, lineHeight: 20 },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
  },
  contactAvatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  contactName: { fontSize: 16, fontWeight: '600' },
  contactPhone: { fontSize: 13, marginTop: 2 },
  empty: { textAlign: 'center', marginTop: 40, fontSize: 15 },
  form: { padding: 20, borderTopWidth: 1, gap: 10 },
  input: { padding: 14, borderRadius: 12, fontSize: 16 },
  formActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 4 },
  cancelBtn: { padding: 12 },
  cancelText: { fontSize: 15, fontWeight: '600' },
  saveBtn: { backgroundColor: Colors.amber, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12 },
  saveText: { color: '#000', fontSize: 15, fontWeight: '700' },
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
