import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { paletteFor, type Pattern, type Palette } from '../constants/appearance';
import { defaults, loadSettings, saveSettings, type Settings } from '../storage/settings';

import { loadHistory } from '../storage/saunaLogStorage';
import { useColorScheme } from 'react-native';
import { isDark } from '../utils/displayMode';
import { earned } from '../utils/unlocks';

type Context = Settings & {
  dark: boolean;
  colors: Palette;
  total: number;
  recorded: (count: number) => void;
  reward?: Pattern;
  showReward: (key?: Pattern) => void;
  update: (change: Partial<Settings>) => Promise<boolean>;
  saving: boolean;
  error?: string;
};

const SettingsContext = createContext<Context | null>(null);

export function useSettings() {
  const value = useContext(SettingsContext);
  if (!value) throw new Error('Missing SettingsProvider');
  return value;
}

export function themedStyles<T>(create: (palette: Palette) => T) {

  return function useStyles() {
    const { colors } = useSettings();
    return useMemo(() => create(colors), [colors]);
  };
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  const [total, setTotal] = useState(0);
  const [reward, showReward] = useState<Pattern>();
  const dark = isDark(settings?.mode ?? 'system', useColorScheme());
  const colors = useMemo(() => paletteFor(dark, settings?.pattern ?? 'blue'),
    [dark, settings?.pattern]);

  useEffect(() => {
    loadHistory().then(history => setTotal(n => Math.max(n, history.total)))
      .catch(() => setError('記録回数を読み込めませんでした。'));
    loadSettings().then(setSettings).catch(() => {
      setSettings(defaults);
      setError('設定を読み込めなかったため、初期設定で表示しています。');
    });
  }, []);

  if (!settings) return null;
  const update = async (change: Partial<Settings>) => {
    if (saving) return false;
    const next = { ...settings, ...change };
    setSaving(true);
    setError(undefined);
    try {
      await saveSettings(next);
      setSettings(next);
      return true;
    } catch {
      setError('設定を保存できませんでした。もう一度お試しください。');
      return false;
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsContext.Provider value={{
      ...settings, dark, colors, update, saving, error, total, reward, showReward,
      recorded(count) {
        setTotal(count);
        showReward(earned(count, settings.extras));
      },
    }}>
      {children}
    </SettingsContext.Provider>
  );
}
