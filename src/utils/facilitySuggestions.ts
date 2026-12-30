import type { SaunaLog } from '../types/saunaLog';

// getSaunaLogs returns newest first. Set keeps the most recent occurrence.
export function facilitySuggestions(logs: Pick<SaunaLog, 'facilityName'>[], query: string) {
  const term = query.trim().toLowerCase();
  const names = new Set<string>();
  if (term) {
    for (const log of logs) {
      const name = log.facilityName.trim();
      if (name.toLowerCase().includes(term)) names.add(name);
      if (names.size === 5) break;
    }
  }
  return [...names];
}
