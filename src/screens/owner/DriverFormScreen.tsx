import { View, Text, StyleSheet, useColorScheme, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { useState } from 'react';
import { Colors } from '../../constants/theme';
import { vehicles } from '../../constants/vehicles';
import { api, type DriverInput } from '../../services/api';
import type { OwnerDriver, VehicleType } from '../../types';
import ScreenHeader from '../../components/ScreenHeader';
import ActionButton from '../../components/ActionButton';
import Field from '../../components/Field';
import Chips from '../../components/Chips';
import { showDialog } from '../../components/Dialog';
import { driverFullName } from './ownerUi';

const CLASS_OPTIONS = vehicles.map((v) => ({ value: v.type, label: v.name }));

/**
 * Register a driver, or change one. Opened from a ride (`assignToRide`), the new driver
 * gets that ride as soon as they are saved.
 */
export default function DriverFormScreen({ navigation, route }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;
  const { driver, assignToRide } = (route.params ?? {}) as { driver?: OwnerDriver; assignToRide?: string };

  const [name, setName] = useState(driver ? driverFullName(driver) : '');
  const [phone, setPhone] = useState(driver?.phone ?? '');
  const [email, setEmail] = useState(driver?.email ?? '');
  const [vehicleMake, setMake] = useState(driver?.vehicleMake ?? '');
  const [vehicleModel, setModel] = useState(driver?.vehicleModel ?? '');
  const [vehicleColor, setColor] = useState(driver?.vehicleColor ?? '');
  const [licensePlate, setPlate] = useState(driver?.licensePlate ?? '');
  const [vehicleType, setType] = useState<VehicleType>(driver?.vehicleType ?? 'sedan');
  const [permitNumber, setPermit] = useState(driver?.permitNumber ?? '');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (saving) return;
    if (!name.trim() || !phone.trim()) {
      showDialog('Name and phone are needed', "Enter the driver's name and phone number.");
      return;
    }
    const data: DriverInput = {
      name: name.trim(), phone: phone.trim(), email: email.trim(),
      vehicleMake, vehicleModel, vehicleColor, licensePlate, vehicleType, permitNumber,
    };
    setSaving(true);
    try {
      const saved = driver ? await api.owner.updateDriver(driver.id, data) : await api.owner.addDriver(data);
      if (assignToRide) {
        await api.owner.assign(assignToRide, saved.id);
        // Back past the driver list to the ride itself
        navigation.pop(2);
        return;
      }
      navigation.goBack();
    } catch (e: any) {
      showDialog("We couldn't save the driver", e.message);
      setSaving(false);
    }
  };

  const setActive = async (isActive: boolean) => {
    try {
      await api.owner.updateDriver(driver!.id, { isActive });
      navigation.goBack();
    } catch (e: any) {
      showDialog("That didn't work", e.message);
    }
  };

  const remove = () => {
    showDialog(`Remove ${driverFullName(driver!)}?`, 'A driver who has already driven stays on record, switched off, so past rides still show who drove.', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.owner.removeDriver(driver!.id);
            navigation.goBack();
          } catch (e: any) {
            showDialog("We couldn't remove the driver", e.message);
          }
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: c.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScreenHeader title={driver ? 'Edit driver' : 'Register a driver'} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={[styles.lead, { color: c.textSecondary }]}>
          {assignToRide
            ? 'Customers see exactly what you enter here. When you save, this driver gets the ride.'
            : 'Customers see the name, car and number plate exactly as you enter them here.'}
        </Text>

        <Field label="Full name" value={name} onChangeText={setName} placeholder="First and last name" autoCapitalize="words" maxLength={120} />
        <Field label="Phone" value={phone} onChangeText={setPhone} placeholder="+32 ..." keyboardType="phone-pad" maxLength={50} />
        <Field
          label="Driver login email (optional)"
          value={email}
          onChangeText={setEmail}
          placeholder="driver@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          hint="When set, this driver can sign into BrugRide to see their assigned rides and stream live GPS."
          maxLength={254}
        />
        <Field label="Number plate" value={licensePlate} onChangeText={setPlate} placeholder="1-ABC-123" autoCapitalize="characters" maxLength={30} />
        <View style={styles.pair}>
          <View style={{ flex: 1 }}>
            <Field label="Car make" value={vehicleMake} onChangeText={setMake} placeholder="Mercedes" maxLength={60} />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Model" value={vehicleModel} onChangeText={setModel} placeholder="E-Class" maxLength={60} />
          </View>
        </View>
        <Field label="Colour" value={vehicleColor} onChangeText={setColor} placeholder="Black" maxLength={40} />

        <View style={{ gap: 6 }}>
          <Text style={[styles.label, { color: c.textSecondary }]}>Vehicle class</Text>
          <Chips options={CLASS_OPTIONS} value={vehicleType} onChange={setType} />
        </View>

        <Field
          label="Driver pass number (optional)"
          value={permitNumber}
          onChangeText={setPermit}
          placeholder="Number on the driver pass"
          hint="Shown to the customer next to the driver's name."
          maxLength={60}
        />

        <ActionButton
          label={saving ? 'Saving...' : assignToRide ? 'Save and give the ride' : 'Save driver'}
          variant="amber"
          onPress={save}
          style={{ borderRadius: 14, marginTop: 6 }}
        />

        {driver && !driver.isOwner && (
          <>
            <ActionButton
              label={driver.isActive ? 'Switch off: no new rides' : 'Switch on again'}
              variant="secondary"
              onPress={() => setActive(!driver.isActive)}
              style={{ borderRadius: 14 }}
            />
            <TouchableOpacity onPress={remove} style={styles.remove} accessibilityRole="button">
              <Text style={styles.removeText}>Remove this driver</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, gap: 14, paddingBottom: 48 },
  lead: { fontSize: 14, lineHeight: 20 },
  label: { fontSize: 13, fontWeight: '600' },
  pair: { flexDirection: 'row', gap: 12 },
  remove: { alignItems: 'center', padding: 12 },
  removeText: { color: '#dc2626', fontSize: 15, fontWeight: '600' },
});
