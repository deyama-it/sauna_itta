import { moodOptions, saunaTypeOptions, setCountOptions } from '../constants/saunaOptions';
import type { SaunaLog } from '../types/saunaLog';

export function generateXPostText(log: SaunaLog, includeMemo = false): string {
  const mood = moodOptions.find(option => option.value === log.mood);
  const count = setCountOptions.find(option => option.value === log.setCount && option.value !== 'unknown');
  const type = saunaTypeOptions.find(option => option.value === log.saunaType && option.value !== 'unknown');
  const memo = includeMemo ? log.memo?.trim() : '';

  const lines = ['今日のサ活は', `${log.facilityName} で`];
  if (type && count) lines.push(`${type.label} を ${count.label}、`);
  else if (type) lines.push(`${type.label}で`);
  else if (count) lines.push(`${count.label}、`);
  if (mood) lines.push(`${mood.icon} ${mood.label}！`);
  if (memo) lines.push('', memo);
  lines.push('', '#サウナ行った #サ活 #ととのい');
  return lines.join('\n');
}
