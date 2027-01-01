export const displayModes = {
  system: 'OSに合わせる',
  light: 'ライトモード',
  dark: 'ダークモード',
};
export type DisplayMode = keyof typeof displayModes;

export function readMode(data: { mode?: unknown; dark?: unknown } | null): DisplayMode {
  const mode = data?.mode;
  if (mode === 'light' || mode === 'dark' || mode === 'system') return mode;
  return typeof data?.dark === 'boolean' ? (data.dark ? 'dark' : 'light') : 'system';
}

export function isDark(mode: DisplayMode, system: string | null | undefined) {
  return mode === 'system' ? system === 'dark' : mode === 'dark';
}
