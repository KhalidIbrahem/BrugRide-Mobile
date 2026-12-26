import { View, Text, TextInput, StyleSheet, useColorScheme, KeyboardAvoidingView, Platform } from 'react-native';
import { useState } from 'react';
import { Colors } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import ActionButton from '../../components/ActionButton';
import { showDialog } from '../../components/Dialog';

const isValidEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

export default function EmailLoginScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const { requestCode } = useAuth();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    if (loading) return;
    const trimmed = email.trim().toLowerCase();
    if (!isValidEmail(trimmed)) {
      showDialog('Check your email address', 'Please enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      const { sessionId, delivery } = await requestCode(trimmed);
      navigation.navigate('OTPVerify', { email: trimmed, sessionId, delivery });
    } catch (e: any) {
      showDialog("We couldn't send your code", e.message);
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
        <Text style={[styles.title, { color: c.text }]}>Enter your email</Text>
        <Text style={[styles.subtitle, { color: c.textSecondary }]}>
          {"We'll email you a 6-digit code to sign in. No password needed."}
        </Text>

        <TextInput
          style={[styles.input, { backgroundColor: c.surface, color: c.text, borderColor: c.border }]}
          placeholder="your@email.com"
          placeholderTextColor={c.textSecondary}
          keyboardType="email-address"
          autoComplete="email"
          textContentType="emailAddress"
          autoCapitalize="none"
          autoCorrect={false}
          value={email}
          onChangeText={setEmail}
          onSubmitEditing={handleSend}
          returnKeyType="go"
          autoFocus
        />

        <ActionButton
          label={loading ? 'Sending...' : 'Continue'}
          onPress={handleSend}
          variant="amber"
          style={{ width: '100%', borderRadius: 16, paddingVertical: 18, marginTop: 24 }}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, padding: 24, justifyContent: 'center', width: '100%', maxWidth: 480, alignSelf: 'center' },
  title: { fontSize: 28, fontWeight: '800', marginBottom: 8 },
  subtitle: { fontSize: 16, marginBottom: 32, lineHeight: 24 },
  input: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    fontSize: 16,
  },
});
