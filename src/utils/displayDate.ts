// Keep dates entered in older free-text forms readable.
export function displayDate(value: string, compact = false) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return value;
  const [, year, month, day] = match;
  const date = new Date(value + 'T12:00:00');
  if (isNaN(date.getTime()) || date.getDate() !== Number(day)) return value;
  if (compact) {
    const prefix = date.getFullYear() === new Date().getFullYear() ? '' : `${year}\n`;
    return `${prefix}${month}/${day}`;
  }
  const weekday = '日月火水木金土'[date.getDay()];
  return `${year}年${Number(month)}月${Number(day)}日（${weekday}）`;
}
