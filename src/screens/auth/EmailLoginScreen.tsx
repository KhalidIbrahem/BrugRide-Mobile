import { View, Text, TextInput, StyleSheet, useColorScheme, KeyboardAvoidingView, Platform } from 'react-native';
import { useEffect, useRef, useState } from 'react';
import { Colors } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import ActionButton from '../../components/ActionButton';
import { showDialog } from '../../components/Dialog';
import TurnstileWidget from '../../components/TurnstileWidget';

const isValidEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

export default function EmailLoginScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const { requestCode } = useAuth();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [configLoading, setConfigLoading] = useState(Platform.OS === 'web');
  const [turnstileSiteKey, setTurnstileSiteKey] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileReset, setTurnstileReset] = useState(0);
  const configPromiseRef = useRef<Promise<string | null> | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    let cancelled = false;
    const p = api.config()
      .then((cfg) => {
        const key = cfg.turnstileSiteKey?.trim() || null;
        if (!cancelled) setTurnstileSiteKey(key);
        return key;
      })
      .catch(() => null)
      .finally(() => {
        if (!cancelled) setConfigLoading(false);
      });
    configPromiseRef.current = p;
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSend = async () => {
    if (loading) return;
    const trimmed = email.trim().toLowerCase();
    if (!isValidEmail(trimmed)) {
      showDialog('Check your email address', 'Please enter a valid email address.');
      return;
    }

    let activeSiteKey = turnstileSiteKey;
    if (Platform.OS === 'web' && configLoading && configPromiseRef.current) {
      activeSiteKey = await configPromiseRef.current;
    }

    if (Platform.OS === 'web' && activeSiteKey && !turnstileToken) {
      setTurnstileReset((n) => n + 1);
      showDialog('Verification needed', 'Please complete the security check before continuing.');
      return;
    }

    setLoading(true);
    try {
      const { sessionId, delivery } = await requestCode(trimmed, turnstileToken ?? undefined);
      setTurnstileToken(null);
      setTurnstileReset((n) => n + 1);
      navigation.navigate('OTPVerify', {
        email: trimmed,
        sessionId,
        delivery,
        turnstileSiteKey: activeSiteKey,
      });
    } catch (e: any) {
      if (Platform.OS === 'web' && e?.status === 400 && !activeSiteKey) {
        const refreshed = await api.config().catch(() => null);
        const refreshedKey = refreshed?.turnstileSiteKey?.trim() || null;
        if (refreshedKey) {
          setTurnstileSiteKey(refreshedKey);
          setTurnstileToken(null);
          setTurnstileReset((n) => n + 1);
          showDialog('Verification needed', 'Please complete the security check below, then try again.');
          return;
        }
      }
      setTurnstileToken(null);
      setTurnstileReset((n) => n + 1);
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
          maxLength={254}
          value={email}
          onChangeText={setEmail}
          onSubmitEditing={handleSend}
          returnKeyType="go"
          autoFocus
        />

        {Platform.OS === 'web' && !!turnstileSiteKey && (
          <TurnstileWidget
            siteKey={turnstileSiteKey}
            action="auth"
            resetKey={turnstileReset}
            onToken={setTurnstileToken}
            onExpire={() => setTurnstileToken(null)}
          />
        )}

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
