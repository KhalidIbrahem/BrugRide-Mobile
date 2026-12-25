import { NavigationContainer } from '@react-navigation/native';
import { AuthProvider } from './src/context/AuthContext';
import { RideProvider } from './src/context/RideContext';
import AppNavigator from './src/navigation/AppNavigator';

export default function App() {
  return (
    <AuthProvider>
      <RideProvider>
        <NavigationContainer>
          <AppNavigator />
        </NavigationContainer>
      </RideProvider>
    </AuthProvider>
  );
}
