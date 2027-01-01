import { calendarDate } from './visitDate';

// Keep dates entered in older free-text forms readable.
export function displayDate(value: string, format: 'default' | 'home' = 'default') {
  const date = calendarDate(value);
  if (!date) return value || '日付未設定';
  const [year, month, day] = value.split('-');
  const weekday = '日月火水木金土'[date.getUTCDay()];
  if (format === 'home') return `${year}年${month}月${day}日(${weekday})`;
  return `${year}年${Number(month)}月${Number(day)}日（${weekday}）`;
}
