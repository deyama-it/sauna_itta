import assert from 'node:assert/strict';
import test from 'node:test';
import { facilitySuggestions } from './facilitySuggestions';

const logs = [' 桜湯 ', '桜湯', '松の湯', 'SPA', '湯の里', '竹湯', '梅湯', '森の湯']
  .map(facilityName => ({ facilityName }));

test('部分一致した施設名を重複なく新しい順に5件まで返す', () => {
  assert.deepEqual(facilitySuggestions(logs, ' 湯 '), ['桜湯', '松の湯', '湯の里', '竹湯', '梅湯']);
  assert.deepEqual(facilitySuggestions(logs, 'spa'), ['SPA']);
});

test('空欄・該当なし・履歴なしでは候補を表示しない', () => {
  assert.deepEqual(facilitySuggestions(logs, '　'), []);
  assert.deepEqual(facilitySuggestions(logs, '温泉'), []);
  assert.deepEqual(facilitySuggestions([], '湯'), []);
});
