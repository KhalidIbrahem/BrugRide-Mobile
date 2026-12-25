import { View, Text, StyleSheet, useColorScheme, TouchableOpacity, ScrollView, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';

export default function SafetyScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;

  const features = [
    {
      icon: 'shield-checkmark' as const,
      title: 'Verified Drivers',
      desc: 'All drivers pass background checks and are licensed professionals.',
    },
    {
      icon: 'location' as const,
      title: 'Real-time GPS Tracking',
      desc: 'Share your live trip with trusted contacts at any time.',
    },
    {
      icon: 'call' as const,
      title: 'Emergency SOS',
      desc: 'One-tap access to emergency services (112) during any ride.',
    },
    {
      icon: 'star' as const,
      title: 'Two-way Ratings',
      desc: 'Rate your driver and get rated. Accounts below threshold are reviewed.',
    },
    {
      icon: 'lock-closed' as const,
      title: 'Secure Payments',
      desc: 'All transactions are encrypted. We never store full card details.',
    },
    {
      icon: 'car' as const,
      title: 'Trip Verification',
      desc: 'Verify your driver\'s name, photo, vehicle, and license plate before entering.',
    },
  ];

  return (
    <ScrollView style={[styles.container, { backgroundColor: c.background }]} showsVerticalScrollIndicator={false}>
      <View style={[styles.header, { borderBottomColor: c.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={c.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: c.text }]}>Safety Center</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.content}>
        <Text style={[styles.title, { color: c.text }]}>Your safety comes first</Text>
        <Text style={[styles.subtitle, { color: c.textSecondary }]}>
          Every ride is backed by safety features designed to protect you.
        </Text>

        {features.map((f, i) => (
          <View key={i} style={[styles.featureCard, { backgroundColor: c.card, borderColor: c.border }]}>
            <View style={[styles.featureIcon, { backgroundColor: Colors.amberLight }]}>
              <Ionicons name={f.icon} size={22} color={Colors.amber} />
            </View>
            <View style={styles.featureText}>
              <Text style={[styles.featureTitle, { color: c.text }]}>{f.title}</Text>
              <Text style={[styles.featureDesc, { color: c.textSecondary }]}>{f.desc}</Text>
            </View>
          </View>
        ))}

        <TouchableOpacity
          style={[styles.emergencyBtn]}
          onPress={() => Linking.openURL('tel:112')}
          activeOpacity={0.8}
        >
          <Ionicons name="warning" size={22} color="#fff" />
          <Text style={styles.emergencyText}>Call Emergency Services (112)</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  content: { padding: 24, gap: 16, paddingBottom: 40 },
  title: { fontSize: 28, fontWeight: '800' },
  subtitle: { fontSize: 16, lineHeight: 24, marginBottom: 8 },
  featureCard: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 14,
    alignItems: 'flex-start',
  },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: { flex: 1 },
  featureTitle: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  featureDesc: { fontSize: 14, lineHeight: 20 },
  emergencyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#ef4444',
    padding: 18,
    borderRadius: 16,
    marginTop: 8,
  },
  emergencyText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
