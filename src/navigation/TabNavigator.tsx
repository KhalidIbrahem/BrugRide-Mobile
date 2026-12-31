import { useColorScheme } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import HomeScreen from '../screens/HomeScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import RideHistoryScreen from '../screens/history/RideHistoryScreen';
import DispatchScreen from '../screens/owner/DispatchScreen';
import DriverHomeScreen from '../screens/driver/DriverHomeScreen';
import { useAuth } from '../context/AuthContext';
import { useDispatchAlert } from '../context/DispatchAlertContext';
import { Colors } from '../constants/theme';

const Tab = createBottomTabNavigator();

const tabIcons: Record<string, keyof typeof Ionicons.glyphMap> = {
  HomeTab: 'home',
  Activity: 'time',
  Dispatch: 'clipboard',
  DriverTab: 'car-sport',
  ProfileTab: 'person',
};

export default function TabNavigator() {
  const scheme = useColorScheme();
  const { user } = useAuth();
  const { waitingCount } = useDispatchAlert();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const isOwner = user?.role === 'owner';
  const isDriver = user?.role === 'driver';

  return (
    <Tab.Navigator
      initialRouteName={isOwner ? 'Dispatch' : isDriver ? 'DriverTab' : 'HomeTab'}
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, size }) => (
          <Ionicons
            name={tabIcons[route.name]}
            size={size}
            color={focused ? Colors.amber : c.textSecondary}
          />
        ),
        tabBarActiveTintColor: Colors.amber,
        tabBarInactiveTintColor: c.textSecondary,
        tabBarStyle: {
          backgroundColor: c.navBackground,
          borderTopColor: c.border,
          paddingBottom: 8,
          paddingTop: 8,
          height: 88,
        },
        headerShown: false,
      })}
    >
      <Tab.Screen name="HomeTab" component={HomeScreen} options={{ tabBarLabel: 'Home' }} />
      <Tab.Screen name="Activity" component={RideHistoryScreen} options={{ tabBarLabel: 'Activity' }} />
      {isOwner && (
        <Tab.Screen
          name="Dispatch"
          component={DispatchScreen}
          options={{
            tabBarLabel: 'Dispatch',
            tabBarBadge: waitingCount > 0 ? waitingCount : undefined,
            tabBarBadgeStyle: { backgroundColor: '#dc2626', color: '#fff', fontWeight: '700' },
          }}
        />
      )}
      {isDriver && (
        <Tab.Screen
          name="DriverTab"
          component={DriverHomeScreen}
          options={{ tabBarLabel: 'Driver' }}
        />
      )}
      <Tab.Screen name="ProfileTab" component={ProfileScreen} options={{ tabBarLabel: 'Account' }} />
    </Tab.Navigator>
  );
}
