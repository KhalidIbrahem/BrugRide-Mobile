import { Platform } from 'react-native';

export const Colors = {
  amber: '#f59e0b',
  amberLight: 'rgba(245, 158, 11, 0.1)',
  light: {
    background: '#ffffff',
    surface: '#f5f5f5',
    card: '#ffffff',
    text: '#171717',
    textSecondary: '#737373',
    border: '#e5e5e5',
    navBackground: 'rgba(255, 255, 255, 0.95)',
  },
  dark: {
    background: '#0a0a0a',
    surface: '#171717',
    card: '#1a1a1a',
    text: '#ffffff',
    textSecondary: '#a3a3a3',
    border: '#262626',
    navBackground: 'rgba(0, 0, 0, 0.95)',
  },
};

export const PHONE_NUMBER = '+32478085673';
export const EMAIL = 'info@brugride.be';
export const WHATSAPP_URL = `https://wa.me/${PHONE_NUMBER}?text=I'm%20interested%20in%20booking%20a%20taxi`;

/** Space above screen headers: the status bar on phones, a small margin in the browser. */
export const TOP_INSET = Platform.OS === 'web' ? 20 : 60;
