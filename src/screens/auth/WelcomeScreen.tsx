import { View, Text, Image, StyleSheet, useColorScheme } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Colors } from '../../constants/theme';
import ActionButton from '../../components/ActionButton';

const steps = [
  { step: '1', title: 'Book', desc: 'Tell us where you are going and see the price first' },
  { step: '2', title: 'Know your driver', desc: 'Name, car and number plate before pickup' },
  { step: '3', title: 'Ride', desc: 'Pay your driver at the end: cash, card or Payconiq' },
];

export default function WelcomeScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />

      <View style={styles.logoSection}>
        <View style={styles.mark}>
          <Image source={require('../../../assets/brand/mark.png')} style={styles.markImage} resizeMode="contain" />
        </View>
        <Text style={[styles.logo, { color: c.text }]}>
          Brug<Text style={{ color: Colors.amber }}>Ride</Text>
        </Text>
        <Text style={[styles.tagline, { color: c.textSecondary }]}>Taxi & chauffeur in Bruges · 24/7</Text>
      </View>

      <View style={styles.features}>
        {steps.map((f) => (
          <View key={f.step} style={styles.featureRow}>
            <View style={styles.featureIcon}>
              <Text style={styles.featureIconText}>{f.step}</Text>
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
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24 },
  logoSection: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  mark: {
    width: 96,
    height: 96,
    borderRadius: 24,
    backgroundColor: '#090A0D',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  markImage: { width: 60, height: 60 },
  logo: { fontSize: 44, fontWeight: '900', letterSpacing: -2 },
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
});
