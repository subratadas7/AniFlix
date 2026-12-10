import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

function canUseStorage(): boolean {
  if (Platform.OS === 'web') {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  }
  return true;
}

export async function readStoredJson<T>(key: string): Promise<T | null> {
  if (!canUseStorage()) return null;
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function writeStoredJson<T>(key: string, value: T): Promise<boolean> {
  if (!canUseStorage()) return false;
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export async function removeStoredKeys(keys: string[]): Promise<void> {
  if (!canUseStorage()) return;
  try {
    await AsyncStorage.multiRemove(keys);
  } catch {
    // Ignore storage cleanup errors in non-critical paths
  }
}
