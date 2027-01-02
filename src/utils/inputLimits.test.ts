import assert from 'node:assert/strict';
import test from 'node:test';
import { codeError, recordLengthError } from './inputLimits';

for (const [field, limit] of [['facilityName', 100], ['memo', 500]] as const) {
  test(`${field}の上限前後と変更していない旧記録`, () => {
    const short = '湯'.repeat(limit - 1);
    const full = short + '👨‍👩‍👧‍👦';
    assert.equal(recordLengthError(field, short), undefined);
    assert.equal(recordLengthError(field, '　' + full + ' '), undefined);
    assert.match(recordLengthError(field, full + '湯')!, /あと1文字/);
    const old = full + '温泉';
    assert.equal(recordLengthError(field, old, old), undefined);
    assert.match(recordLengthError(field, old + '駅', old)!, /あと3文字/);
  });
}

test('メモ内の改行と結合文字をそれぞれ1文字として数える', () => {
  const memo = '水'.repeat(498) + '\r\nか\u3099';
  assert.equal(recordLengthError('memo', memo), undefined);
  assert.match(recordLengthError('memo', memo + '湯')!, /あと1文字/);
});

test('秘密のコードは半角英数字30文字まで', () => {
  assert.equal(codeError('a'.repeat(29)), undefined);
  assert.equal(codeError('Az0'.repeat(10)), undefined);
  assert.match(codeError('1'.repeat(31))!, /あと1文字/);
  for (const value of ['Ａ', '１', 'a ', 'a-b', 'a_b', 'あ', '🧊']) {
    assert.match(codeError(value)!, /半角英数字/);
  }
});
