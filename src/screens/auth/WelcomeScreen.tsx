import { View, Text, StyleSheet, useColorScheme } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Colors } from '../../constants/theme';
import ActionButton from '../../components/ActionButton';

export default function WelcomeScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />

      <View style={styles.logoSection}>
        <Text style={[styles.logo, { color: c.text }]}>
          Brug<Text style={{ color: Colors.amber }}>Ride</Text>
        </Text>
        <Text style={[styles.tagline, { color: c.textSecondary }]}>
          Your ride through the heart of Bruges
        </Text>
      </View>

      <View style={styles.features}>
        {[
          { icon: '1', title: 'Request', desc: 'Book a ride in seconds' },
          { icon: '2', title: 'Ride', desc: 'Get picked up by a pro driver' },
          { icon: '3', title: 'Arrive', desc: 'Reach your destination safely' },
        ].map((f, i) => (
          <View key={i} style={styles.featureRow}>
            <View style={styles.featureIcon}>
              <Text style={styles.featureIconText}>{f.icon}</Text>
            </View>
            <View style={styles.featureContent}>
              <Text style={[styles.featureTitle, { color: c.text }]}>{f.title}</Text>
              <Text style={[styles.featureDesc, { color: c.textSecondary }]}>{f.desc}</Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.bottom}>
        <ActionButton
          label="Get Started"
          onPress={() => navigation.navigate('EmailLogin')}
          variant="amber"
          style={{ width: '100%', borderRadius: 16, paddingVertical: 18 }}
        />
        <Text style={[styles.terms, { color: c.textSecondary }]}>
          By continuing, you agree to our Terms of Service and Privacy Policy
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24 },
  logoSection: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  logo: { fontSize: 48, fontWeight: '900', letterSpacing: -2 },
  tagline: { fontSize: 16, marginTop: 8 },
  features: { flex: 1, justifyContent: 'center', gap: 24 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.amber,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureIconText: { color: '#000', fontWeight: '800', fontSize: 18 },
  featureContent: { flex: 1 },
  featureTitle: { fontSize: 18, fontWeight: '700' },
  featureDesc: { fontSize: 14, marginTop: 2 },
  bottom: { paddingBottom: 16, alignItems: 'center' },
  terms: { fontSize: 12, textAlign: 'center', marginTop: 16, lineHeight: 18 },
});
