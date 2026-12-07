import { describe, it, expect } from 'vitest';
import { review, isDue, newCard } from './srs';

const now = new Date('2026-12-07T09:00:00');
const DAY = 86400000;

describe('review (SM-2 簡易)', () => {
  it('初回 good は1日後', () => {
    const c = review(undefined, 2, now);
    expect(c.interval).toBe(1);
    expect(c.due).toBe(now.getTime() + DAY);
    expect(c.reps).toBe(1);
  });
  it('2回目 good は3日後、以降は interval*ease', () => {
    const c1 = review(undefined, 2, now);
    const c2 = review(c1, 2, now);
    expect(c2.interval).toBe(3);
    const c3 = review(c2, 2, now);
    expect(c3.interval).toBe(Math.round(3 * c2.ease));
  });
  it('again は10分後・lapses+1・ease -0.2・reps 0', () => {
    const c = review(review(review(undefined, 2, now), 2, now), 0, now);
    expect(c.interval).toBe(0);
    expect(c.due).toBe(now.getTime() + 10 * 60000);
    expect(c.lapses).toBe(1);
    expect(c.reps).toBe(0);
    expect(c.ease).toBeCloseTo(2.3);
  });
  it('easy は good より長い、hard は短い', () => {
    const base = review(review(undefined, 2, now), 2, now);
    const g = review(base, 2, now).interval;
    expect(review(base, 3, now).interval).toBeGreaterThan(g);
    expect(review(base, 1, now).interval).toBeLessThan(g);
  });
  it('ease は 1.3 を下回らない', () => {
    let c = newCard();
    for (let i = 0; i < 20; i++) c = review(c, 0, now);
    expect(c.ease).toBe(1.3);
  });
  it('isDue', () => {
    const c = review(undefined, 2, now);
    expect(isDue(c, now)).toBe(false);
    expect(isDue(c, new Date(now.getTime() + DAY))).toBe(true);
    expect(isDue(undefined, now)).toBe(true);
  });
});
