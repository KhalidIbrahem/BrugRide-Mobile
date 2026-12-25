import { View, Text, TextInput, StyleSheet, useColorScheme, Alert } from 'react-native';
import { useState, useRef } from 'react';
import { Colors } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import ActionButton from '../../components/ActionButton';

const CODE_LENGTH = 6;

export default function OTPVerifyScreen({ route }: any) {
  const { email, sessionId } = route.params;
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const { verifyCode } = useAuth();

  const [code, setCode] = useState<string[]>(Array(CODE_LENGTH).fill(''));
  const [loading, setLoading] = useState(false);
  const inputs = useRef<(any)[]>([]);

  const handleChange = (text: string, index: number) => {
    const next = [...code];
    next[index] = text;
    setCode(next);

    if (text && index < CODE_LENGTH - 1) {
      inputs.current[index + 1]?.focus();
    }

    if (next.every(c => c) && next.join('').length === CODE_LENGTH) {
      handleVerify(next.join(''));
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !code[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async (otp: string) => {
    setLoading(true);
    try {
      await verifyCode(sessionId, otp, email);
    } catch (e: any) {
      Alert.alert('Invalid code', 'Please check your code and try again.');
      setCode(Array(CODE_LENGTH).fill(''));
      inputs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const maskedEmail = email.replace(/^(..)[^@]*(@.*)$/, '$1***$2');

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <View style={styles.content}>
        <Text style={[styles.title, { color: c.text }]}>Check your email</Text>
        <Text style={[styles.subtitle, { color: c.textSecondary }]}>
          Enter the 6-digit code sent to {maskedEmail}
        </Text>

        <View style={styles.codeRow}>
          {code.map((digit, i) => (
            <TextInput
              key={i}
              ref={(ref: any) => { inputs.current[i] = ref; }}
              style={[
                styles.codeInput,
                {
                  backgroundColor: c.surface,
                  borderColor: digit ? Colors.amber : c.border,
                  color: c.text,
                },
              ]}
              keyboardType="number-pad"
              maxLength={1}
              value={digit}
              onChangeText={(t) => handleChange(t, i)}
              onKeyPress={(e) => handleKeyPress(e, i)}
              autoFocus={i === 0}
              selectTextOnFocus
            />
          ))}
        </View>

        <ActionButton
          label={loading ? 'Verifying...' : 'Verify'}
          onPress={() => handleVerify(code.join(''))}
          variant="amber"
          style={{ width: '100%', borderRadius: 16, paddingVertical: 18, marginTop: 32 }}
        />

        <Text style={[styles.resend, { color: c.textSecondary }]}>
          Didn't receive the code?{' '}
          <Text style={{ color: Colors.amber, fontWeight: '600' }}>Resend</Text>
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, padding: 24, justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '800', marginBottom: 8 },
  subtitle: { fontSize: 16, marginBottom: 32, lineHeight: 24 },
  codeRow: { flexDirection: 'row', gap: 10, justifyContent: 'center' },
  codeInput: {
    width: 48,
    height: 56,
    borderRadius: 12,
    borderWidth: 2,
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '700',
  },
  resend: { textAlign: 'center', marginTop: 24, fontSize: 14 },
});
