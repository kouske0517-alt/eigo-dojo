import { describe, it, expect } from 'vitest';
import { weekStart, weeklySeries, dailyMinutes, weeklyReview, soundTip } from './stats';
import type { StudyLog } from '../store';

const L = (date: string, mode: StudyLog['mode'], o: Partial<StudyLog> = {}): StudyLog => ({
  date, mode, seconds: 0, correct: 0, total: 0, matchSum: 0, matchN: 0, missed: [], learned: [], ...o,
});

describe('stats', () => {
  it('週は月曜はじまり', () => {
    expect(weekStart('2026-12-07')).toBe('2026-12-07'); // 月曜
    expect(weekStart('2026-12-13')).toBe('2026-12-07'); // 日曜
    expect(weekStart('2026-12-01')).toBe('2026-11-30');
  });
  it('週ごとの学習時間・正答率・一致率', () => {
    const logs = [
      L('2026-12-01', 'phrase', { seconds: 600, correct: 3, total: 4 }),
      L('2026-12-08', 'phrase', { seconds: 1200, correct: 1, total: 2 }),
      L('2026-12-09', 'listen', { seconds: 300, matchSum: 160, matchN: 2 }),
      L('2026-12-09', 'vocab', { learned: ['word:w1', 'word:w2', 'phrase:p1'] }),
    ];
    const s = weeklySeries(logs, 2, '2026-12-10');
    expect(s.map((w) => w.week)).toEqual(['2026-11-30', '2026-12-07']);
    expect(s.map((w) => w.minutes)).toEqual([10, 25]);
    expect(s.map((w) => w.phraseRate)).toEqual([75, 50]);
    expect(s[1].matchRate).toBe(80);
    expect(s[0].matchRate).toBeNull();
    expect(s[1].words).toBe(2);
  });
  it('直近7日の分', () => {
    const d = dailyMinutes([L('2026-12-10', 'vocab', { seconds: 300 }), L('2026-12-10', 'phrase', { seconds: 120 })], 7, '2026-12-10');
    expect(d).toHaveLength(7);
    expect(d[6]).toEqual({ date: '2026-12-10', minutes: 7 });
  });
  it('今週の振り返り：表現トップ10と苦手な語', () => {
    const logs = [
      L('2026-12-08', 'phrase', { learned: ['phrase:p001', 'phrase:p002'] }),
      L('2026-12-09', 'listen', { missed: ['to', 'to', 'want', 'to'] }),
      L('2026-11-01', 'listen', { missed: ['old'] }),
    ];
    const r = weeklyReview(logs, '2026-12-10');
    expect(r.expressions.map((e) => e.key)).toEqual(['phrase:p001', 'phrase:p002']);
    expect(r.weak[0]).toEqual({ word: 'to', count: 3, tip: expect.stringContaining('弱く') });
    expect(r.weak.map((w) => w.word)).not.toContain('old');
  });
  it('soundTip', () => {
    expect(soundTip('and')).toMatch(/弱く/);
    expect(soundTip('want')).toMatch(/t/);
    expect(soundTip('meeting')).toBeTruthy();
  });
});
