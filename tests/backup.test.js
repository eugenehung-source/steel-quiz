import { describe, test, expect } from 'vitest';
import { exportBackup, parseBackup, mergeHistory, needsBackupReminder } from '../src/backup.js';

const round = (id, startedAt, nItems = 1) => ({
  id, mode: 'random', units: [], plan: ['coke-01'],
  startedAt, finishedAt: null,
  items: Array.from({ length: nItems }, () => ({
    qid: 'coke-01', chosen: [1], correct: true, answeredAt: startedAt,
  })),
});

describe('mergeHistory', () => {
  test('合併不重複同一回合，同 id 保留作答較多的版本', () => {
    const a1 = round('r-a', '2026-12-01T00:00:00.000Z', 1);
    const a3 = round('r-a', '2026-12-01T00:00:00.000Z', 3);
    expect(mergeHistory([a1], [a3])).toEqual([a3]);
    expect(mergeHistory([a3], [a1])).toEqual([a3]);
  });

  test('合併保留兩邊各自獨有的回合，並依 startedAt 排序', () => {
    const early = round('r-early', '2026-12-01T00:00:00.000Z');
    const mid = round('r-mid', '2026-12-05T00:00:00.000Z');
    const late = round('r-late', '2026-12-09T00:00:00.000Z');
    expect(mergeHistory([late, early], [mid])).toEqual([early, mid, late]);
  });
});

describe('mergeHistory 已結束的回合', () => {
  test('作答數相同時，已結束（有 finishedAt）的版本勝過未結束的', () => {
    const open = round('r-a', '2026-12-01T00:00:00.000Z', 2);
    const done = { ...open, finishedAt: '2026-12-01T01:00:00.000Z' };
    expect(mergeHistory([open], [done])).toEqual([done]);
    expect(mergeHistory([done], [open])).toEqual([done]);
  });
});

describe('parseBackup 進行中的回合', () => {
  test('items 為空、finishedAt 為 null 的回合可以解析', () => {
    const open = round('r-open', '2026-12-01T00:00:00.000Z', 0);
    expect(parseBackup(exportBackup([open], new Date()))).toEqual([open]);
  });
});

describe('mergeHistory 排序比較方式', () => {
  test('用純字串順序（碼位）比較 startedAt，不受地區排序影響', () => {
    const upper = round('r-upper', 'B');
    const lower = round('r-lower', 'a');
    expect(mergeHistory([lower], [upper])).toEqual([upper, lower]);
  });
});

describe('needsBackupReminder', () => {
  const now = new Date('2026-12-10T00:00:00.000Z');

  test('從未作答不提醒', () => {
    expect(needsBackupReminder({
      lastBackupAt: null, firstAnswerAt: null, lastAnswerAt: null, now,
    })).toBe(false);
  });

  test('上次備份 3 天內不提醒；超過 3 天且之後有新作答才提醒', () => {
    const base = {
      firstAnswerAt: '2026-11-01T00:00:00.000Z',
      lastAnswerAt: '2026-12-09T00:00:00.000Z',
    };
    expect(needsBackupReminder({ ...base, lastBackupAt: '2026-12-08T00:00:00.000Z', now })).toBe(false);
    expect(needsBackupReminder({ ...base, lastBackupAt: '2026-12-07T00:00:00.000Z', now })).toBe(false); // 恰 3 天
    expect(needsBackupReminder({ ...base, lastBackupAt: '2026-12-06T23:59:59.000Z', now })).toBe(true);
  });

  test('從未備份時，第一次作答超過 3 天就提醒', () => {
    const base = { lastBackupAt: null, lastAnswerAt: '2026-12-09T00:00:00.000Z', now };
    expect(needsBackupReminder({ ...base, firstAnswerAt: '2026-12-08T00:00:00.000Z' })).toBe(false);
    expect(needsBackupReminder({ ...base, firstAnswerAt: '2026-12-06T00:00:00.000Z' })).toBe(true);
  });

  test('超過 3 天但備份後沒有新作答不提醒', () => {
    expect(needsBackupReminder({
      lastBackupAt: '2026-12-01T00:00:00.000Z',
      firstAnswerAt: '2026-11-01T00:00:00.000Z',
      lastAnswerAt: '2026-11-30T00:00:00.000Z',
      now,
    })).toBe(false);
  });
});

describe('exportBackup / parseBackup', () => {
  test('匯出再解析得到相同紀錄', () => {
    const history = [round('r-1', '2026-12-01T00:00:00.000Z', 2)];
    const text = exportBackup(history, new Date('2026-12-10T00:00:00.000Z'));
    expect(parseBackup(text)).toEqual(history);
    expect(JSON.parse(text)).toMatchObject({
      app: 'steel-quiz', version: 1, exportedAt: '2026-12-10T00:00:00.000Z',
    });
  });

  test('壞 JSON、缺 history、app 不符、round 缺 id 或 items 不是陣列都 throw 「格式不正確」', () => {
    const wrap = (o) => JSON.stringify({ app: 'steel-quiz', version: 1, history: [], ...o });
    const good = round('r-1', '2026-12-01T00:00:00.000Z');
    const bad = [
      'not json{',
      'null',
      JSON.stringify({ app: 'steel-quiz', version: 1 }),
      wrap({ history: 'x' }),
      wrap({ app: 'other' }),
      wrap({ history: [null] }),
      wrap({ history: [{ ...good, id: undefined }] }),
      wrap({ history: [{ ...good, id: '' }] }),
      wrap({ history: [{ ...good, items: 'nope' }] }),
      wrap({ history: [{ ...good, items: undefined }] }),
    ];
    for (const text of bad) {
      expect(() => parseBackup(text)).toThrow('格式不正確');
    }
  });

  const wrapRound = (r) => JSON.stringify({ app: 'steel-quiz', version: 1, history: [r] });
  const good = round('r-1', '2026-12-01T00:00:00.000Z');
  const withItem = (o) => ({ ...good, items: [{ ...good.items[0], ...o }] });

  test('round 的 startedAt 缺少或不是字串會 throw', () => {
    expect(() => parseBackup(wrapRound({ ...good, startedAt: undefined }))).toThrow('格式不正確');
    expect(() => parseBackup(wrapRound({ ...good, startedAt: 123 }))).toThrow('格式不正確');
  });

  test('round 的 plan 缺少或不是陣列會 throw', () => {
    expect(() => parseBackup(wrapRound({ ...good, plan: undefined }))).toThrow('格式不正確');
    expect(() => parseBackup(wrapRound({ ...good, plan: 'coke-01' }))).toThrow('格式不正確');
  });

  test('items 內的項目不是物件，或 qid 缺少/不是字串會 throw', () => {
    expect(() => parseBackup(wrapRound({ ...good, items: [null] }))).toThrow('格式不正確');
    expect(() => parseBackup(wrapRound({ ...good, items: ['x'] }))).toThrow('格式不正確');
    expect(() => parseBackup(wrapRound(withItem({ qid: undefined })))).toThrow('格式不正確');
    expect(() => parseBackup(wrapRound(withItem({ qid: 5 })))).toThrow('格式不正確');
  });

  test('item 的 chosen 缺少或不是陣列會 throw', () => {
    expect(() => parseBackup(wrapRound(withItem({ chosen: undefined })))).toThrow('格式不正確');
    expect(() => parseBackup(wrapRound(withItem({ chosen: 1 })))).toThrow('格式不正確');
  });

  test('item 的 correct 缺少或不是布林會 throw', () => {
    expect(() => parseBackup(wrapRound(withItem({ correct: undefined })))).toThrow('格式不正確');
    expect(() => parseBackup(wrapRound(withItem({ correct: 'true' })))).toThrow('格式不正確');
  });

  test('item 的 answeredAt 缺少或不是字串會 throw', () => {
    expect(() => parseBackup(wrapRound(withItem({ answeredAt: undefined })))).toThrow('格式不正確');
    expect(() => parseBackup(wrapRound(withItem({ answeredAt: 0 })))).toThrow('格式不正確');
  });
});
