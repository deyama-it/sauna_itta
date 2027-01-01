import AsyncStorage from '@react-native-async-storage/async-storage';
import { patterns, type Pattern } from '../constants/appearance';
import { readMode, type DisplayMode } from '../utils/displayMode';

const key = '@sauna-itta/settings';
export type Settings = { mode: DisplayMode; pattern: Pattern; extras: Pattern[] };
export const defaults: Settings = { mode: 'system', pattern: 'blue', extras: [] };

export async function loadSettings(): Promise<Settings> {
  const raw = await AsyncStorage.getItem(key);
  if (!raw) return defaults;
  const data = JSON.parse(raw);
  const valid = (value: unknown): value is Pattern =>
    typeof value === 'string' && Object.hasOwn(patterns, value);
  const pattern = valid(data?.pattern) ? data.pattern : defaults.pattern;
  // Keep the selected design from versions without locks.
  const extras = Array.isArray(data?.extras) ? data.extras.filter(valid) : [pattern];
  return { mode: readMode(data), pattern, extras };
}

export const saveSettings = (settings: Settings) =>
  AsyncStorage.setItem(key, JSON.stringify(settings));
