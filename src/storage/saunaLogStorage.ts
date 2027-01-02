import { patterns, type Pattern } from '../constants/patterns';
import { moodOptions, saunaTypeOptions, setCountOptions } from '../constants/saunaOptions';
import { visitDateError } from '../utils/visitDate';
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { SaunaLog, SaunaLogInput } from '../types/saunaLog';

const STORAGE_KEY = '@sauna-itta/sauna-logs';

const sortByNewest = (logs: SaunaLog[]): SaunaLog[] =>
  [...logs].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

type History = { logs: SaunaLog[]; total: number; unreadable: unknown[] };

async function saveSaunaLogs({ logs, total, unreadable }: History) {
  const stored = [...sortByNewest(logs), ...unreadable];
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ logs: stored, total }));
}

const createId = (): string =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

const nonEmpty = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

function parseLog(value: unknown): SaunaLog | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return;
  const log = value as Record<string, unknown>;
  // Keep invalid visit dates editable. Older records may lack updatedAt.
  if (!nonEmpty(log.id) || !nonEmpty(log.createdAt) || !nonEmpty(log.facilityName)
    || typeof log.date !== 'string'
    || (log.updatedAt !== undefined && !nonEmpty(log.updatedAt))
    || !moodOptions.some(option => option.value === log.mood)
    || (log.memo !== undefined && typeof log.memo !== 'string')
    || (log.setCount !== undefined && !setCountOptions.some(option => option.value === log.setCount))
    || (log.saunaType !== undefined && !saunaTypeOptions.some(option => option.value === log.saunaType))
    || (log.pattern !== undefined && (typeof log.pattern !== 'string' || !Object.hasOwn(patterns, log.pattern)))
  ) return;
  return { ...log, updatedAt: log.updatedAt ?? log.createdAt } as SaunaLog;
}

async function readHistory(): Promise<History> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  const data = raw === null ? [] : JSON.parse(raw);
  const rows = Array.isArray(data) ? data : data?.logs;
  const total = Array.isArray(data) ? data.length : data?.total;
  if (!Array.isArray(rows) || !Number.isSafeInteger(total) || total < rows.length) {
    throw new Error('保存されたサウナ記録の形式が正しくありません。');
  }

  const logs: SaunaLog[] = [];
  const unreadable: unknown[] = [];
  // An edit or deletion cannot safely target a non-unique ID.
  const ids = new Set<string>();
  const duplicates = new Set<string>();
  for (const log of rows) {
    if (!nonEmpty(log?.id)) continue;
    if (ids.has(log.id)) duplicates.add(log.id);
    ids.add(log.id);
  }
  for (const row of rows) {
    const log = parseLog(row);
    if (log && !duplicates.has(log.id)) logs.push(log);
    else unreadable.push(row);
  }
  return { logs: sortByNewest(logs), total, unreadable };
}

export async function loadHistory() {
  const { logs, total, unreadable } = await readHistory();
  return { logs, total, unreadableCount: unreadable.length };
}

async function writePatterns(history: History, pattern: Pattern, overwrite: boolean) {
  const { logs } = history;
  const changed = logs.map(log =>
    (overwrite || !log.pattern) && log.pattern !== pattern ? { ...log, pattern } : log);
  if (changed.some((log, i) => log !== logs[i])) await saveSaunaLogs({ ...history, logs: changed });
}

// A failed migration must not undo progress that was successfully read.
export async function restoreProgress(pattern: Pattern) {
  const history = await readHistory();
  try {
    await writePatterns(history, pattern, false);
  } catch {
    return { total: history.total, migrationFailed: true };
  }
  return { total: history.total, migrationFailed: false };
}

export async function setLogPatterns(pattern: Pattern, overwrite = false) {
  // Re-read after the user answers to preserve changes made while the dialog was open.
  await writePatterns(await readHistory(), pattern, overwrite);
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
  const history = await readHistory();
  const { logs, total } = history;
  const now = new Date().toISOString();
  const newLog: SaunaLog = {
    ...input,
    pattern,
    id: createId(),
    createdAt: now,
    updatedAt: now,
  };

  await saveSaunaLogs({ ...history, logs: [newLog, ...logs], total: total + 1 });
  return { log: newLog, total: total + 1 };
};

export class LogConflictError extends Error {}

// Pattern changes can leave updatedAt unchanged.
const editFields: (keyof SaunaLog)[] = [
  'createdAt', 'updatedAt', 'date', 'facilityName', 'mood', 'setCount', 'saunaType', 'memo', 'pattern',
];

export const updateSaunaLog = async (
  original: SaunaLog,
  input: SaunaLogInput,
  pattern?: Pattern,
): Promise<SaunaLog> => {
  const error = visitDateError(input.date);
  if (error) throw new Error(error);
  const history = await readHistory();
  const { id } = original;
  const existingLog = history.logs.find((log) => log.id === id);

  if (!existingLog) {
    throw new LogConflictError('記録が見つかりません。削除された可能性があるため保存を中止しました。必要な入力内容を控えてからホームに戻ってください。');
  }
  if (editFields.some(field => existingLog[field] !== original[field])) {
    throw new LogConflictError('編集中に記録が変更されたため保存を中止しました。必要な入力内容を控えてから記録を開き直してください。');
  }

  const updatedLog: SaunaLog = {
    ...existingLog,
    ...input,
    pattern: pattern ?? existingLog.pattern,
    id,
    updatedAt: new Date().toISOString(),
  };

  await saveSaunaLogs({
    ...history,
    logs: history.logs.map((log) => (log.id === id ? updatedLog : log)),
  });

  return updatedLog;
};

export const deleteSaunaLog = async (id: string): Promise<void> => {
  const history = await readHistory();
  await saveSaunaLogs({ ...history, logs: history.logs.filter((log) => log.id !== id) });
};
