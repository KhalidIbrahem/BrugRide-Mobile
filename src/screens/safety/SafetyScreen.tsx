import { View, Text, StyleSheet, useColorScheme, TouchableOpacity, ScrollView, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, TOP_INSET } from '../../constants/theme';

export default function SafetyScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;

  const features = [
    {
      icon: 'person-circle' as const,
      title: 'You know who is driving you',
      desc: "Before pickup you see your driver's name, car and number plate.",
    },
    {
      icon: 'swap-horizontal' as const,
      title: 'Told when the driver changes',
      desc: 'If another driver takes over your ride, the app and an email tell you straight away, with the new name, car and number plate.',
    },
    {
      icon: 'shield-checkmark' as const,
      title: 'Every driver is registered',
      desc: 'BrugRide records the name, phone and car of each driver before they can take a ride. BrugRide is a licensed Flemish taxi operator.',
    },
    {
      icon: 'share-social' as const,
      title: 'Share your trip',
      desc: 'Send a link with your route, driver and number plate to someone you trust.',
    },
    {
      icon: 'call' as const,
      title: 'Emergency call',
      desc: 'Call the emergency services (112) from the ride screen at any time.',
    },
    {
      icon: 'star' as const,
      title: 'Rate every ride',
      desc: 'Tell us how your ride went when it ends.',
    },
    {
      icon: 'car' as const,
      title: 'Check your car',
      desc: 'Before you get in, check that the driver, car and number plate match the app.',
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
          You always know who is driving you. This is what the app does for you.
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
    paddingTop: TOP_INSET,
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
