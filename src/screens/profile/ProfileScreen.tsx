import {
  View,
  Text,
  StyleSheet,
  useColorScheme,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';

type MenuItem = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  color?: string;
};

export default function ProfileScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const { user, signOut } = useAuth();

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ]);
  };

  const sections: { title: string; items: MenuItem[] }[] = [
    {
      title: 'Account',
      items: [
        { icon: 'person-outline', label: 'Edit Profile', onPress: () => navigation.navigate('EditProfile') },
        { icon: 'card-outline', label: 'Payment Methods', onPress: () => navigation.navigate('PaymentMethods') },
        { icon: 'bookmark-outline', label: 'Saved Places', onPress: () => navigation.navigate('SavedPlaces') },
      ],
    },
    {
      title: 'Rides',
      items: [
        { icon: 'time-outline', label: 'Ride History', onPress: () => navigation.navigate('RideHistory') },
      ],
    },
    {
      title: 'Safety',
      items: [
        { icon: 'shield-checkmark-outline', label: 'Safety Center', onPress: () => navigation.navigate('Safety') },
        { icon: 'people-outline', label: 'Emergency Contacts', onPress: () => navigation.navigate('EmergencyContacts') },
      ],
    },
    {
      title: 'General',
      items: [
        { icon: 'help-circle-outline', label: 'Help & Support', onPress: () => {} },
        { icon: 'document-text-outline', label: 'Terms of Service', onPress: () => {} },
        { icon: 'lock-closed-outline', label: 'Privacy Policy', onPress: () => {} },
        { icon: 'log-out-outline', label: 'Sign Out', onPress: handleSignOut, color: '#ef4444' },
      ],
    },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: c.background }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Profile header */}
      <View style={[styles.profileHeader, { borderBottomColor: c.border }]}>
        <View style={[styles.avatar, { backgroundColor: c.surface }]}>
          <Text style={[styles.avatarText, { color: Colors.amber }]}>
            {(user?.firstName?.[0] || '?').toUpperCase()}
          </Text>
        </View>
        <Text style={[styles.name, { color: c.text }]}>
          {user?.firstName || 'Guest'} {user?.lastName || ''}
        </Text>
        <Text style={[styles.phone, { color: c.textSecondary }]}>{user?.phone}</Text>
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={[styles.statValue, { color: c.text }]}>{user?.totalRides || 0}</Text>
            <Text style={[styles.statLabel, { color: c.textSecondary }]}>Rides</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: c.border }]} />
          <View style={styles.stat}>
            <Text style={[styles.statValue, { color: c.text }]}>{user?.rating?.toFixed(1) || '5.0'}</Text>
            <Text style={[styles.statLabel, { color: c.textSecondary }]}>Rating</Text>
          </View>
        </View>
      </View>

      {/* Menu sections */}
      {sections.map((section, si) => (
        <View key={si} style={styles.section}>
          <Text style={[styles.sectionTitle, { color: c.textSecondary }]}>{section.title}</Text>
          {section.items.map((item, ii) => (
            <TouchableOpacity
              key={ii}
              style={[styles.menuItem, { borderBottomColor: c.border }]}
              onPress={item.onPress}
              activeOpacity={0.6}
            >
              <Ionicons name={item.icon} size={22} color={item.color || c.text} />
              <Text style={[styles.menuLabel, { color: item.color || c.text }]}>{item.label}</Text>
              <Ionicons name="chevron-forward" size={18} color={c.textSecondary} />
            </TouchableOpacity>
          ))}
        </View>
      ))}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  profileHeader: {
    alignItems: 'center',
    paddingTop: 70,
    paddingBottom: 24,
    borderBottomWidth: 1,
  },
  avatar: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  avatarText: { fontSize: 28, fontWeight: '800' },
  name: { fontSize: 22, fontWeight: '700' },
  phone: { fontSize: 14, marginTop: 4 },
  statsRow: { flexDirection: 'row', marginTop: 20, gap: 32, alignItems: 'center' },
  stat: { alignItems: 'center' },
  statValue: { fontSize: 20, fontWeight: '700' },
  statLabel: { fontSize: 12, marginTop: 2 },
  statDivider: { width: 1, height: 32 },
  section: { paddingHorizontal: 20, paddingTop: 20 },
  sectionTitle: { fontSize: 13, fontWeight: '600', textTransform: 'uppercase', marginBottom: 8 },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    gap: 14,
    borderBottomWidth: 0.5,
  },
  menuLabel: { flex: 1, fontSize: 16, fontWeight: '500' },
});
