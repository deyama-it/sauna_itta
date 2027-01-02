import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { paletteFor, type Pattern, type Palette } from '../constants/appearance';
import { defaults, loadSettings, saveSettings, type Settings } from '../storage/settings';

import { PatternDialog, type PatternQuestion } from './PatternQuestion';
import { loadHistory, restoreProgress, setLogPatterns } from '../storage/saunaLogStorage';
import { Platform, useColorScheme } from 'react-native';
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
  askPattern: (editing: boolean) => Promise<boolean | undefined>;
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

  const [question, setQuestion] = useState<PatternQuestion>();
  const askPattern = (editing: boolean) => new Promise<boolean | undefined>(resolve => {
    if (Platform.OS !== 'web') return resolve(false);
    setQuestion({ editing, answer: apply => {
      setQuestion(undefined);
      resolve(apply);
    } });
  });

  const [total, setTotal] = useState(0);
  const [reward, showReward] = useState<Pattern>();
  const dark = isDark(settings?.mode ?? 'system', useColorScheme());
  const colors = useMemo(() => paletteFor(dark, settings?.pattern ?? 'blue'),
    [dark, settings?.pattern]);

  useEffect(() => {
    async function restore() {
      const saved = await loadSettings().catch(() => {
        setError('設定を読み込めなかったため、初期設定で表示しています。');
        return undefined;
      });
      try {
        const progress = await restoreProgress(saved?.pattern);
        setTotal(progress.total);
        if (progress.migrationFailed) {
          setError('過去の記録に柄を保存できませんでした。空き容量を確認して再読み込みしてください。');
        }
      } catch {
        setError('記録を読み込めませんでした。');
      }
      setSettings(saved ?? defaults);
    }
    void restore();
  }, []);

  if (!settings) return null;
  const update = async (change: Partial<Settings>) => {
    if (saving) return false;
    const next = { ...settings, ...change };
    setSaving(true);
    setError(undefined);
    try {
      let apply = false;
      if (next.pattern !== settings.pattern && (await loadHistory()).logs.length) {
        const answer = await askPattern(false);
        if (answer === undefined) return false;
        apply = answer;
        if (!apply) await setLogPatterns(settings.pattern);
      }
      await saveSettings(next);
      if (apply) {
        try {
          await setLogPatterns(next.pattern, true);
        } catch (cause) {
          await saveSettings(settings);
          throw cause;
        }
      }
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
      ...settings, dark, colors, update, askPattern, saving, error, total, reward, showReward,
      recorded(count) {
        setTotal(count);
        showReward(earned(count, settings.extras));
      },
    }}>
      {children}
      {question && <PatternDialog question={question} colors={colors} />}
    </SettingsContext.Provider>
  );
}
