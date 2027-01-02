import type { Pattern } from '../constants/appearance';
import { visitDateError } from '../utils/visitDate';
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { SaunaLog, SaunaLogInput } from '../types/saunaLog';

const STORAGE_KEY = '@sauna-itta/sauna-logs';

const sortByNewest = (logs: SaunaLog[]): SaunaLog[] =>
  [...logs].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

const saveSaunaLogs = async (logs: SaunaLog[], total: number): Promise<void> => {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ logs: sortByNewest(logs), total }));
};

const createId = (): string =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

type History = { logs: SaunaLog[]; total: number };

export async function loadHistory(): Promise<History> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  const data = raw === null ? [] : JSON.parse(raw);
  // Legacy arrays become a counted history on the first successful write.
  if (Array.isArray(data)) return { logs: sortByNewest(data), total: data.length };
  if (!Array.isArray(data?.logs) || !Number.isSafeInteger(data.total) || data.total < data.logs.length) {
    throw new Error('保存されたサウナ記録の形式が正しくありません。');
  }
  return { logs: sortByNewest(data.logs), total: data.total };
}

async function writePatterns({ logs, total }: History, pattern: Pattern, overwrite: boolean) {
  const changed = logs.map(log =>
    (overwrite || !log.pattern) && log.pattern !== pattern ? { ...log, pattern } : log);
  if (changed.some((log, i) => log !== logs[i])) await saveSaunaLogs(changed, total);
}

// A failed migration must not undo progress that was successfully read.
export async function restoreProgress(pattern?: Pattern) {
  const history = await loadHistory();
  if (pattern) {
    try {
      await writePatterns(history, pattern, false);
    } catch {
      return { total: history.total, migrationFailed: true };
    }
  }
  return { total: history.total, migrationFailed: false };
}

export async function setLogPatterns(pattern: Pattern, overwrite = false) {
  // Re-read after the user answers to preserve changes made while the dialog was open.
  await writePatterns(await loadHistory(), pattern, overwrite);
}

export const getSaunaLogs = async () => (await loadHistory()).logs;

export const getSaunaLogById = async (
  id: string,
): Promise<SaunaLog | undefined> => {
  const logs = await getSaunaLogs();
  return logs.find((log) => log.id === id);
};

export const createSaunaLog = async (
  input: SaunaLogInput,
  pattern: Pattern = 'blue',
): Promise<{ log: SaunaLog; total: number }> => {
  const error = visitDateError(input.date);
  if (error) throw new Error(error);
  const { logs, total } = await loadHistory();
  const now = new Date().toISOString();
  const newLog: SaunaLog = {
    ...input,
    pattern,
    id: createId(),
    createdAt: now,
    updatedAt: now,
  };

  await saveSaunaLogs([newLog, ...logs], total + 1);
  return { log: newLog, total: total + 1 };
};

export const updateSaunaLog = async (
  id: string,
  input: SaunaLogInput,
  pattern?: Pattern,
): Promise<SaunaLog> => {
  const error = visitDateError(input.date);
  if (error) throw new Error(error);
  const { logs, total } = await loadHistory();
  const existingLog = logs.find((log) => log.id === id);

  if (!existingLog) {
    throw new Error('更新するサウナ記録が見つかりません。');
  }

  const updatedLog: SaunaLog = {
    ...existingLog,
    ...input,
    pattern: pattern ?? existingLog.pattern,
    id,
    updatedAt: new Date().toISOString(),
  };

  await saveSaunaLogs(
    logs.map((log) => (log.id === id ? updatedLog : log)),
    total,
  );

  return updatedLog;
};

export const deleteSaunaLog = async (id: string): Promise<void> => {
  const { logs, total } = await loadHistory();
  await saveSaunaLogs(logs.filter((log) => log.id !== id), total);
};
