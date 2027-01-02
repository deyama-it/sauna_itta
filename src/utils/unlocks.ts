import { codeError } from './inputLimits';
import type { Pattern } from '../constants/appearance';

export const goals = {
  blue: 0, red: 0, dots: 1, check: 3, waves: 5, heat: 10, oropo: 15, paw: 22, spring: 30,
  heart: null, office: null,
} satisfies Record<Pattern, number | null>;

const keys = Object.keys(goals) as Pattern[];

export function available(key: Pattern, total: number, extras: Pattern[]) {
  const goal = goals[key];
  return extras.includes(key) || (goal !== null && total >= goal);
}

export function unlockedCount(total: number, extras: Pattern[]) {
  return keys.filter(key => available(key, total, extras)).length;
}

export function progress(total: number, extras: Pattern[]) {
  const locked = keys.filter(key => !available(key, total, extras));
  const next = locked.find(key => goals[key] !== null);
  if (next) return `あと${goals[next]! - total}回の記録で新しいデザインが！`;
  return locked.length ? '記録で手に入るデザインはすべて解放しました！' : 'すべてのデザインが使えます！';
}

export function earned(total: number, extras: Pattern[]) {
  return keys.find(key => total > 0 && goals[key] === total && !extras.includes(key));
}

// A local game mechanic. Never store the submitted text.
export async function redeem(input: string): Promise<Pattern | undefined> {
  if (!input || codeError(input)) return;
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const hex = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('');
  if (hex === '103a5cf2d7ba86deaf251a21dcf65b3ef845098a9b2a400cddf3d44e9ee58866') return 'heart';
  if (hex === '5bd762bed8a5f3f1459834609f4e832afcb816f2fbe9b2dd051c215d27a1b8b0') return 'office';
}
