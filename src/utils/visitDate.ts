import type { SaunaLog } from '../types/saunaLog';

export function localToday(now = new Date()) {
  return [
    String(now.getFullYear()).padStart(4, '0'),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
}

// Calendar arithmetic uses UTC so that local clock changes cannot shift weekdays.
export function calendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return;
  const date = new Date(value + 'T00:00:00Z');
  if (Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value) return date;
}

export function visitDateError(value: string, today = localToday()) {
  if (!value) return 'カレンダーから日付を選んでください';
  if (!calendarDate(value)) return '日付が正しくありません。カレンダーから選び直してください';
  if (value > today) return '未来の日付です。今日以前の日付を選んでください';
}

export function monthGrid(month: string) {
  const first = calendarDate(month + '-01')!;
  const end = new Date(first);
  end.setUTCMonth(first.getUTCMonth() + 1, 0);
  return Array.from({ length: first.getUTCDay() + end.getUTCDate() }, (_, i) => {
    const day = i - first.getUTCDay() + 1;
    return day > 0 ? month + '-' + String(day).padStart(2, '0') : null;
  });
}

export function shiftMonth(month: string, offset: number) {
  const date = calendarDate(month + '-01')!;
  date.setUTCMonth(date.getUTCMonth() + offset);
  return date.toISOString().slice(0, 7);
}

// Sort a display copy only. Facility suggestions still use creation order.
export function byVisitDate(logs: SaunaLog[], today = localToday()) {
  return logs.map(log => ({ log, key: visitDateError(log.date, today) ? '' : log.date }))
    .sort((a, b) => b.key.localeCompare(a.key) || b.log.createdAt.localeCompare(a.log.createdAt))
    .map(({ log }) => log);
}
