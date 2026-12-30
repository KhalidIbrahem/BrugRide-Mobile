import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const TOKEN_KEY = 'brugride_auth_token';
const USER_KEY = 'brugride_user';
const ONBOARDED_KEY = 'brugride_onboarded';

async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    localStorage.setItem(key, value);
  } else {
    await SecureStore.setItemAsync(key, value);
  }
}

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    return localStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

async function deleteItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    localStorage.removeItem(key);
  } else {
    await SecureStore.deleteItemAsync(key);
  }
}

export async function saveToken(token: string) {
  await setItem(TOKEN_KEY, token);
}

export async function getToken(): Promise<string | null> {
  return getItem(TOKEN_KEY);
}

export async function deleteToken() {
  await deleteItem(TOKEN_KEY);
}

export async function saveUser(user: object) {
  await setItem(USER_KEY, JSON.stringify(user));
}

export async function getUser() {
  const data = await getItem(USER_KEY);
  if (!data) return null;
  try {
    const parsed = JSON.parse(data);
    if (!parsed || typeof parsed !== 'object') {
      await deleteItem(USER_KEY);
      return null;
    }
    return parsed;
  } catch {
    await deleteItem(USER_KEY);
    return null;
  }
}

export async function deleteUser() {
  await deleteItem(USER_KEY);
}

export async function setOnboarded() {
  await setItem(ONBOARDED_KEY, 'true');
}

export async function hasOnboarded(): Promise<boolean> {
  const val = await getItem(ONBOARDED_KEY);
  return val === 'true';
}
