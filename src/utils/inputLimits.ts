const limits = { facilityName: 100, memo: 500, code: 30 };
const segmenter = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('ja', { granularity: 'grapheme' })
  : undefined;

function lengthError(value: string, limit: number) {
  if (value.length <= limit) return;
  let count = 0;
  for (const _ of segmenter?.segment(value) ?? value) count++;
  if (count > limit) return `${limit}文字までです。あと${count - limit}文字減らしてください。`;
}

export function recordLengthError(field: 'facilityName' | 'memo', value: string, original?: string) {
  if (value === original) return;
  return lengthError(value.trim().replace(/\r\n?/g, '\n'), limits[field]);
}

export function codeError(value: string) {
  if (/[^A-Za-z0-9]/.test(value)) return '半角英数字のみで入力してください。';
  return lengthError(value, limits.code);
}
