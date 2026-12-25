import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  useColorScheme,
  Alert,
  Linking,
} from 'react-native';
import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Colors, PHONE_NUMBER, EMAIL, WHATSAPP_URL } from '../constants/theme';

export default function ContactScreen() {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = () => {
    if (!name.trim() || !email.trim() || !message.trim()) {
      Alert.alert('Missing fields', 'Please fill in all fields.');
      return;
    }
    Linking.openURL(
      `mailto:${EMAIL}?subject=Contact from ${name}&body=${message}%0A%0AFrom: ${name} (${email})`
    );
  };

  const quickActions = [
    { icon: 'call' as const, label: 'Call Us', onPress: () => Linking.openURL(`tel:${PHONE_NUMBER}`) },
    { icon: 'logo-whatsapp' as const, label: 'WhatsApp', onPress: () => Linking.openURL(WHATSAPP_URL) },
    { icon: 'mail' as const, label: 'Email', onPress: () => Linking.openURL(`mailto:${EMAIL}`) },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: c.background }]}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.title, { color: c.text }]}>Get in Touch</Text>
      <Text style={[styles.subtitle, { color: c.textSecondary }]}>
        Need a custom quote for a long trip? Message us.
      </Text>

      {/* Quick actions */}
      <View style={styles.quickRow}>
        {quickActions.map((a, i) => (
          <TouchableOpacity
            key={i}
            style={[styles.quickButton, { backgroundColor: c.surface, borderColor: c.border }]}
            onPress={a.onPress}
            activeOpacity={0.7}
          >
            <Ionicons name={a.icon} size={22} color={Colors.amber} />
            <Text style={[styles.quickLabel, { color: c.text }]}>{a.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Contact form */}
      <View style={styles.form}>
        <TextInput
          style={[styles.input, { backgroundColor: c.surface, color: c.text }]}
          placeholder="Your Name"
          placeholderTextColor={c.textSecondary}
          value={name}
          onChangeText={setName}
        />
        <TextInput
          style={[styles.input, { backgroundColor: c.surface, color: c.text }]}
          placeholder="Email Address"
          placeholderTextColor={c.textSecondary}
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          style={[
            styles.input,
            styles.textArea,
            { backgroundColor: c.surface, color: c.text },
          ]}
          placeholder="Your Message"
          placeholderTextColor={c.textSecondary}
          multiline
          numberOfLines={5}
          textAlignVertical="top"
          value={message}
          onChangeText={setMessage}
        />
        <TouchableOpacity
          style={styles.submitButton}
          onPress={handleSubmit}
          activeOpacity={0.8}
        >
          <Text style={styles.submitText}>Send Message</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 24, paddingBottom: 40 },
  title: {
    fontSize: 32,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 32,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 32,
  },
  quickButton: {
    flex: 1,
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
  },
  quickLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  form: { gap: 12 },
  input: {
    padding: 16,
    borderRadius: 16,
    fontSize: 16,
  },
  textArea: {
    minHeight: 120,
    paddingTop: 16,
  },
  submitButton: {
    backgroundColor: '#171717',
    padding: 18,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 4,
  },
  submitText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});
