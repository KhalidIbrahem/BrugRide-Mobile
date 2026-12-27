import { View, Text, StyleSheet, useColorScheme, TouchableOpacity } from 'react-native';
import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import { useRide } from '../../context/RideContext';
import ActionButton from '../../components/ActionButton';

export default function RideCompletedScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const { currentRide, rateRide, reset } = useRide();
  const [rating, setRating] = useState(0);

  const handleDone = async () => {
    if (rating > 0) {
      // A rating that fails to save should not keep the customer on this screen
      await rateRide(rating).catch(() => {});
    }
    reset();
    navigation.popToTop();
  };

  if (!currentRide) {
    return (
      <View style={[styles.container, { backgroundColor: c.background, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: c.text }}>No ride data</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <View style={styles.content}>
        {/* Success icon */}
        <View style={styles.successIcon}>
          <Ionicons name="checkmark-circle" size={80} color="#22c55e" />
        </View>

        <Text style={[styles.title, { color: c.text }]}>Ride completed</Text>

        {/* Fare summary */}
        <View style={[styles.fareCard, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.fareLabel, { color: c.textSecondary }]}>
            {currentRide.fixedRoute ? 'Fixed rate' : 'Fare'}
          </Text>
          <Text style={[styles.fareAmount, { color: c.text }]}>
            €{currentRide.fare.toFixed(0)}
          </Text>
          <View style={[styles.fareDivider, { backgroundColor: c.border }]} />
          <View style={styles.fareDetail}>
            <Text style={{ color: c.textSecondary }}>Distance</Text>
            <Text style={{ color: c.text, fontWeight: '600' }}>{currentRide.distance} km</Text>
          </View>
          <View style={styles.fareDetail}>
            <Text style={{ color: c.textSecondary }}>Duration</Text>
            <Text style={{ color: c.text, fontWeight: '600' }}>About {currentRide.duration} min</Text>
          </View>
          <View style={styles.fareDetail}>
            <Text style={{ color: c.textSecondary }}>Payment</Text>
            <Text style={{ color: c.text, fontWeight: '600' }}>Paid to your driver</Text>
          </View>
          {currentRide.driver && (
            <View style={styles.fareDetail}>
              <Text style={{ color: c.textSecondary }}>Driver</Text>
              <Text style={{ color: c.text, fontWeight: '600', flexShrink: 1, textAlign: 'right' }}>
                {`${currentRide.driver.firstName} ${currentRide.driver.lastName}`.trim()}
                {currentRide.driver.licensePlate ? ` · ${currentRide.driver.licensePlate}` : ''}
              </Text>
            </View>
          )}
        </View>

        {/* Driver rating */}
        {currentRide.driver && (
          <View style={styles.ratingSection}>
            <Text style={[styles.rateLabel, { color: c.text }]}>
              How was your ride with {currentRide.driver.firstName}?
            </Text>
            <View style={styles.stars}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity key={star} onPress={() => setRating(star)} accessibilityLabel={`${star} star${star > 1 ? 's' : ''}`}>
                  <Ionicons
                    name={star <= rating ? 'star' : 'star-outline'}
                    size={40}
                    color={star <= rating ? Colors.amber : c.textSecondary}
                  />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        <ActionButton
          label="Done"
          onPress={handleDone}
          variant="amber"
          style={{ width: '100%', borderRadius: 16, paddingVertical: 18, marginTop: 24 }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, padding: 24, justifyContent: 'center', alignItems: 'center' },
  successIcon: { marginBottom: 16 },
  title: { fontSize: 28, fontWeight: '800', marginBottom: 24 },
  fareCard: {
    width: '100%',
    padding: 24,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 24,
  },
  fareLabel: { fontSize: 14, textAlign: 'center', marginBottom: 4 },
  fareAmount: { fontSize: 36, fontWeight: '800', textAlign: 'center' },
  fareDivider: { height: 1, marginVertical: 16 },
  fareDetail: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  ratingSection: { alignItems: 'center', marginBottom: 8 },
  rateLabel: { fontSize: 18, fontWeight: '600', marginBottom: 12 },
  stars: { flexDirection: 'row', gap: 8 },
});
