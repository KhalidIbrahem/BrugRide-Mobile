import { View, Text, TextInput, StyleSheet, useColorScheme, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useState } from 'react';
import { Colors } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import ActionButton from '../../components/ActionButton';

export default function SetupProfileScreen() {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const { updateProfile } = useAuth();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (!firstName.trim()) {
      Alert.alert('Required', 'Please enter your first name.');
      return;
    }
    setLoading(true);
    try {
      await updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim() || undefined,
      });
    } catch (e: any) {
      Alert.alert('Error', e.message);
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
          Let your driver know who they're picking up
        </Text>

        <View style={styles.form}>
          <TextInput
            style={[styles.input, { backgroundColor: c.surface, color: c.text }]}
            placeholder="First Name *"
            placeholderTextColor={c.textSecondary}
            value={firstName}
            onChangeText={setFirstName}
            autoFocus
          />
          <TextInput
            style={[styles.input, { backgroundColor: c.surface, color: c.text }]}
            placeholder="Last Name"
            placeholderTextColor={c.textSecondary}
            value={lastName}
            onChangeText={setLastName}
          />
          <TextInput
            style={[styles.input, { backgroundColor: c.surface, color: c.text }]}
            placeholder="Email (optional)"
            placeholderTextColor={c.textSecondary}
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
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
  content: { flex: 1, padding: 24, justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '800', marginBottom: 8 },
  subtitle: { fontSize: 16, marginBottom: 32 },
  form: { gap: 12, marginBottom: 32 },
  input: {
    padding: 16,
    borderRadius: 16,
    fontSize: 16,
  },
});
