import { calendarDate } from './visitDate';

// Keep dates entered in older free-text forms readable.
export function displayDate(value: string, compact = false) {
  const date = calendarDate(value);
  if (!date) return value || '日付未設定';
  const [year, month, day] = value.split('-');
  if (compact) {
    const prefix = date.getUTCFullYear() === new Date().getFullYear() ? '' : `${year}\n`;
    return `${prefix}${month}/${day}`;
  }
  const weekday = '日月火水木金土'[date.getUTCDay()];
  return `${year}年${Number(month)}月${Number(day)}日（${weekday}）`;
}
