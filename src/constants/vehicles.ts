import { Vehicle } from '../types';

export const vehicles: Vehicle[] = [
  {
    type: 'standard',
    name: 'BrugRide Standard',
    description: 'Affordable rides for everyday travel',
    capacity: 4,
    priceMultiplier: 1.0,
    eta: 5,
    icon: 'car-outline',
  },
  {
    type: 'comfort',
    name: 'BrugRide Comfort',
    description: 'Spacious cars with top-rated drivers',
    capacity: 4,
    priceMultiplier: 1.4,
    eta: 8,
    icon: 'car-sport-outline',
  },
  {
    type: 'vip',
    name: 'BrugRide VIP',
    description: 'Premium vehicles for executive travel',
    capacity: 3,
    priceMultiplier: 2.0,
    eta: 10,
    icon: 'diamond-outline',
  },
];

export const BASE_FARE = 3.5;
export const PER_KM_RATE = 1.8;
export const PER_MIN_RATE = 0.3;
export const MINIMUM_FARE = 6.0;
export const CURRENCY = 'EUR';
