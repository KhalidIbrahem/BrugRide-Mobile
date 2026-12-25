import { View, Text, TextInput, StyleSheet, useColorScheme, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useState } from 'react';
import { Colors } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import ActionButton from '../../components/ActionButton';

export default function PhoneLoginScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const { signIn } = useAuth();

  const [phone, setPhone] = useState('+32');
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    const cleaned = phone.replace(/\s/g, '');
    if (cleaned.length < 10) {
      Alert.alert('Invalid number', 'Please enter a valid phone number.');
      return;
    }
    setLoading(true);
    try {
      const sessionId = await signIn(cleaned);
      navigation.navigate('OTPVerify', { phone: cleaned, sessionId });
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to send code');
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
        <Text style={[styles.title, { color: c.text }]}>Enter your phone number</Text>
        <Text style={[styles.subtitle, { color: c.textSecondary }]}>
          We'll send you a verification code
        </Text>

        <View style={[styles.inputContainer, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.flag, { color: c.text }]}>+32</Text>
          <View style={[styles.divider, { backgroundColor: c.border }]} />
          <TextInput
            style={[styles.input, { color: c.text }]}
            placeholder="478 00 00 00"
            placeholderTextColor={c.textSecondary}
            keyboardType="phone-pad"
            value={phone.replace('+32', '')}
            onChangeText={(t) => setPhone('+32' + t)}
            autoFocus
            maxLength={12}
          />
        </View>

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
  content: { flex: 1, padding: 24, justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '800', marginBottom: 8 },
  subtitle: { fontSize: 16, marginBottom: 32 },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    height: 56,
  },
  flag: { fontSize: 18, fontWeight: '600' },
  divider: { width: 1, height: 28, marginHorizontal: 12 },
  input: { flex: 1, fontSize: 18, fontWeight: '500' },
});
