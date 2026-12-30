import type { ImageSourcePropType } from 'react-native';
import type { SaunaMood } from '../types/saunaLog';

export const colors = {
  paper: '#fffcf5',
  ink: '#0c2043',
  blue: '#0645cd',
  red: '#cf3219',
  peach: '#ffe5cc',
  muted: '#53617a',
};

export const moodImages: Record<SaunaMood, ImageSourcePropType> = {
  bad: require('../../assets/hat-san/bad.png'),
  normal: require('../../assets/hat-san/normal.png'),
  good: require('../../assets/hat-san/good.png'),
  totonotta: require('../../assets/hat-san/totonotta.png'),
  space: require('../../assets/hat-san/space.png'),
};
