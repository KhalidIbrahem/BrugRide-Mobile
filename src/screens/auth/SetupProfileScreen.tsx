import { View, Text, TextInput, StyleSheet, useColorScheme, KeyboardAvoidingView, Platform } from 'react-native';
import { useState } from 'react';
import { Colors } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import ActionButton from '../../components/ActionButton';
import { showDialog } from '../../components/Dialog';
import { isValidPhone } from '../../utils/phone';

export default function SetupProfileScreen() {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const { updateProfile } = useAuth();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    const trimmedPhone = phone.trim();
    if (!firstName.trim()) {
      showDialog('Required', 'Please enter your first name.');
      return;
    }
    if (!isValidPhone(trimmedPhone)) {
      showDialog('Phone number needed', 'Please enter a valid phone number so your driver can reach you at pickup.');
      return;
    }
    setLoading(true);
    try {
      await updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: trimmedPhone,
      });
    } catch (e: any) {
      showDialog("We couldn't save your profile", e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: c.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.content}>
        <Text style={[styles.title, { color: c.text }]}>Set up your profile</Text>
        <Text style={[styles.subtitle, { color: c.textSecondary }]}>
          {"Let your driver know who they're picking up"}
        </Text>

        <View style={styles.form}>
          <TextInput
            style={[styles.input, { backgroundColor: c.surface, color: c.text }]}
            placeholder="First Name *"
            placeholderTextColor={c.textSecondary}
            maxLength={100}
            value={firstName}
            onChangeText={setFirstName}
            autoFocus
          />
          <TextInput
            style={[styles.input, { backgroundColor: c.surface, color: c.text }]}
            placeholder="Last Name"
            placeholderTextColor={c.textSecondary}
            maxLength={100}
            value={lastName}
            onChangeText={setLastName}
          />
          <TextInput
            style={[styles.input, { backgroundColor: c.surface, color: c.text }]}
            placeholder="Phone number * (e.g. +32 470 12 34 56)"
            placeholderTextColor={c.textSecondary}
            keyboardType="phone-pad"
            maxLength={50}
            value={phone}
            onChangeText={setPhone}
          />
        </View>

        <ActionButton
          label={loading ? 'Saving...' : 'Start Riding'}
          onPress={handleSave}
          variant="amber"
          style={{ width: '100%', borderRadius: 16, paddingVertical: 18 }}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, padding: 24, justifyContent: 'center', width: '100%', maxWidth: 480, alignSelf: 'center' },
  title: { fontSize: 28, fontWeight: '800', marginBottom: 8 },
  subtitle: { fontSize: 16, marginBottom: 32 },
  form: { gap: 12, marginBottom: 32 },
  input: {
    padding: 16,
    borderRadius: 16,
    fontSize: 16,
  },
});
