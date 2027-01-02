import assert from 'node:assert/strict';
import test from 'node:test';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createSaunaLog, updateSaunaLog } from '../storage/saunaLogStorage';
import { displayDate } from './displayDate';
import { byVisitDate, localToday, monthGrid, shiftMonth, visitDateError } from './visitDate';

test('端末の今日までの実在する年月日だけを受け付ける', () => {
  const today = localToday(new Date(2026, 11, 30, 0, 1));
  assert.equal(today, '2026-12-30');
  for (const value of ['', '20226-12-29', '20261230', '2026-1-1', '2026-04-31',
    '2026-02-29', '1900-02-29', '0000-01-01', '2026-12-31']) {
    assert.ok(visitDateError(value, today), value);
  }
  for (const value of [today, '2024-02-29', '2000-02-29']) {
    assert.equal(visitDateError(value, today), undefined);
  }
  assert.equal(displayDate(today), '2026年12月30日（水）');
  assert.equal(displayDate('2026-02-29'), '2026-02-29');
});

test('ホームは年月日を省略せず、月日を2桁にそろえて曜日を添える', () => {
  assert.equal(displayDate('2027-01-02', 'home'), '2027年01月02日(土)');
  assert.equal(displayDate('2024-02-29', 'home'), '2024年02月29日(木)');
  assert.equal(displayDate('20261230', 'home'), '20261230');
});

test('日曜始まりの暦で、うるう日と月末、年越しを扱う', () => {
  assert.equal(monthGrid('2024-02')[4], '2024-02-01');
  assert.equal(monthGrid('2024-02').at(-1), '2024-02-29');
  assert.equal(monthGrid('2026-02')[0], '2026-02-01');
  assert.equal(monthGrid('2026-02').length, 28);
  assert.equal(shiftMonth('2027-01', -1), '2026-12');
  assert.equal(shiftMonth('2026-12', 1), '2027-01');
});

test('訪問日降順、同日は作成降順。不正・未来の記録は元の値を保って末尾へ', () => {
  const logs = ['2026-12-30','2026-12-29','2027-01-01','2026-12-30','20261230','2027-01-02','2026-02-29']
    .map((date, i) => ({ date, id: String(i), facilityName: '湯', mood: 'good' as const,
      createdAt: String(i), updatedAt: String(9 - i) }));
  const order = () => byVisitDate(logs, '2027-01-01').map(log => log.id);
  assert.deepEqual(order(), ['2','3','0','1','6','5','4']);
  assert.equal(logs[4].date, '20261230');
  logs[4].date = '2026-12-31';
  assert.deepEqual(order(), ['2','4','3','0','1','6','5']);
});

test('不正な追加・編集は保存先に書き込まない', async t => {
  const write = t.mock.method(AsyncStorage, 'setItem', async () => {});
  for (const date of ['2026-04-31', '9999-12-31']) {
    const input = { date, facilityName: '湯', mood: 'good' as const };
    await assert.rejects(createSaunaLog(input), /日付/);
    await assert.rejects(updateSaunaLog({ ...input, id: 'old', createdAt: date, updatedAt: date }, input), /日付/);
  }
  assert.equal(write.mock.callCount(), 0);
});
