import assert from 'node:assert/strict';
import test from 'node:test';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createSaunaLog, deleteSaunaLog, loadHistory, updateSaunaLog } from '../storage/saunaLogStorage';
import { available, earned, progress, redeem, unlockedCount } from './unlocks';

test('新規保存30回の境界と追加解放', async () => {
  const milestones = new Map([[1, 'dots'], [3, 'check'], [5, 'waves'], [10, 'heat'], [15, 'oropo'], [22, 'paw'], [30, 'spring']] as const);
  for (let total = 0; total <= 30; total++) {
    const next = [...milestones].find(([goal]) => goal > total);
    if (next) assert.equal(progress(total, []), `あと${next[0] - total}回の記録で新しいデザインが！`);
    assert.equal(earned(total, []), [...milestones].find(([goal]) => goal === total)?.[1]);
    for (const [goal, key] of milestones) assert.equal(available(key, total, []), total >= goal);
  }
  assert.equal(unlockedCount(0, []), 2);
  assert.equal(unlockedCount(15, ['oropo']), 7);
  assert.equal(unlockedCount(30, []), 9);
  assert.equal(unlockedCount(30, ['heart', 'office']), 11);
  assert.equal(earned(3, ['check']), undefined);
  assert.equal(available('office', 30, []), false);
  assert.equal(progress(30, ['office', 'heart']), 'すべてのデザインが使えます！');
  assert.equal(await redeem('invalid'), undefined);
});

test('旧配列の移行・再読込・編集・削除・保存失敗では加算しない', async t => {
  const input = { date: '2020-12-31', facilityName: '湯', mood: 'good' } as const;
  let raw = JSON.stringify([{ ...input, id: 'old', createdAt: input.date }]);
  let fail = false;
  t.mock.method(AsyncStorage, 'getItem', async () => raw);
  t.mock.method(AsyncStorage, 'setItem', async (_: string, value: string) => {
    if (fail) throw new Error('full');
    raw = value;
  });
  assert.equal((await loadHistory()).total, 1);
  await updateSaunaLog((await loadHistory()).logs[0], input);
  await deleteSaunaLog('old');
  assert.deepEqual(await loadHistory(), { unreadableCount: 0, total: 1, logs: [] });
  fail = true;
  await assert.rejects(createSaunaLog(input), /full/);
  assert.equal((await loadHistory()).total, 1);
  fail = false;
  for (let n = 2; n <= 30; n++) assert.equal((await createSaunaLog(input)).total, n);
  assert.equal((await loadHistory()).total, 30);
});
