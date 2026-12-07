import { describe, it, expect } from 'vitest';
import { judgeLevel } from './Placement';

const r = (band: number, ok: boolean) => ({ band, ok });
describe('judgeLevel', () => {
  it('全問正解は初中級、全問不正解は入門', () => {
    expect(judgeLevel([0, 1, 2].flatMap((b) => [r(b, true), r(b, true)]))).toBe(2);
    expect(judgeLevel([0, 1, 2].flatMap((b) => [r(b, false), r(b, false)]))).toBe(0);
  });
  it('やさしい問題だけ正解なら入門〜初級', () => {
    expect(judgeLevel([r(0, true), r(0, true), r(1, true), r(1, false), r(2, false), r(2, false)])).toBe(1);
    expect(judgeLevel([r(0, true), r(0, false), r(1, false), r(1, false), r(2, false), r(2, false)])).toBe(0);
  });
});
