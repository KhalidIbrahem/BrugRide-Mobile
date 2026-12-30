import { Platform, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { showDialog } from '../components/Dialog';
import { sanitizeDialNumber } from '../utils/phone';

/** Opens the phone's share sheet; in a browser without one, copies the text instead. */
export async function shareText(message: string, copiedNote: string) {
  try {
    if (Platform.OS === 'web' && !(navigator as any).share) {
      await Clipboard.setStringAsync(message);
      showDialog('Copied', copiedNote);
      return;
    }
    await Share.share({ message });
  } catch (e: any) {
    if (e?.name !== 'AbortError') showDialog('Details', message);
  }
}

/** A phone number as wa.me wants it: sanitized digits only, with the country code. Belgian numbers may start with 0. */
export function whatsappNumber(phone: string): string | null {
  const clean = sanitizeDialNumber(phone);
  if (!clean) return null;
  const digits = clean.replace(/^\+/, '');
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.startsWith('0')) return `32${digits.slice(1)}`;
  return digits;
}

const brugesDay = (at: string | number) =>
  new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Europe/Brussels' });

/** The time for a ride of today, and the date with the time for an older one. */
export const stamp = (at: string) =>
  brugesDay(at) === brugesDay(Date.now()) ? clock(at) : `${brugesDay(at)}, ${clock(at)}`;

/** Time of day in Bruges on the 24-hour clock, the same as in BrugRide's emails and ride links. */
export const clock = (at: string) =>
  new Date(at).toLocaleTimeString('en-GB', {
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Brussels',
  });
