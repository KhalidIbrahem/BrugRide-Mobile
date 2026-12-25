import { View, Text, StyleSheet, ScrollView, useColorScheme } from 'react-native';
import { Colors } from '../constants/theme';

const highlights = [
  'Professional Multilingual Drivers',
  'Fixed Pricing (No Surprises)',
  '24/7 Availability',
];

export default function AboutScreen() {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: c.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.title, { color: c.text }]}>Our Heritage in Bruges</Text>

      <Text style={[styles.body, { color: c.textSecondary }]}>
        Founded in the heart of West Flanders, we provide more than just a ride.
        We offer an experience that respects the history of our city.
      </Text>
      <Text style={[styles.body, { color: c.textSecondary }]}>
        Our fleet consists of high-end electric vehicles, ensuring your trip
        through the historic center is quiet and eco-friendly.
      </Text>

      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Text style={[styles.cardTitle, { color: Colors.amber }]}>Why Us?</Text>
        {highlights.map((item, i) => (
          <View key={i} style={styles.listItem}>
            <View style={styles.bullet} />
            <Text style={[styles.listText, { color: c.text }]}>{item}</Text>
          </View>
        ))}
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
    marginBottom: 20,
  },
  body: {
    fontSize: 16,
    lineHeight: 26,
    marginBottom: 16,
  },
  card: {
    padding: 24,
    borderRadius: 24,
    borderWidth: 1,
    marginTop: 16,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  bullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.amber,
    marginRight: 12,
  },
  listText: {
    fontSize: 16,
  },
});
