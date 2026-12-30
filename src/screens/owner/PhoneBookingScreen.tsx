import { View, Text, StyleSheet, useColorScheme, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useEffect, useState } from 'react';
import { Colors } from '../../constants/theme';
import { vehicles } from '../../constants/vehicles';
import { api } from '../../services/api';
import type { OwnerDriver, VehicleType } from '../../types';
import ScreenHeader from '../../components/ScreenHeader';
import ActionButton from '../../components/ActionButton';
import Field from '../../components/Field';
import Chips from '../../components/Chips';
import { showDialog } from '../../components/Dialog';
import { driverFullName } from './ownerUi';

const CLASS_OPTIONS = vehicles.map((v) => ({ value: v.type, label: v.name }));
const LATER = 'later';

/** A booking the owner takes by phone, so that this customer also sees who is driving. */
export default function PhoneBookingScreen({ navigation }: any) {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? Colors.dark : Colors.light;

  const [customerName, setName] = useState('');
  const [customerPhone, setPhone] = useState('');
  const [customerEmail, setEmail] = useState('');
  const [pickupAddress, setPickup] = useState('');
  const [dropoffAddress, setDropoff] = useState('');
  const [vehicleType, setType] = useState<VehicleType>('sedan');
  const [fare, setFare] = useState('');
  const [note, setNote] = useState('');
  const [driverId, setDriverId] = useState<string>(LATER);
  const [drivers, setDrivers] = useState<OwnerDriver[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api.owner.drivers()
      .then((list) => !cancelled && setDrivers(list.filter((d) => d.isActive)))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const driverOptions = [
    { value: LATER, label: 'Decide later' },
    ...drivers.map((d) => ({ value: d.id, label: driverFullName(d) })),
  ];

  const save = async () => {
    if (saving) return;
    const price = fare.trim() ? Number(fare.replace(',', '.')) : undefined;
    const missing =
      !customerName.trim() ? "the customer's name"
      : !customerPhone.trim() ? "the customer's phone number"
      : !pickupAddress.trim() ? 'the pickup address'
      : !dropoffAddress.trim() ? 'the destination'
      : null;
    if (missing) {
      showDialog('Something is missing', `Enter ${missing}.`);
      return;
    }
    if (price !== undefined && !(price >= 0)) {
      showDialog('Check the price', 'Enter the price as a number, for example 65.');
      return;
    }

    setSaving(true);
    try {
      const ride = await api.owner.phoneBooking({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim() || undefined,
        pickupAddress: pickupAddress.trim(),
        dropoffAddress: dropoffAddress.trim(),
        vehicleType,
        fare: price,
        note: note.trim() || undefined,
        driverId: driverId === LATER ? undefined : driverId,
      });
      if (ride.warning) showDialog('Booking saved, but without a driver', ride.warning);
      navigation.replace('OwnerRide', { rideId: ride.id });
    } catch (e: any) {
      showDialog("We couldn't save the booking", e.message);
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: c.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScreenHeader title="Phone booking" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={[styles.lead, { color: c.textSecondary }]}>
          After saving you get a link to send to the customer. It shows who is driving, the car and the number plate.
        </Text>

        <Field label="Customer name" value={customerName} onChangeText={setName} placeholder="Name" autoCapitalize="words" maxLength={120} />
        <Field label="Customer phone" value={customerPhone} onChangeText={setPhone} placeholder="+32 ..." keyboardType="phone-pad" maxLength={50} />
        <Field
          label="Customer email (optional)"
          value={customerEmail}
          onChangeText={setEmail}
          placeholder="name@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          maxLength={254}
          hint="With an email, the driver details are sent to the customer automatically."
        />
        <Field label="Pickup" value={pickupAddress} onChangeText={setPickup} placeholder="Address, hotel or station" maxLength={300} />
        <Field label="Destination" value={dropoffAddress} onChangeText={setDropoff} placeholder="Address or airport" maxLength={300} />

        <View style={{ gap: 6 }}>
          <Text style={[styles.label, { color: c.textSecondary }]}>Vehicle class</Text>
          <Chips options={CLASS_OPTIONS} value={vehicleType} onChange={setType} />
        </View>

        <Field
          label="Price agreed, in euro (optional)"
          value={fare}
          onChangeText={setFare}
          placeholder="65"
          keyboardType="decimal-pad"
          maxLength={12}
        />
        <Field label="Note (optional)" value={note} onChangeText={setNote} placeholder="Pickup time, flight number, luggage" maxLength={300} />

        <View style={{ gap: 6 }}>
          <Text style={[styles.label, { color: c.textSecondary }]}>Driver</Text>
          <Chips options={driverOptions} value={driverId} onChange={setDriverId} />
          <Text style={[styles.hint, { color: c.textSecondary }]}>
            Is the driver not in the list? Save first, then register them from the ride.
          </Text>
        </View>

        <ActionButton
          label={saving ? 'Saving...' : 'Save booking'}
          variant="amber"
          onPress={save}
          style={{ borderRadius: 14, marginTop: 6 }}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, gap: 14, paddingBottom: 48 },
  lead: { fontSize: 14, lineHeight: 20 },
  label: { fontSize: 13, fontWeight: '600' },
  hint: { fontSize: 12, lineHeight: 17 },
});
