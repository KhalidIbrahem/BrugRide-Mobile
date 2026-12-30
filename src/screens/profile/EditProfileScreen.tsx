import { View, Text, TextInput, StyleSheet, TouchableOpacity, useColorScheme } from 'react-native';
import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Colors, TOP_INSET } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import ActionButton from '../../components/ActionButton';
import { showDialog } from '../../components/Dialog';
import { isValidPhone } from '../../utils/phone';

export default function EditProfileScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const { user, updateProfile } = useAuth();

  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    const trimmedPhone = phone.trim();
    if (!firstName.trim()) {
      showDialog('Required', 'First name is required.');
      return;
    }
    if (!isValidPhone(trimmedPhone)) {
      showDialog('Phone number needed', 'Please enter a valid phone number so your driver can reach you at pickup.');
      return;
    }
    setLoading(true);
    try {
      await updateProfile({ firstName: firstName.trim(), lastName: lastName.trim(), phone: trimmedPhone });
      navigation.goBack();
    } catch (e: any) {
      showDialog("We couldn't save your profile", e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <View style={[styles.header, { borderBottomColor: c.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={c.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: c.text }]}>Edit Profile</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.form}>
        <View>
          <Text style={[styles.label, { color: c.textSecondary }]}>First Name</Text>
          <TextInput
            style={[styles.input, { backgroundColor: c.surface, color: c.text }]}
            maxLength={100}
            value={firstName}
            onChangeText={setFirstName}
          />
        </View>
        <View>
          <Text style={[styles.label, { color: c.textSecondary }]}>Last Name</Text>
          <TextInput
            style={[styles.input, { backgroundColor: c.surface, color: c.text }]}
            maxLength={100}
            value={lastName}
            onChangeText={setLastName}
          />
        </View>
        <View>
          <Text style={[styles.label, { color: c.textSecondary }]}>Email</Text>
          <View style={[styles.input, { backgroundColor: c.surface, opacity: 0.6 }]}>
            <Text style={{ color: c.text, fontSize: 16 }}>{user?.email}</Text>
          </View>
        </View>
        <View>
          <Text style={[styles.label, { color: c.textSecondary }]}>Phone *</Text>
          <TextInput
            style={[styles.input, { backgroundColor: c.surface, color: c.text }]}
            maxLength={50}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="+32 470 12 34 56"
            placeholderTextColor={c.textSecondary}
          />
        </View>

        <ActionButton
          label={loading ? 'Saving...' : 'Save Changes'}
          onPress={handleSave}
          variant="amber"
          style={{ borderRadius: 16, paddingVertical: 18, marginTop: 12 }}
        />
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
    paddingTop: TOP_INSET,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  form: { padding: 24, gap: 16 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 6 },
  input: { padding: 16, borderRadius: 16, fontSize: 16 },
});
