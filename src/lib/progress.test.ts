import { describe, it, expect } from 'vitest';
import { recordStudy, rankOf, levelOf, defaultProfile, dateKey } from './progress';

describe('recordStudy', () => {
  it('初回は streak 1', () => {
    const p = recordStudy(defaultProfile(), 5, '2026-12-07');
    expect(p.streak).toBe(1);
    expect(p.lastStudyDate).toBe('2026-12-07');
  });
  it('前日学習なら +1、同日は不変、2日空いたら 1', () => {
    let p = recordStudy(defaultProfile(), 5, '2026-12-06');
    p = recordStudy(p, 5, '2026-12-07');
    expect(p.streak).toBe(2);
    p = recordStudy(p, 30, '2026-12-07');
    expect(p.streak).toBe(2);
    p = recordStudy(p, 5, '2026-12-10');
    expect(p.streak).toBe(1);
  });
  it('月またぎも連続', () => {
    let p = recordStudy(defaultProfile(), 5, '2026-11-30');
    p = recordStudy(p, 5, '2026-12-01');
    expect(p.streak).toBe(2);
  });
  it('最長記録と合計分を残す', () => {
    let p = recordStudy(defaultProfile(), 10, '2026-12-01');
    p = recordStudy(p, 20, '2026-12-02');
    p = recordStudy(p, 5, '2026-12-09');
    expect(p.bestStreak).toBe(2);
    expect(p.totalMinutes).toBe(35);
  });
});

describe('rank / level', () => {
  it('段位は XP で上がる', () => {
    expect(rankOf(0).name).toBe('入門（白帯）');
    expect(rankOf(100000).name).toMatch(/段/);
  });
  it('レベルは 100XP ごと…ではなく緩やかに上がる', () => {
    expect(levelOf(0)).toBe(1);
    expect(levelOf(1000)).toBeGreaterThan(levelOf(100));
  });
  it('dateKey はローカル日付', () => {
    expect(dateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});
