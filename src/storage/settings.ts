import AsyncStorage from '@react-native-async-storage/async-storage';
import { patterns, type Pattern } from '../constants/appearance';

const key = '@sauna-itta/settings';
export type Settings = { dark: boolean; pattern: Pattern };
export const defaults: Settings = { dark: false, pattern: 'blue' };

export async function loadSettings(): Promise<Settings> {
  const raw = await AsyncStorage.getItem(key);
  if (!raw) return defaults;
  const data = JSON.parse(raw);
  return {
    dark: data?.dark === true,
    pattern: typeof data?.pattern === 'string' && Object.hasOwn(patterns, data.pattern)
      ? data.pattern : defaults.pattern,
  };
}

export const saveSettings = (settings: Settings) =>
  AsyncStorage.setItem(key, JSON.stringify(settings));
