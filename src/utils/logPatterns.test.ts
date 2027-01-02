import { facilitySuggestions } from './facilitySuggestions';
import { byVisitDate } from './visitDate';
import assert from 'node:assert/strict';
import test from 'node:test';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LogConflictError, createSaunaLog, deleteSaunaLog, getSaunaLogs, loadHistory, restoreProgress, setLogPatterns, updateSaunaLog } from '../storage/saunaLogStorage';

const input = { date: '2020-12-31', facilityName: '湯', mood: 'good' } as const;
const old = { ...input, id: 'old', createdAt: input.date, updatedAt: input.date };

test('旧配列の柄は初回だけ補完し、新規保存時は現在の柄を記録する', async t => {
  let raw = JSON.stringify([old]);
  t.mock.method(AsyncStorage, 'getItem', async () => raw);
  const write = t.mock.method(AsyncStorage, 'setItem', async (_: string, value: string) => { raw = value; });
  await restoreProgress('red');
  await setLogPatterns('blue');
  assert.equal(write.mock.callCount(), 1);
  assert.deepEqual(await loadHistory(), { unreadableCount: 0, logs: [{ ...old, pattern: 'red' }], total: 1 });
  const { log, total } = await createSaunaLog(input, 'dots');
  assert.equal(total, 2);
  assert.equal(log.pattern, 'dots');
});

test('個別編集では他の柄を維持し、一括変更では日時と累計を維持する', async t => {
  let raw = JSON.stringify({ logs: [old, { ...old, id: 'two', pattern: 'heart' }], total: 30 });
  t.mock.method(AsyncStorage, 'getItem', async () => raw);
  t.mock.method(AsyncStorage, 'setItem', async (_: string, value: string) => { raw = value; });
  await setLogPatterns('red');
  const edited = await updateSaunaLog((await loadHistory()).logs[0], input);
  assert.equal(edited.pattern, 'red');
  await updateSaunaLog(edited, input, 'blue');
  const { logs } = await loadHistory();
  assert.deepEqual(logs.map(log => log.pattern), ['blue', 'heart']);
  await setLogPatterns('office', true);
  assert.deepEqual(await loadHistory(), { unreadableCount: 0, total: 30, logs: logs.map(log => ({ ...log, pattern: 'office' })) });
});

test('柄の補完に失敗しても累計を復元し、再試行で柄だけを補完する', async t => {
  let raw = JSON.stringify({ logs: [old], total: 30 });
  let full = true;
  t.mock.method(AsyncStorage, 'getItem', async () => raw);
  t.mock.method(AsyncStorage, 'setItem', async (_: string, value: string) => {
    if (full) throw new Error('QuotaExceededError');
    raw = value;
  });
  assert.deepEqual(await restoreProgress('red'), { total: 30, migrationFailed: true });
  assert.deepEqual(await loadHistory(), { unreadableCount: 0, logs: [old], total: 30 });
  full = false;
  assert.deepEqual(await restoreProgress('red'), { total: 30, migrationFailed: false });
  assert.deepEqual(await loadHistory(), { unreadableCount: 0, logs: [{ ...old, pattern: 'red' }], total: 30 });
});

test('既定柄での復元は柄のない記録だけを補完し、再起動後も既存の柄と累計を保つ', async t => {
  const dressed = { ...old, id: 'two', pattern: 'heart' };
  let raw = JSON.stringify({ logs: [old, dressed], total: 30 });
  t.mock.method(AsyncStorage, 'getItem', async () => raw);
  const write = t.mock.method(AsyncStorage, 'setItem', async (_: string, value: string) => { raw = value; });
  assert.deepEqual(await restoreProgress('blue'), { total: 30, migrationFailed: false });
  await restoreProgress('red');
  assert.equal(write.mock.callCount(), 1);
  assert.deepEqual(await loadHistory(), { unreadableCount: 0, logs: [{ ...old, pattern: 'blue' }, dressed], total: 30 });
});

for (const legacy of [true, false]) {
  test(`${legacy ? '旧配列' : '現行形式'}の不正要素を保持し、正常な記録だけを操作できる`, async t => {
    const invalid = [
      null, 1, { ...old, id: 'bad-facilityName', facilityName: null }, { ...old, id: 'bad-createdAt', createdAt: undefined },
      { ...old, id: 'bad-mood', mood: 'invalid' }, { ...old, id: 'bad-memo', memo: {} }, { ...old, id: 'bad-pattern', pattern: 'constructor' },
      { ...old, id: 'duplicate' }, { ...old, id: 'duplicate' },
    ];
    const rows = [...invalid, { ...old, date: 'invalid' }];
    const total = legacy ? rows.length : 30;
    let raw = JSON.stringify(legacy ? rows : { logs: rows, total });
    const original = JSON.parse(JSON.stringify(invalid));
    t.mock.method(AsyncStorage, 'getItem', async () => raw);
    t.mock.method(AsyncStorage, 'setItem', async (_: string, value: string) => { raw = value; });

    await restoreProgress('red');
    const history = await loadHistory();
    assert.equal(history.unreadableCount, invalid.length);
    assert.equal(history.total, total);
    assert.deepEqual(history.logs, [{ ...old, date: 'invalid', pattern: 'red' }]);
    assert.deepEqual(facilitySuggestions(history.logs, '湯'), ['湯']);
    const { log } = await createSaunaLog(input);
    assert.deepEqual(byVisitDate(await getSaunaLogs()).map(row => row.id), [log.id, old.id]);
    await updateSaunaLog(history.logs[0], input);
    await setLogPatterns('dots', true);
    await deleteSaunaLog(log.id);
    const saved = await loadHistory();
    assert.equal(saved.total, total + 1);
    assert.equal(saved.logs.length, 1);
    assert.equal(saved.logs[0].date, input.date);
    assert.equal(saved.logs[0].pattern, 'dots');
    assert.deepEqual(JSON.parse(raw).logs.slice(1), original);
  });
}

test('JSONや累計が壊れていたら既存データを上書きしない', async t => {
  let raw = '{';
  t.mock.method(AsyncStorage, 'getItem', async () => raw);
  const write = t.mock.method(AsyncStorage, 'setItem', async () => {});
  for (raw of ['{', 'null', JSON.stringify({ logs: [old], total: 0 })]) {
    await assert.rejects(createSaunaLog(input));
    await assert.rejects(updateSaunaLog(old, input));
    await assert.rejects(deleteSaunaLog(old.id));
    await assert.rejects(restoreProgress('red'));
  }
  assert.equal(write.mock.callCount(), 0);
});

test('正常な記録と不正な記録のIDが重複したら両方を操作対象から外す', async t => {
  const rows = [old, { ...old, facilityName: null }];
  let raw = JSON.stringify(rows);
  t.mock.method(AsyncStorage, 'getItem', async () => raw);
  t.mock.method(AsyncStorage, 'setItem', async (_: string, value: string) => { raw = value; });

  assert.deepEqual(await loadHistory(), { logs: [], total: 2, unreadableCount: 2 });
  await assert.rejects(updateSaunaLog(old, input), /見つかりません/);
  await deleteSaunaLog(old.id);
  assert.deepEqual(JSON.parse(raw), { logs: rows, total: 2 });
  assert.equal((await loadHistory()).unreadableCount, 2);
});

test('編集中の変更・柄の一括変更・削除を検出し、古い内容を書き込まない', async t => {
  let raw = JSON.stringify([old]);
  t.mock.method(AsyncStorage, 'getItem', async () => raw);
  const write = t.mock.method(AsyncStorage, 'setItem', async (_: string, value: string) => { raw = value; });
  const original = (await loadHistory()).logs[0];
  const draft = { ...input, memo: '入力中' };

  await setLogPatterns('dots', true);
  await assert.rejects(updateSaunaLog(original, draft, 'blue'), LogConflictError);
  assert.equal((await loadHistory()).logs[0].pattern, 'dots');
  for (const rows of [[{ ...old, memo: '別タブ' }], [{ ...old, updatedAt: '2026-01-01' }], []]) {
    raw = JSON.stringify(rows);
    await assert.rejects(updateSaunaLog(original, draft), LogConflictError);
    assert.equal(raw, JSON.stringify(rows));
  }
  assert.equal(write.mock.callCount(), 1);
});

test('別の記録が更新されても両方の変更を保存する', async t => {
  let raw = JSON.stringify([old, { ...old, id: 'other' }]);
  t.mock.method(AsyncStorage, 'getItem', async () => raw);
  t.mock.method(AsyncStorage, 'setItem', async (_: string, value: string) => { raw = value; });
  const [first, second] = (await loadHistory()).logs;
  await updateSaunaLog(second, { ...input, memo: '別タブ' });
  await updateSaunaLog(first, { ...input, memo: '自分' });
  assert.deepEqual((await loadHistory()).logs.map(log => log.memo), ['自分', '別タブ']);
});
