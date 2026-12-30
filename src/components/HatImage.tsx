import { useEffect, useState } from 'react';
import { Image, Platform, type ImageProps } from 'react-native';
import type { Pattern } from '../constants/appearance';
import { patternedUri } from '../utils/hatPattern';
import { useSettings } from './SettingsProvider';

type Props = ImageProps & { preview?: Pattern; logo?: boolean };

export function HatImage({ preview, logo = false, source, ...props }: Props) {
  const settings = useSettings();
  const pattern = preview ?? settings.pattern;
  const uri = source && typeof source === 'object' && 'uri' in source ? source.uri : undefined;
  const [result, setResult] = useState<{ key: string; uri: string }>();
  const key = uri + ':' + pattern;

  useEffect(() => {
    if (Platform.OS !== 'web' || !uri || pattern === 'blue') return;
    const image = new window.Image();
    let active = true;
    image.onload = () => {
      patternedUri(image, pattern, logo).then((uri) => {
        if (active) setResult({ key, uri });
      }).catch(() => { /* Keep the original illustration if the SVG fails to load. */ });
    };
    image.src = uri;
    return () => { active = false; image.onload = null; };
  }, [uri, pattern, logo, key]);

  return <Image {...props} source={result?.key === key ? { uri: result.uri } : source} />;
}
