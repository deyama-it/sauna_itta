import assert from 'node:assert/strict';
import test from 'node:test';
import { readMode, isDark } from './displayMode';

test('初回はOS連動、旧設定の明示的なライトとダークを引き継ぐ', () => {
  assert.equal(readMode(null), 'system');
  assert.equal(readMode({ dark: false }), 'light');
  assert.equal(readMode({ dark: true }), 'dark');
  assert.equal(readMode({ mode: 'system', dark: true }), 'system');
  assert.equal(readMode({ mode: 'unknown' }), 'system');
});

test('OS変更に追従するのはOS連動のみ', () => {
  for (const os of ['dark', 'light', null]) {
    assert.equal(isDark('system', os), os === 'dark');
    assert.equal(isDark('dark', os), true);
    assert.equal(isDark('light', os), false);
  }
});
