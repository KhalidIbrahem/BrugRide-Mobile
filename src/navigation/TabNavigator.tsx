import { useColorScheme } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import HomeScreen from '../screens/HomeScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import RideHistoryScreen from '../screens/history/RideHistoryScreen';
import DispatchScreen from '../screens/owner/DispatchScreen';
import { useAuth } from '../context/AuthContext';
import { Colors } from '../constants/theme';

const Tab = createBottomTabNavigator();

const tabIcons: Record<string, keyof typeof Ionicons.glyphMap> = {
  HomeTab: 'home',
  Activity: 'time',
  Dispatch: 'clipboard',
  ProfileTab: 'person',
};

export default function TabNavigator() {
  const scheme = useColorScheme();
  const { user } = useAuth();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;

  return (
    <Tab.Navigator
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
      {user?.role === 'owner' && (
        <Tab.Screen name="Dispatch" component={DispatchScreen} options={{ tabBarLabel: 'Dispatch' }} />
      )}
      <Tab.Screen name="ProfileTab" component={ProfileScreen} options={{ tabBarLabel: 'Account' }} />
    </Tab.Navigator>
  );
}
