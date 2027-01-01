import type { ImageSourcePropType } from 'react-native';
import type { SaunaMood } from '../types/saunaLog';

export const colors = {
  paper: '#fffcf5',
  ink: '#0c2043',
  blue: '#0645cd',
  red: '#cf3219',
  peach: '#ffe5cc',
  muted: '#53617a',
  fill: '#0645cd',
  outside: '#e1eaf1',
};

export const moodImages: Record<SaunaMood, ImageSourcePropType> = {
  bad: require('../../assets/hat-san/bad.png'),
  normal: require('../../assets/hat-san/normal.png'),
  good: require('../../assets/hat-san/good.png'),
  totonotta: require('../../assets/hat-san/totonotta.png'),
  space: require('../../assets/hat-san/space.png'),
};

export type Palette = typeof colors;

export const darkColors: Palette = {
  paper: '#101c30',
  ink: '#f5f2e9',
  blue: '#94c2ff',
  red: '#ff9683',
  peach: '#624535',
  muted: '#b7c6da',
  fill: '#235cce',
  outside: '#081221',
};

export const patterns = {
  blue: '定番ブルー',
  red: 'サウナレッド',
  dots: '水玉',
  check: '市松',
  waves: '青海波',
  heat: '熱波',
  oropo: 'サウナ後のアレ',
  paw: '肉球',
  spring: '温泉マーク',
  heart: 'バレンタインレッド',
  office: '出山IT事務所',
};

export type Pattern = keyof typeof patterns;

export function paletteFor(dark: boolean, pattern: Pattern): Palette {
  const base = dark ? darkColors : colors;
  if (pattern === 'heart') return dark
    ? { ...base, paper: '#321925', outside: '#200e19', peach: '#703145', blue: '#ffb4c9', fill: '#ae2149' }
    : { ...base, paper: '#fff0f3', outside: '#ffd6e0', peach: '#ffd1d9', blue: '#ac1641', fill: '#ac1641' };
  if (pattern === 'office') return dark
    ? { ...base, paper: '#251b39', outside: '#151027', peach: '#59426a', blue: '#ffcc75', fill: '#993062' }
    : { ...base, paper: '#f3efff', outside: '#dcd5ef', peach: '#ffebbd', blue: '#a21142', fill: '#a21142' };
  return base;
}
