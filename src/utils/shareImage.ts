import { moodImages, type Pattern } from '../constants/appearance';
import type { SaunaMood } from '../types/saunaLog';
import { patternedUri } from './hatPattern';

export async function shareImage(mood: SaunaMood, pattern: Pattern) {
  const source = moodImages[mood];
  if (typeof source !== 'object' || !('uri' in source) || !source.uri) {
    throw new Error('Missing mood illustration');
  }

  const image = new Image();
  image.src = source.uri;
  await image.decode();
  if (pattern !== 'blue') {
    image.src = await patternedUri(image, pattern, false);
    await image.decode();
  }
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = image.naturalWidth;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.fillStyle = '#fffcf5';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('PNG unavailable');
  return new File([blob], 'hat-san-' + mood + '.png', { type: 'image/png' });
}
