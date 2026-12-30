import { View, Text, TextInput, StyleSheet, useColorScheme, TouchableOpacity, Platform } from 'react-native';
import { useEffect, useState } from 'react';
import { Colors } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import ActionButton from '../../components/ActionButton';
import { showDialog } from '../../components/Dialog';
import TurnstileWidget from '../../components/TurnstileWidget';

const CODE_LENGTH = 6;
const RESEND_WAIT = 30;

export default function OTPVerifyScreen({ route, navigation }: any) {
  const { email, turnstileSiteKey } = route.params;
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const { verifyCode, requestCode } = useAuth();

  const [sessionId, setSessionId] = useState<string>(route.params.sessionId);
  const [delivery, setDelivery] = useState<'email' | 'console'>(route.params.delivery);
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [wait, setWait] = useState(RESEND_WAIT);
  const [resendToken, setResendToken] = useState<string | null>(null);
  const [resendTurnstileReset, setResendTurnstileReset] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const verify = async (value: string) => {
    if (loading || value.length !== CODE_LENGTH) return;
    setLoading(true);
    try {
      await verifyCode(sessionId, value, email);
    } catch (e: any) {
      setCode('');
      showDialog(
        "That code didn't work",
        e.status === 401 ? 'Check the code and try again, or ask for a new one.' : e.message
      );
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, CODE_LENGTH);
    setCode(digits);
    if (digits.length === CODE_LENGTH) verify(digits);
  };

  const resend = async () => {
    if (wait > 0) return;
    if (Platform.OS === 'web' && turnstileSiteKey && !resendToken) {
      setResendTurnstileReset((n) => n + 1);
      showDialog('Verification needed', 'Please complete the security check below to send a new code.');
      return;
    }
    setWait(RESEND_WAIT);
    try {
      const next = await requestCode(email, resendToken ?? undefined);
      setSessionId(next.sessionId);
      setDelivery(next.delivery);
      setCode('');
      setResendToken(null);
      setResendTurnstileReset((n) => n + 1);
    } catch (e: any) {
      setResendToken(null);
      setResendTurnstileReset((n) => n + 1);
      showDialog("We couldn't send a new code", e.message);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <View style={styles.content}>
        <Text style={[styles.title, { color: c.text }]}>Check your email</Text>
        <Text style={[styles.subtitle, { color: c.textSecondary }]}>
          Enter the 6-digit code we sent to {email}
        </Text>

        {__DEV__ && delivery === 'console' && (
          <Text style={[styles.notice, { color: c.text, borderColor: Colors.amber }]}>
            Test mode: email sending is not set up on this server, so no email was sent. The code is shown in the
            server window.
          </Text>
        )}

        <TextInput
          style={[styles.codeInput, { backgroundColor: c.surface, borderColor: code ? Colors.amber : c.border, color: c.text }]}
          keyboardType="number-pad"
          inputMode="numeric"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          maxLength={CODE_LENGTH}
          value={code}
          onChangeText={handleChange}
          placeholder="000000"
          placeholderTextColor={c.border}
          accessibilityLabel="Verification code"
          autoFocus
        />

        <ActionButton
          label={loading ? 'Verifying...' : 'Verify'}
          onPress={() => verify(code)}
          variant="amber"
          style={{ width: '100%', borderRadius: 16, paddingVertical: 18, marginTop: 24 }}
        />

        {Platform.OS === 'web' && !!turnstileSiteKey && wait === 0 && (
          <TurnstileWidget
            siteKey={turnstileSiteKey}
            action="auth"
            resetKey={resendTurnstileReset}
            onToken={setResendToken}
            onExpire={() => setResendToken(null)}
          />
        )}

        <TouchableOpacity onPress={resend} disabled={wait > 0} style={styles.link}>
          <Text style={{ color: wait > 0 ? c.textSecondary : Colors.amber, fontSize: 15, fontWeight: '600' }}>
            {wait > 0 ? `Send a new code in ${wait}s` : 'Send a new code'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.link}>
          <Text style={{ color: c.textSecondary, fontSize: 15 }}>Use a different email</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, padding: 24, justifyContent: 'center', width: '100%', maxWidth: 480, alignSelf: 'center' },
  title: { fontSize: 28, fontWeight: '800', marginBottom: 8 },
  subtitle: { fontSize: 16, marginBottom: 24, lineHeight: 24 },
  notice: { fontSize: 14, lineHeight: 20, borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 24 },
  codeInput: {
    height: 64,
    borderRadius: 16,
    borderWidth: 2,
    textAlign: 'center',
    fontSize: 30,
    fontWeight: '700',
    letterSpacing: 10,
  },
  link: { alignItems: 'center', paddingVertical: 12, marginTop: 8 },
});
