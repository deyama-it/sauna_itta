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
    case 'check': return (Math.floor(x) + row) % 2 ? [255, 217, 12] : [12, 12, 14];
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
    case 'heat': return [255, 137, 10];
    case 'oropo': {
      // Stagger the bubbles and vary their radii to suggest rising fizz.
      const column = Math.floor(x + (row % 2) / 2);
      const radius = [0.16, 0.24, 0.12, 0.2, 0.09][(column * 3 + row) % 5];
      const dx = u + 0.12 * Math.sin(row * 5 + column);
      const dy = v + 0.15 * Math.cos(column * 4 + row);
      const distance = Math.hypot(dx, dy);
      if (Math.hypot(u + 0.33, v - 0.34) < 0.054) return cream;
      if (distance < radius) {
        if (distance > radius - 0.055 || Math.hypot(dx + radius * 0.35, dy + radius * 0.35) < 0.045) {
          return [255, 255, 242];
        }
        return [255, 220, 98];
      }
      return [255, 188, 8];
    }
    case 'spring': return [11, 133, 130];
    case 'office': return [255, 248, 220];
    case 'paw': {
      const pad = Math.hypot(u, (v - 0.13) * 1.25) < 0.21;
      const toes = Math.hypot(Math.abs(u) - 0.1, v + 0.2) < 0.084 ||
        Math.hypot(Math.abs(u) - 0.255, v + 0.06) < 0.073;
      return pad || toes ? cream : [47, 48, 52];
    }
    case 'heart': {
      const lobes = Math.hypot(Math.abs(u) - 0.135, v + 0.095) < 0.16;
      return lobes || (v > -0.07 && Math.abs(u) + v < 0.29)
        ? [255, 183, 202] : [210, 14, 56];
    }
  }
}

// Positions measured on the 174-unit square artwork, including its transparent margins.
const poses = {
  normal: [87, 83, 0, 79, 122, 94, 122],
  bad: [89, 90, 9, 73, 125, 94, 125],
  good: [84, 78, -9, 78, 114, 98, 111],
  totonotta: [92, 113, -6, 64, 138, 84, 138],
  space: [98, 67, 24, 79, 90, 92, 94],
  logo: [85, 71, 0, 80, 97, 89, 97],
};

async function drawDetails(ctx: CanvasRenderingContext2D, pattern: Pattern, name: keyof typeof poses) {
  const [x, y, angle, x1, y1, x2, y2] = poses[name];
  const scale = name === 'logo' ? 0.68 : name === 'totonotta' ? 0.62 : name === 'space' ? 0.78 : 0.94;
  ctx.save();
  ctx.scale(ctx.canvas.width / 174, ctx.canvas.height / 174);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle * Math.PI / 180);
  ctx.scale(scale, scale);
  if (pattern === 'office') {
    const logo = new Image();
    await new Promise<void>((resolve, reject) => {
      logo.onload = () => resolve();
      logo.onerror = () => reject(new Error('Logo unavailable'));
      logo.src = require('../../assets/hat-san/office.svg').uri;
    });
    if (name === 'totonotta') ctx.scale(0.85, 0.85);
    ctx.drawImage(logo, -19, -21, 38, 42);
  } else if (pattern === 'heat' || pattern === 'spring') {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fffbea';
    ctx.font = pattern === 'heat' ? '900 24px sans-serif' : 'bold 34px sans-serif';
    ctx.fillText(pattern === 'heat' ? '熱波' : '♨︎', 0, 1);
  }
  ctx.restore();
  if (pattern === 'heart' || pattern === 'office') {
    const heart = pattern === 'heart';
    const shape = new Path2D(heart
      ? 'M0 6 L-5 1 C-10 -5 -3 -9 0 -5 C3 -9 10 -5 5 1 Z'
      : 'M0 -8 Q1 -1 7 0 Q1 1 0 8 Q-1 1 -7 0 Q-1 -1 0 -8Z');
    for (const [ex, ey] of [[x1,y1], [x2,y2]]) {
      ctx.save();
      ctx.translate(ex, ey);
      const eyeScale = name === 'logo' ? 0.62 : name === 'space' ? 0.85 : 1;
      ctx.scale(eyeScale, eyeScale);
      ctx.fillStyle = '#0c2043';
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = heart ? '#ff6988' : '#ffdb52';
      ctx.fill(shape);
      ctx.restore();
    }
  }
  ctx.restore();
}

const cache = new Map<string, string>();

export async function patternedUri(image: HTMLImageElement, pattern: Pattern, logo: boolean) {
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
  // Sample the original blue on both sides of a cream stitch, even after dyeing.
  const original = pattern === 'office' ? data.slice() : undefined;
  const isFabric = (j: number) => original && original[j + 2] > 130 &&
    original[j + 2] - original[j + 1] > 55;
  const offsets = [1, size, size + 1, size - 1].map(step => step * 4 * (logo ? 6 : 9));
  const repeat = logo ? 10 : 7;
  for (let i = 0; i < data.length; i += 4) {
    const x = (i / 4 % size) / size;
    const y = Math.floor(i / 4 / size) / size;
    // Exclude the logo lettering, drinks, towel and floor.
    if (logo && (x < 0.2 || x > 0.76 || y < 0.18 || y > 0.64)) continue;
    const blue = data[i + 2];
    if (original && data[i + 3] > 200 && data[i] > 220 && data[i + 1] > 210 &&
        blue > 180 && data[i] - blue > 12 &&
        offsets.some(d => isFabric(i - d) && isFabric(i + d))) {
      data.set([57, 58, 61], i);
      continue;
    }
    if (!data[i + 3] || blue < 135 || blue - data[i + 1] < 55) continue;
    const dye = fabric(pattern, x * repeat, y * repeat);
    if (!dye) continue;
    const bright = pattern === 'office' || pattern === 'heat' || pattern === 'oropo' || pattern === 'check';
    const shade = bright ? 0.88 + 0.12 * blue / 255 : blue / 255;
    for (let c = 0; c < 3; c++) {
      data[i + c] = dye[c] * shade + (bright ? 0 : data[i] * 0.12);
    }
  }
  ctx.putImageData(pixels, 0, 0);
  const pose = logo ? 'logo' : Object.keys(poses).find(key => image.src.includes('/' + key + '.'));
  await drawDetails(ctx, pattern, (pose ?? 'normal') as keyof typeof poses);
  const uri = canvas.toDataURL('image/webp', 0.91);
  cache.set(key, uri);
  return uri;
}
