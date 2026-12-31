import { useColorScheme, ActivityIndicator, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { Colors } from '../constants/theme';

// Auth screens
import WelcomeScreen from '../screens/auth/WelcomeScreen';
import EmailLoginScreen from '../screens/auth/EmailLoginScreen';
import OTPVerifyScreen from '../screens/auth/OTPVerifyScreen';
import SetupProfileScreen from '../screens/auth/SetupProfileScreen';

// Main screens
import TabNavigator from './TabNavigator';

// Booking flow
import SelectDestinationScreen from '../screens/booking/SelectDestinationScreen';
import SelectVehicleScreen from '../screens/booking/SelectVehicleScreen';
import RideTrackingScreen from '../screens/booking/RideTrackingScreen';
import RideCompletedScreen from '../screens/booking/RideCompletedScreen';

// Profile screens
import EditProfileScreen from '../screens/profile/EditProfileScreen';
import PaymentMethodsScreen from '../screens/profile/PaymentMethodsScreen';
import SavedPlacesScreen from '../screens/profile/SavedPlacesScreen';

// History
import RideHistoryScreen from '../screens/history/RideHistoryScreen';

// Rates
import RatesScreen from '../screens/RatesScreen';

// Owner: dispatch and drivers
import OwnerRideScreen from '../screens/owner/OwnerRideScreen';
import AssignDriverScreen from '../screens/owner/AssignDriverScreen';
import DriversScreen from '../screens/owner/DriversScreen';
import DriverFormScreen from '../screens/owner/DriverFormScreen';
import PhoneBookingScreen from '../screens/owner/PhoneBookingScreen';

// Registered driver mode
import DriverRideScreen from '../screens/driver/DriverRideScreen';

// Safety
import SafetyScreen from '../screens/safety/SafetyScreen';
import EmergencyContactsScreen from '../screens/safety/EmergencyContactsScreen';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  const { isLoading, isAuthenticated, user } = useAuth();
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: c.background }}>
        <ActivityIndicator size="large" color={Colors.amber} />
      </View>
    );
  }

  const needsProfile = isAuthenticated && !user?.firstName;

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!isAuthenticated ? (
        <>
          <Stack.Screen name="Welcome" component={WelcomeScreen} />
          <Stack.Screen name="EmailLogin" component={EmailLoginScreen} />
          <Stack.Screen name="OTPVerify" component={OTPVerifyScreen} />
        </>
      ) : needsProfile ? (
        <Stack.Screen name="SetupProfile" component={SetupProfileScreen} />
      ) : (
        <>
          <Stack.Screen name="Main" component={TabNavigator} />
          <Stack.Screen name="SelectDestination" component={SelectDestinationScreen} options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="SelectVehicle" component={SelectVehicleScreen} />
          <Stack.Screen name="RideTracking" component={RideTrackingScreen} options={{ gestureEnabled: false }} />
          <Stack.Screen name="RideCompleted" component={RideCompletedScreen} options={{ gestureEnabled: false }} />
          <Stack.Screen name="EditProfile" component={EditProfileScreen} />
          <Stack.Screen name="PaymentMethods" component={PaymentMethodsScreen} />
          <Stack.Screen name="SavedPlaces" component={SavedPlacesScreen} />
          <Stack.Screen name="RideHistory" component={RideHistoryScreen} />
          <Stack.Screen name="Safety" component={SafetyScreen} />
          <Stack.Screen name="EmergencyContacts" component={EmergencyContactsScreen} />
          <Stack.Screen name="Rates" component={RatesScreen} />
          {(user?.role === 'driver' || user?.role === 'owner') && (
            <Stack.Screen name="DriverRide" component={DriverRideScreen} />
          )}
          {user?.role === 'owner' && (
            <>
              <Stack.Screen name="OwnerRide" component={OwnerRideScreen} />
              <Stack.Screen name="AssignDriver" component={AssignDriverScreen} />
              <Stack.Screen name="Drivers" component={DriversScreen} />
              <Stack.Screen name="DriverForm" component={DriverFormScreen} />
              <Stack.Screen name="PhoneBooking" component={PhoneBookingScreen} />
            </>
          )}
        </>
      )}
    </Stack.Navigator>
  );
}
