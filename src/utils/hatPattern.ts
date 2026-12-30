import type { Pattern } from '../constants/appearance';

// One repeating tile in fabric coordinates. Keep the original crayon shading.
function fabric(pattern: Pattern, x: number, y: number): number[] | undefined {
  const cream = [255, 246, 213];
  const row = Math.floor(y);
  const u = (x + (row % 2) / 2) % 1 - 0.5;
  const v = y % 1 - 0.5;
  switch (pattern) {
    case 'red': return [237, 57, 30];
    case 'dots': return u * u + v * v < 0.047 ? cream : undefined;
    case 'check': return (Math.floor(x) + row) % 2 ? [111, 214, 246] : undefined;
    case 'waves': {
      // Stagger the overlapping rows of semicircles.
      const line = Math.floor(y * 3);
      for (let row = line + 1; row >= line; row--) {
        const dx = (x + (row % 2) / 2) % 1 - 0.5;
        const radius = Math.hypot(dx, (row + 1) / 3 - y);
        if (radius <= 0.6) {
          return radius % 0.15 < 0.06 ? [150, 229, 255] : undefined;
        }
      }
      return undefined;
    }
    case 'sakura': {
      const radius = Math.hypot(u, v);
      if (radius < 0.07) return cream;
      return radius < 0.26 + 0.11 * Math.cos(5 * Math.atan2(u, v))
        ? [255, 174, 198] : undefined;
    }
    case 'cow':
      return Math.sin(x * 3 + Math.sin(y * 5)) + Math.cos(y * 4 + Math.sin(x * 4)) > 0.3
        ? [29, 36, 58] : cream;
  }
}

const cache = new Map<string, string>();

export function patternedUri(image: HTMLImageElement, pattern: Pattern, logo: boolean) {
  const key = image.src + pattern;
  const cached = cache.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  const size = logo ? 640 : 512;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return image.src;
  ctx.drawImage(image, 0, 0, size, size);
  const pixels = ctx.getImageData(0, 0, size, size);
  const data = pixels.data;
  const repeat = logo ? 10 : 7;
  for (let i = 0; i < data.length; i += 4) {
    const x = (i / 4 % size) / size;
    const y = Math.floor(i / 4 / size) / size;
    // Exclude the logo lettering, drinks, towel and floor.
    if (logo && (x < 0.2 || x > 0.76 || y < 0.18 || y > 0.64)) continue;
    const blue = data[i + 2];
    if (!data[i + 3] || blue < 135 || blue - data[i + 1] < 55) continue;
    const dye = fabric(pattern, x * repeat, y * repeat);
    if (!dye) continue;
    for (let c = 0; c < 3; c++) {
      data[i + c] = dye[c] * (blue / 255) + data[i] * 0.12;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  const uri = canvas.toDataURL('image/webp', 0.91);
  cache.set(key, uri);
  return uri;
}
