import {
  View,
  Text,
  StyleSheet,
  useColorScheme,
  TouchableOpacity,
  ScrollView,
  Linking,
} from 'react-native';
import { useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, PHONE_NUMBER, TOP_INSET, WHATSAPP_URL } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { showDialog } from '../../components/Dialog';

type MenuItem = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  color?: string;
};

export default function ProfileScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const { user, signOut, deleteAccount, refreshUser } = useAuth();

  useFocusEffect(useCallback(() => {
    refreshUser();
  }, [refreshUser]));

  const handleSignOut = () => {
    showDialog('Sign out?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: signOut },
    ]);
  };

  const handleDelete = () => {
    showDialog(
      'Delete your account?',
      'This permanently deletes your profile, saved places, emergency contacts and ride history.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete account',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAccount();
            } catch (e: any) {
              showDialog("We couldn't delete your account", e.message);
            }
          },
        },
      ]
    );
  };

  const sections: { title: string; items: MenuItem[] }[] = [
    {
      title: 'Account',
      items: [
        { icon: 'person-outline', label: 'Edit Profile', onPress: () => navigation.navigate('EditProfile') },
        { icon: 'card-outline', label: 'Payment', onPress: () => navigation.navigate('PaymentMethods') },
        { icon: 'bookmark-outline', label: 'Saved Places', onPress: () => navigation.navigate('SavedPlaces') },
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
      title: 'Help',
      items: [
        { icon: 'pricetag-outline', label: 'Rates & tours', onPress: () => navigation.navigate('Rates') },
        { icon: 'call-outline', label: 'Call BrugRide', onPress: () => Linking.openURL(`tel:${PHONE_NUMBER}`) },
        { icon: 'logo-whatsapp', label: 'WhatsApp', onPress: () => Linking.openURL(WHATSAPP_URL) },
        { icon: 'help-circle-outline', label: 'Contact us', onPress: () => Linking.openURL('https://www.brugride.be/contact') },
      ],
    },
    {
      title: '',
      items: [
        { icon: 'log-out-outline', label: 'Sign Out', onPress: handleSignOut },
        { icon: 'trash-outline', label: 'Delete Account', onPress: handleDelete, color: '#dc2626' },
      ],
    },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: c.background }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.profileHeader, { borderBottomColor: c.border }]}>
        <View style={[styles.avatar, { backgroundColor: c.surface }]}>
          <Text style={[styles.avatarText, { color: Colors.amber }]}>
            {(user?.firstName?.[0] || '?').toUpperCase()}
          </Text>
        </View>
        <Text style={[styles.name, { color: c.text }]}>
          {user?.firstName} {user?.lastName}
        </Text>
        <Text style={[styles.email, { color: c.textSecondary }]}>{user?.email}</Text>
        <Text style={[styles.rides, { color: c.textSecondary }]}>
          {user?.totalRides || 0} {user?.totalRides === 1 ? 'ride' : 'rides'}
        </Text>
      </View>

      {sections.map((section, si) => (
        <View key={si} style={styles.section}>
          {!!section.title && <Text style={[styles.sectionTitle, { color: c.textSecondary }]}>{section.title}</Text>}
          {section.items.map((item) => (
            <TouchableOpacity
              key={item.label}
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
    paddingTop: TOP_INSET + 10,
    paddingBottom: 24,
    borderBottomWidth: 1,
  },
  avatar: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  avatarText: { fontSize: 28, fontWeight: '800' },
  name: { fontSize: 22, fontWeight: '700' },
  email: { fontSize: 14, marginTop: 4 },
  rides: { fontSize: 14, marginTop: 12 },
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
