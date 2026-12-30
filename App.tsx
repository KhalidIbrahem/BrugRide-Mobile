import { Platform, StyleSheet, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { AuthProvider } from './src/context/AuthContext';
import { DispatchAlertProvider } from './src/context/DispatchAlertContext';
import { RideProvider } from './src/context/RideContext';
import AppNavigator from './src/navigation/AppNavigator';
import { DialogHost } from './src/components/Dialog';

export default function App() {
  return (
    <AuthProvider>
      <DispatchAlertProvider>
        <RideProvider>
          <View style={styles.page}>
            <View style={styles.frame}>
              <NavigationContainer documentTitle={{ formatter: () => 'BrugRide' }}>
                <AppNavigator />
              </NavigationContainer>
            </View>
          </View>
          <DialogHost />
        </RideProvider>
      </DispatchAlertProvider>
    </AuthProvider>
  );
}

const isWeb = Platform.OS === 'web';

const styles = StyleSheet.create({
  // On a computer screen the app keeps the width of a phone, centred
  page: isWeb ? { flex: 1, alignItems: 'center' } : { flex: 1 },
  frame: isWeb ? { flex: 1, width: '100%', maxWidth: 520 } : { flex: 1 },
});
