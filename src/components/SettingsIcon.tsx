import { Platform, Text } from 'react-native';
import { useSettings } from './SettingsProvider';
import { HatImage } from './HatImage';
import { moodImages } from '../constants/appearance';

const drawings = {
  light: <><circle cx="18" cy="18" r="9" fill="#ffbe47"/><path d="M18 2v4m0 24v4M2 18h4m24 0h4M7 7l3 3m16 16 3 3M7 29l3-3M26 10l3-3"/></>,
  info: <><path fill="#a5dcd3" d="M18 3C-1 4-2 33 18 33S38 3 18 3Z"/><path d="M18 16v10m-3 0h6m-6-10h3m0-6v1"/></>,
  mail: <><path fill="#ffb09b" d="M3 9Q18 7 33 9L32 28Q17 29 4 28Z"/><path d="M4 10l14 11 14-11"/></>,
  dark: <><path fill="#ffd988" d="M27 25Q7 29 13 4C-6 13 11 43 30 24Z"/></>,
  lock: <><rect x="5" y="15" width="26" height="17" rx="5" fill="#ffe0a3"/><path d="M11 15V10C11 1 25 1 25 10V15M18 22v4"/></>,
  system: <><rect x="3" y="5" width="30" height="21" rx="4" fill="#a2c6ff"/><path d="M18 26v5m-7 0h14"/></>,
};

export type IconName = keyof typeof drawings | 'github' | 'hat';

export function SettingsIcon({ name }: { name: IconName }) {
  const { colors } = useSettings();
  if (name === 'hat') return <HatImage source={moodImages.normal} style={{ width: 34, height: 34 }} />;
  if (Platform.OS !== 'web') return <Text>{name === 'lock' ? '🔒' : ''}</Text>;
  // Primer Octicons mark-github-24, MIT (public/octicons-LICENSE.txt).
  if (name === 'github') return (
    <svg aria-hidden width="34" height="28" viewBox="0 0 24 24" fill={colors.ink}>
      <path d="M10.226 17.284c-2.965-.36-5.054-2.493-5.054-5.256 0-1.123.404-2.336 1.078-3.144-.292-.741-.247-2.314.09-2.965.898-.112 2.111.36 2.83 1.01.853-.269 1.752-.404 2.853-.404 1.1 0 1.999.135 2.807.382.696-.629 1.932-1.1 2.83-.988.315.606.36 2.179.067 2.942.72.854 1.101 2 1.101 3.167 0 2.763-2.089 4.852-5.098 5.234.763.494 1.28 1.572 1.28 2.807v2.336c0 .674.561 1.056 1.235.786 4.066-1.55 7.255-5.615 7.255-10.646C23.5 6.188 18.334 1 11.978 1 5.62 1 .5 6.188.5 12.545c0 4.986 3.167 9.12 7.435 10.669.606.225 1.19-.18 1.19-.786V20.63a2.9 2.9 0 0 1-1.078.224c-1.483 0-2.359-.808-2.987-2.313-.247-.607-.517-.966-1.034-1.033-.27-.023-.359-.135-.359-.27 0-.27.45-.471.898-.471.652 0 1.213.404 1.797 1.235.45.651.921.943 1.483.943.561 0 .92-.202 1.437-.719.382-.381.674-.718.944-.943"/>
    </svg>
  );
  return (
    <svg aria-hidden width="34" height="34" viewBox="0 0 36 36" stroke="#112449"
      strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none">
      {drawings[name]}
    </svg>
  );
}
