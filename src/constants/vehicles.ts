import { Vehicle, VehicleType } from '../types';

// The vehicle classes of brugride.be. Prices come from the server.
export const vehicles: Vehicle[] = [
  {
    type: 'sedan',
    name: 'Standard City Taxi',
    description: 'Mercedes E-Class / Skoda Superb',
    capacity: 4,
    luggage: 3,
    icon: 'car-outline',
  },
  {
    type: 'vip',
    name: 'VIP Chauffeur Executive',
    description: 'Mercedes-Benz S-Class / E-Class Exclusive',
    capacity: 3,
    luggage: 3,
    icon: 'diamond-outline',
  },
  {
    type: 'van',
    name: 'Luxury Minivan 8-Seater',
    description: 'Mercedes-Benz V-Class, extra luggage',
    capacity: 8,
    luggage: 8,
    icon: 'bus-outline',
  },
  {
    type: 'eco',
    name: '100% Eco Electric',
    description: 'Tesla Model Y, zero emissions',
    capacity: 4,
    luggage: 3,
    icon: 'leaf-outline',
  },
];

export const vehicleName = (type: VehicleType | string) =>
  vehicles.find((v) => v.type === type)?.name ?? 'Taxi';

export const CURRENCY = 'EUR';
