import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { colors, darkColors, type Palette } from '../constants/appearance';
import { defaults, loadSettings, saveSettings, type Settings } from '../storage/settings';

type Context = Settings & {
  colors: Palette;
  update: (change: Partial<Settings>) => void;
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
  const light = create(colors);
  const dark = create(darkColors);
  return function useStyles() {
    return useSettings().dark ? dark : light;
  };
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    loadSettings().then(setSettings).catch(() => {
      setSettings(defaults);
      setError('設定を読み込めなかったため、初期設定で表示しています。');
    });
  }, []);

  if (!settings) return null;
  const update = async (change: Partial<Settings>) => {
    if (saving) return;
    const next = { ...settings, ...change };
    setSaving(true);
    setError(undefined);
    setSettings(next);
    try {
      await saveSettings(next);
    } catch {
      setSettings(settings);
      setError('設定を保存できませんでした。もう一度お試しください。');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsContext.Provider value={{
      ...settings, colors: settings.dark ? darkColors : colors, update, saving, error,
    }}>
      {children}
    </SettingsContext.Provider>
  );
}
