import assert from 'node:assert/strict';
import test from 'node:test';

import type { SaunaLog } from '../types/saunaLog';
import { generateXPostText } from './generateXPostText';

const baseLog: SaunaLog = {
  id: 'log-1',
  date: '2026-06-06',
  facilityName: '〇〇温泉',
  mood: 'totonotta',
  createdAt: '2026-06-06T12:00:00.000Z',
  updatedAt: '2026-06-06T12:00:00.000Z',
};

test('投稿文の改行と絵文字をそろえ、メモは明示的に選んだときだけ含める', () => {
  const log = { ...baseLog, setCount: '3', saunaType: 'dry', memo: '  外気浴がよかった\nまた行こう  ' } as const;
  const body = '今日のサ活は\n〇〇温泉 で\nドライサウナ を 3セット、\n🫠 ととのった！';
  const tags = '\n\n#サウナ行った #サ活 #ととのい';
  assert.equal(generateXPostText(log), body + tags);
  assert.equal(generateXPostText(log, true), body + '\n\n外気浴がよかった\nまた行こう' + tags);
  assert.equal(generateXPostText(log, false), body + tags);
  assert.equal(generateXPostText({ ...log, memo: ' ' }, true), body + tags);
});

test('不明と未選択の項目を省略し、片方だけでも文がつながる', () => {
  const minimal = '今日のサ活は\n〇〇温泉 で\n🫠 ととのった！\n\n#サウナ行った #サ活 #ととのい';
  assert.equal(generateXPostText(baseLog), minimal);
  assert.equal(generateXPostText({ ...baseLog, saunaType: 'unknown', setCount: 'unknown' }), minimal);
  assert.match(generateXPostText({ ...baseLog, setCount: '5_or_more' }), /\n5セット以上、\n/);
  assert.match(generateXPostText({ ...baseLog, saunaType: 'home' }), /\n自宅サウナで\n/);
  assert.match(generateXPostText({ ...baseLog, saunaType: 'private' }), /\nプライベートサウナで\n/);
});
